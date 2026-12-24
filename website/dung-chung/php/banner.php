<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__ . '/trang-chu.php';

function banner_default(): array {
    $items = [];
    foreach (['NVT-IP16P','NVT-JBLC5','NVT-GW7'] as $i => $sku) {
        $p = sql('SELECT id,name FROM products WHERE sku=?', [$sku])->fetch();
        if (!$p) continue;
        $items[] = ['id'=>'default-'.$i, 'title'=>$p['name'], 'kind'=>'product','product_id'=>(int)$p['id'],
            'media'=>'', 'seconds'=>0, 'enabled'=>true];
    }
    return ['interval'=>5, 'enabled'=>true, 'items'=>$items];
}
function banner_config(): array { return home_get('banner', []) ?: banner_default(); }

function banner_upload(array $file): array {
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_string($file['tmp_name'] ?? null) || !is_uploaded_file($file['tmp_name'])) {
        fail('Không tải được tệp. Kiểm tra dung lượng và cấu hình PHP.', 422);
    }
    $path = $file['tmp_name'];
    $size = filesize($path);
    if (!$size || $size > 32 * 1024 * 1024) fail('Tệp banner tối đa 32 MB.',413);
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($path);
    $images = ['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','image/gif'=>'gif'];
    $videos = ['video/mp4'=>'mp4','video/webm'=>'webm'];
    if (isset($images[$mime])) {
        $info = @getimagesize($path);
        if (!$info || $info[0] > 6000 || $info[1] > 6000 || $info[0]*$info[1] > 18000000 || $info['mime'] !== $mime) fail('Ảnh không hợp lệ hoặc quá lớn.');
        if ($size > 8 * 1024 * 1024) fail('Ảnh tối đa 8 MB.',413);
        $kind = 'image'; $extension = $images[$mime];
    } elseif (isset($videos[$mime])) {
        $head = file_get_contents($path, false, null, 0, 16);
        if (($mime === 'video/mp4' && substr($head,4,4) !== 'ftyp') ||
            ($mime === 'video/webm' && substr($head,0,4) !== "\x1a\x45\xdf\xa3")) fail('Video không hợp lệ.');
        $kind = 'video'; $extension = $videos[$mime];
    } else fail('Chỉ nhận JPG, PNG, GIF, WebP, MP4 và WebM.');
    $relative = 'assets/banner-media/' . bin2hex(random_bytes(16)) . '.' . $extension;
    if (!move_uploaded_file($path, STORE_ROOT.'/'.$relative)) fail('Không ghi được assets/banner-media. Kiểm tra quyền thư mục.',503);
    return ['kind'=>$kind,'media'=>$relative];
}
function banner_remove_media(string $path): void {
    if (preg_match('~^assets/banner-media/[a-f0-9]{32}\\.(jpg|png|webp|gif|mp4|webm)$~D',$path) && is_file(STORE_ROOT.'/'.$path)) {
        if (!@unlink(STORE_ROOT.'/'.$path)) error_log('Không dọn được tệp banner cũ.');
    }
}
