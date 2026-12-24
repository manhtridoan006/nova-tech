<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/yeu-thich.php';
require_once STORE_ROOT . '/dung-chung/php/mat-khau.php';
require_once STORE_ROOT . '/dung-chung/php/panel.php';
function account_language(int $id): string {
    account_schema();
    $lang=sql('SELECT lang FROM store_profiles WHERE user_id=?',[$id])->fetchColumn();
    return $lang==='en'?'en':'vi';
}
switch ($action) {
    case 'session':
        $user = current_user();
        if($maintenance['enabled']&&!maintenance_admin($user)){
            respond(['user'=>null,'csrf'=>$_SESSION['csrf'],'maintenance'=>true,'favorites'=>[],'shopMenu'=>[]]);
        }
        if ($user) account_schema();
        respond([
            'favorites' => $user ? favorite_ids((int)$user['id']) : [],
            'user' => $user, 'csrf' => $_SESSION['csrf'],
            'language' => $user ? account_language((int)$user['id']) : null,
            'shopMenu' => array_values(panel_menu('khach-hang')),
        ]);
        break;
    case 'register':
    case 'login':
        $email = strtolower(text_field($data, 'email', 'Email', 190));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            fail('Email không hợp lệ.');
        }
        $password = $data['password'] ?? null;
        auth_rate($action,$email,$action==='login'?6:3,$action==='login'?40:15);
        if ($action === 'register' && !valid_new_password($password)) {
            fail('Mật khẩu cần từ 8 đến 35 ký tự.');
        }
        if ($action === 'login' && (!is_string($password) || strlen($password)>140 || str_contains($password, chr(0)))) {
            fail('Email hoặc mật khẩu không đúng.',401);
        }
        if ($action === 'register') {
            if (($data['password_confirm'] ?? null) !== $password) {
                fail('Mật khẩu xác nhận không khớp.');
            }
            $name = text_field($data, 'name', 'Họ tên', 100);
            try {
                $hash = store_password_hash($password);
                sql('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [$name, $email, $hash]);
            } catch (PDOException $error) {
                if (duplicate_key($error)) {
                    fail('Email này đã được đăng ký.', 409);
                }
                throw $error;
            }
            $id = (int) db()->lastInsertId();
        } else {
            $user = sql('SELECT id, role, password_hash FROM users WHERE email = ?', [$email])->fetch();
            $hash = $user['password_hash'] ?? '$2y$10$OJChfC/8Ve1gZ3RjYctB/uACyT/L6MvghMD3FVEUJdZg64C2/XUFu';
            if (!store_password_verify($password, $hash) || !$user) {
                error_log('[store-security] login_failed');
                fail('Email hoặc mật khẩu không đúng.', 401);
            }
            $id = (int) $user['id'];
        }
        $acl=access_info($id);
        if($acl['locked'])fail('Tài khoản đã bị khóa.',403);
        // Kiểm tra lại trạng thái ngay trước khi tạo phiên, kể cả khi bảo trì vừa bật.
        $latest=maintenance_read();
        if($latest['enabled'] && ($action!=='login'||($user['role']??null)!=='admin'))maintenance_reject($latest);
        if($action==='login'&&($user['role']??null)==='admin')security26_verify($id,$data['otp']??null);
        if($action==='login')auth_rate_success('login',$email);
        security26_session_remove();
        $_SESSION=[];
        session_regenerate_id(true);
        auth_clock();
        $_SESSION['access_revision']=(int)$acl['revision'];
        $_SESSION['user_id'] = $id;
        $_SESSION['password_version'] = hash('sha256', $hash);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        if(($user['role']??null)==='admin'||$acl['staff'])security26_session_new($id);
        respond(['user' => current_user(), 'csrf' => $_SESSION['csrf'], 'language'=>account_language($id)]);
        break;
    case 'logout':
        security26_session_remove();
        $_SESSION = [];
        session_regenerate_id(true);
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        respond(['user' => null, 'csrf' => $_SESSION['csrf']]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
