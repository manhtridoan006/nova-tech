<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT . '/dung-chung/php/mat-khau.php';


function change_password(int $uid, array $data): void
{
    $old = $data['current'] ?? '';
    $pass = $data['password'] ?? '';
    if (!valid_new_password($pass)) fail('Mật khẩu mới cần từ 8 đến 35 ký tự.');
    if ($pass !== ($data['confirm'] ?? null)) fail('Mật khẩu xác nhận không khớp.');
    auth_rate('change-password',(string)$uid,6,40);
    $hash = sql('SELECT password_hash FROM users WHERE id=?',[$uid])->fetchColumn();
    if (!store_password_verify($old,$hash)) fail('Mật khẩu hiện tại không đúng.', 403);
    if (store_password_verify($pass,$hash)) fail('Hãy chọn mật khẩu mới khác mật khẩu hiện tại.');
    $newHash = store_password_hash($pass);
    db()->beginTransaction();
    try {
        if (!sql('UPDATE users SET password_hash=? WHERE id=? AND password_hash=?',
            [$newHash,$uid,$hash])->rowCount()) fail('Tài khoản đã thay đổi. Hãy thử lại.',409);
        sql('DELETE FROM store_password_resets WHERE user_id=?',[$uid]);
        db()->commit();
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
    auth_rate_success('change-password',(string)$uid);
    session_regenerate_id(true);
    auth_clock();
    $_SESSION['password_version'] = hash('sha256', $newHash);
    if(isset($_SESSION['security26_token'])){security26_revoke_others($uid);security26_session_new($uid);}
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

switch ($action) {
    case 'change-password':
        change_password($uid,$data);
        respond(['user'=>current_user(),'csrf'=>$_SESSION['csrf']]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
