<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__.'/bao-mat-v26.php';

function current_user(bool $touch=true): ?array
{
    if (!isset($_SESSION['user_id'])) {
        return null;
    }
    $user = sql('SELECT id, name, email, role, password_hash FROM users WHERE id = ?', [$_SESSION['user_id']])->fetch();
    $acl = $user ? access_info((int)$user['id']) : ['locked'=>1,'revision'=>0,'staff'=>0];
    // Phiên trên các thiết bị khác hết hiệu lực ngay ở yêu cầu tiếp theo sau khi đổi mật khẩu.
    if (!$user || $acl['locked'] || (int)$acl['revision'] !== (int)($_SESSION['access_revision']??0) || !hash_equals(hash('sha256', $user['password_hash']), $_SESSION['password_version'] ?? '')) {
        auth_clear();
        return null;
    }
    unset($user['password_hash']);
    if ($user['role']==='customer' && $acl['staff']) $user['role']='staff';
    $staff = in_array($user['role'],['admin','staff'],true);
    $now=time();
    if (!isset($_SESSION['auth_started_at'],$_SESSION['auth_last_seen']) ||
        $now-(int)$_SESSION['auth_started_at'] >= ($staff?28800:86400) ||
        $now-(int)$_SESSION['auth_last_seen'] >= ($staff?1800:7200)) {
        auth_clear();
        return null;
    }
    if($staff&&!security26_session_ok((int)$user['id'],$touch)){auth_clear();return null;}
    // Polling public không kéo dài phiên; session endpoint/hoạt động xác thực được tính.
    if ($touch && ($_GET['action']??'session')!=='product-comments' && ($_GET['action']??'session')!=='avatar') {
        $_SESSION['auth_last_seen']=$now;
    }
    return $user;
}

function require_user(bool $admin = false): array
{
    $user = current_user();
    if (!$user) {
        fail('Bạn cần đăng nhập để tiếp tục.', 401);
    }
    if ($admin && $user['role'] !== 'admin') {
        fail('Tài khoản này chưa có quyền quản trị.', 403);
    }
    return $user;
}

function require_customer(): array
{
    $user = require_user();
    if ($user['role'] !== 'customer') {
        fail('Tài khoản quản trị không thể thực hiện chức năng dành cho khách hàng.', 403);
    }
    return $user;
}
