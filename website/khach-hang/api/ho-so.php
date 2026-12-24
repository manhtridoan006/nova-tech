<?php
declare(strict_types=1);
defined('STORE_API') || exit;


require_once STORE_ROOT.'/dung-chung/php/binh-luan.php';

function profile_info(int $uid): array
{
    account_schema();
    $profile = sql('SELECT phone, address, lang, avatar IS NOT NULL AS has_avatar FROM store_profiles WHERE user_id=?', [$uid])->fetch();
    if (!$profile) {
        $last = sql('SELECT phone,address FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 1', [$uid])->fetch();
        $profile = ($last ?: ['phone'=>'', 'address'=>'']) + ['lang'=>'vi','has_avatar'=>0];
    }
    return $profile;
}

function save_profile(int $uid, array $data): void
{
    $name = text_field($data, 'name', 'Họ tên', 100);
    $address = text_field($data, 'address', 'Địa chỉ', 255, true);
    $phone = text_field($data, 'phone', 'Số điện thoại', 24, true);
    if ($phone !== '' && !preg_match('/^\+?(?:[\s().-]*\d){8,15}$/D', $phone)) fail('Số điện thoại không hợp lệ.');
    $lang = $data['lang'] ?? 'vi';
    if (!in_array($lang, ['vi','en'], true)) fail('Ngôn ngữ không hợp lệ.');
    $upload = $_FILES['avatar'] ?? null;
    $avatar = null;
    if ($upload && $upload['error'] !== UPLOAD_ERR_NO_FILE) {
        if ($upload['error'] !== UPLOAD_ERR_OK || $upload['size'] > 2*1024*1024 || !is_uploaded_file($upload['tmp_name'])) {
            fail('Ảnh không hợp lệ hoặc quá 2 MB.');
        }
        $info = @getimagesize($upload['tmp_name']);
        if (!$info || !in_array($info['mime'], ['image/jpeg','image/png','image/webp'], true)
            || $info[0] > 6000 || $info[1] > 6000 || $info[0]*$info[1]>24000000 || (new finfo(FILEINFO_MIME_TYPE))->file($upload['tmp_name'])!==$info['mime']) fail('Chọn ảnh JPG, PNG hoặc WebP tối đa 6000 px mỗi chiều.');
        $avatar = file_get_contents($upload['tmp_name']);
    }
    db()->beginTransaction();
    try {
        sql('UPDATE users SET name=? WHERE id=?', [$name,$uid]);
        sql('INSERT INTO store_profiles(user_id,phone,address,lang) VALUES(?,?,?,?)
            ON DUPLICATE KEY UPDATE phone=VALUES(phone),address=VALUES(address),lang=VALUES(lang)', [$uid,$phone,$address,$lang]);
        if ($avatar !== null) {
            sql('UPDATE store_profiles SET avatar=?, avatar_type=? WHERE user_id=?',[$avatar,$info['mime'],$uid]);
        } elseif (($data['remove_avatar'] ?? '') === '1') {
            sql('UPDATE store_profiles SET avatar=NULL, avatar_type=NULL WHERE user_id=?',[$uid]);
        }
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }
}

switch ($action) {
    case 'profile':
        respond(['profile'=>profile_info($uid), 'user'=>$user]);
        break;
    case 'avatar':
    $viewer=current_user();
    $targetId=(int)($viewer['id']??0);
    if(isset($data['comment_id'])){
        comments_schema();
        $comment=int_field($data['comment_id'],1,PHP_INT_MAX,'Bình luận');
        // Chỉ công khai ảnh của người đã bình luận trên sản phẩm đang công khai.
        $targetId=(int)sql('SELECT c.user_id FROM product_comments c JOIN products p ON p.id=c.product_id AND p.active=1 WHERE c.id=?',[$comment])->fetchColumn();
    }elseif(isset($data['id']) && (!is_scalar($data['id']) || (string)$data['id']!==(string)$targetId)){
        fail('Không tìm thấy ảnh đại diện.',404);
    }
    if ($targetId <= 0) fail('Chưa đặt ảnh đại diện.', 404);
    $photo = sql('SELECT avatar, avatar_type FROM store_profiles WHERE user_id=?', [$targetId])->fetch();
    if (!$photo || !$photo['avatar'] || !in_array($photo['avatar_type'],['image/jpeg','image/png','image/webp'],true)) fail('Chưa đặt ảnh đại diện.', 404);
    while (ob_get_level() > 0) {
        ob_end_clean();
    }
    header('Content-Type: ' . $photo['avatar_type']);
    header('X-Content-Type-Options: nosniff');
    header('Cross-Origin-Resource-Policy: same-origin');
    echo $photo['avatar'];
    exit;
    case 'delivery':
        $delivery = profile_info((int)$user['id']);
        unset($delivery['has_avatar'], $delivery['lang']);
        respond(['delivery' => $delivery ?: null]);
        break;
    case 'save-profile':
        save_profile($uid,$data);
        respond(['user'=>current_user(),'csrf'=>$_SESSION['csrf'],'profile'=>profile_info($uid)]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
