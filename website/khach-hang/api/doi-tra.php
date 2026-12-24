<?php
declare(strict_types=1);
defined('STORE_API') || exit;


const VIDEO_CHUNK = 1048576; // Legacy maximum chunk size; old completed videos remain readable.
const MIN_VIDEO_CHUNK = 131072;
const MAX_VIDEO_SIZE = 100 * VIDEO_CHUNK;

// Select a power-of-two chunk that leaves ample room for the SQL packet and multipart header.
// The actual chunk size is inferred from part zero, so no migration or old-video rewrite is needed.
function return_video_chunk_size(int $packet): int
{
    foreach ([VIDEO_CHUNK, 524288, 262144, MIN_VIDEO_CHUNK] as $chunk) {
        if ($packet >= $chunk * 2) return $chunk;
    }
    fail('MySQL giới hạn max_allowed_packet quá thấp. Liên hệ quản trị viên.',503);
}

function return_video_chunk(): int
{
    return return_video_chunk_size((int)sql('SELECT @@SESSION.max_allowed_packet')->fetchColumn());
}

function return_rollback(): void
{
    // A lost connection can also make rollback fail; retain the original exception.
    try { if (db()->inTransaction()) db()->rollBack(); }
    catch (Throwable $ignored) { error_log('[return] rollback unavailable'); }
}

function start_return(int $uid, array $data): int
{
    $order = int_field($data['order_id'] ?? null,1,2147483647,'Đơn hàng');
    $size = int_field($data['size'] ?? null,1,MAX_VIDEO_SIZE,'Video khui hàng (tối đa 100 MB)');
    $kind = $data['kind'] ?? '';
    if (!in_array($kind, ['exchange','return'],true)) fail('Vui lòng chọn đổi hoặc trả hàng.');
    $reason = text_field($data,'reason','Lý do',2000);
    db()->beginTransaction();
    try {
        $status = sql('SELECT status FROM orders WHERE user_id=? AND id=? FOR UPDATE',[$uid,$order])->fetchColumn();
        if ($status !== 'completed') fail('Chỉ nhận yêu cầu cho đơn đã hoàn tất của bạn.',409);
        $sent = sql("SELECT id FROM return_requests WHERE order_id=? AND status IN ('pending','approved','resolved')",[$order])->fetchColumn();
        if ($sent) fail('Đơn này đã có yêu cầu đổi trả.',409);
        sql("DELETE FROM return_requests WHERE status='uploading' AND
             ((order_id=? AND user_id=?) OR updated_at < NOW()-INTERVAL 1 DAY)",[$order,$uid]);
        sql("INSERT INTO return_requests(user_id,order_id,kind,reason,video_size,status) VALUES(?,?,?,?,?,'uploading')",[$uid,$order,$kind,$reason,$size]);
        $id = (int) db()->lastInsertId();
        db()->commit();
        return $id;
    } catch (Throwable $e) {
        return_rollback();
        throw $e;
    }
}

// Chia video theo giới hạn gói MySQL; chỉ phần đầu có quyền xác lập kích thước.
function save_video_part(int $uid, array $data): array
{
    $id = int_field($data['id'] ?? null,1,2147483647,'Mã yêu cầu');
    $part = int_field($data['part'] ?? null,0,intdiv(MAX_VIDEO_SIZE,MIN_VIDEO_CHUNK)-1,'Phần video');
    $upload = $_FILES['video'] ?? null;
    if (!is_array($upload) || ($upload['error'] ?? null) !== UPLOAD_ERR_OK || !is_string($upload['tmp_name'] ?? null) || !is_uploaded_file($upload['tmp_name']) ||
        !$upload['size'] || $upload['size']>VIDEO_CHUNK) fail('Tải video không thành công. Kiểm tra giới hạn tải file của PHP.');
    $bytes = file_get_contents($upload['tmp_name']);
    if ($bytes===false || strlen($bytes)!==(int)$upload['size']) fail('Không đọc được phần video đã tải.',422);
    db()->beginTransaction();
    try {
        $row = sql("SELECT * FROM return_requests WHERE id=? AND user_id=? AND status='uploading' FOR UPDATE",[$id,$uid])->fetch();
        if (!$row) fail('Phiên tải video đã kết thúc.',409);
        $offset = (int)$row['uploaded'];
        $size = (int)$row['video_size'];
        if ($part === 0) {
            $chunk = return_video_chunk();
            // Allow a previously negotiated smaller chunk if the packet limit increased.
            $length=strlen($bytes);
            if ($length<$size && in_array($length,[VIDEO_CHUNK,524288,262144,MIN_VIDEO_CHUNK],true) && $length<=$chunk) $chunk=$length;
        } else {
            $chunk = (int)sql('SELECT OCTET_LENGTH(content) FROM return_video_parts WHERE request_id=? AND part_no=0',[$id])->fetchColumn();
        }
        if ($chunk < 1 || $chunk > VIDEO_CHUNK || $offset >= $size ||
            $offset !== $part*$chunk || strlen($bytes) !== min($size-$offset,$chunk)) {
            fail('Phần video không khớp. Hãy tải lại trang và gửi lại yêu cầu.',409);
        }
        $type = $row['video_type'];
        if ($part === 0) {
            if (substr($bytes,4,4)==='ftyp') {
                $type = substr($bytes,8,4)==='qt  ' ? 'video/quicktime' : 'video/mp4';
            } elseif (str_starts_with($bytes,"\x1a\x45\xdf\xa3") && str_contains(substr($bytes,0,256),'webm')) {
                $type = 'video/webm';
            } else fail('Chỉ hỗ trợ MP4, MOV hoặc WebM.');
        }
        $probe = $bytes;
        if ($part > 0 && !$row['has_track']) {
            $probe = sql('SELECT RIGHT(CAST(content AS BINARY),24) FROM return_video_parts WHERE request_id=? AND part_no=?',[$id,$part-1])->fetchColumn() . $bytes;
        }
        $track = $row['has_track'] || ($type==='video/webm'
            ? preg_match('/V_(VP8|VP9|AV1)/',$probe) : preg_match('/hdlr.{8}vide/s',$probe));
        $offset += strlen($bytes);
        $complete = $offset === $size;
        if ($complete && !$track) fail('Không tìm thấy hình ảnh trong video. Hãy thử xuất lại video MP4.');
        $insert=db()->prepare('INSERT INTO return_video_parts(request_id,part_no,content) VALUES(?,?,?)');
        $insert->bindValue(1,$id,PDO::PARAM_INT);
        $insert->bindValue(2,$part,PDO::PARAM_INT);
        $insert->bindValue(3,$bytes,PDO::PARAM_LOB);
        $insert->execute();
        sql('UPDATE return_requests SET video_type=?,uploaded=?,has_track=?,status=? WHERE id=?',
            [$type,$offset,(int)$track,$complete?'pending':'uploading',$id]);
        db()->commit();
        return ['uploaded'=>$offset,'complete'=>$complete];
    } catch (Throwable $e) {
        return_rollback();
        throw $e;
    }
}

function stream_return_video(array $user, int $id): void
{
    $row = sql("SELECT user_id,video_size,video_type FROM return_requests WHERE id=? AND status<>'uploading'",[$id])->fetch();
    if (!$row || ($user['role'] !== 'admin' && (int)$row['user_id'] !== (int)$user['id'])) fail('Không tìm thấy video.',404);
    session_write_close();
    $size = (int)$row['video_size'];
    // Old 1 MiB and newly negotiated chunk sizes are both supported.
    $chunkSize = (int)sql('SELECT OCTET_LENGTH(content) FROM return_video_parts WHERE request_id=? AND part_no=0',[$id])->fetchColumn();
    if ($size<1 || $chunkSize<1 || $chunkSize>VIDEO_CHUNK || $chunkSize>$size) fail('Video đã lưu không đầy đủ.',404);
    // Bound each read as well, including videos stored before a reduced max_allowed_packet.
    $readSize = return_video_chunk();
    $start = 0;
    $end = $size-1;
    header('Accept-Ranges: bytes');
    $range = $_SERVER['HTTP_RANGE'] ?? '';
    if (preg_match('/^bytes=(\d*)-(\d*)$/D',$range,$match) && ($match[1]!=='' || $match[2]!=='')) {
        if ($match[1]==='') $start = max(0,$size-(int)$match[2]);
        else {
            $start = (int)$match[1];
            if ($match[2]!=='') $end = min($end,(int)$match[2]);
        }
        if ($start>$end) {
            header("Content-Range: bytes */$size");
            http_response_code(416);
            exit;
        }
        http_response_code(206);
        header("Content-Range: bytes $start-$end/$size");
    }
    header('Content-Type: '.$row['video_type']);
    header('Content-Length: '.($end-$start+1));
    header('Cross-Origin-Resource-Policy: same-origin');
    for ($cursor=$start; $cursor<=$end;) {
        $i=intdiv($cursor,$chunkSize);
        $pos=$cursor%$chunkSize;
        $length=min($readSize,$chunkSize-$pos,$end-$cursor+1);
        $bytes=sql('SELECT SUBSTRING(content,?,?) FROM return_video_parts WHERE request_id=? AND part_no=?',[$pos+1,$length,$id,$i])->fetchColumn();
        if (!is_string($bytes) || strlen($bytes)!==$length) { error_log('[return] incomplete stored video'); break; }
        echo $bytes;
        $cursor+=$length;
        if (connection_aborted()) break;
    }
    exit;
}

switch ($action) {
    case 'returns':
        respond(['requests'=>sql("SELECT id,order_id,kind,reason,status,reply,created_at,updated_at FROM return_requests
            WHERE user_id=? AND status<>'uploading' ORDER BY id DESC",[$uid])->fetchAll()]);
        break;
    case 'return-video':
        stream_return_video($user,int_field($_GET['id'] ?? null,1,2147483647,'Yêu cầu'));
        break;
    case 'return-start':
        $chunk=return_video_chunk();
        respond(['id'=>start_return($uid,$data),'chunkSize'=>$chunk],201);
        break;
    case 'return-part':
        respond(save_video_part($uid,$data));
        break;
}
fail('Không tìm thấy chức năng.', 404);
