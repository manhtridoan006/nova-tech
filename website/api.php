<?php
declare(strict_types=1);

define('STORE_ROOT', __DIR__);
define('STORE_API', true);
require STORE_ROOT . '/dung-chung/php/an-ninh.php';
security_headers();
require STORE_ROOT . '/dung-chung/php/bao-ve.php';
guard_enter(); // Trước session/DB, cả yêu cầu API không hợp lệ cũng được đếm.
require STORE_ROOT . '/dung-chung/php/khoi-tao.php';
require STORE_ROOT . '/dung-chung/php/nang-cap.php';
require STORE_ROOT . '/dung-chung/php/v11.php';
require STORE_ROOT . '/dung-chung/php/bao-tri.php';

try {
    $action = $_GET['action'] ?? 'session';
    if (!is_string($action) || !preg_match('/^[a-z][a-z0-9-]{0,63}$/D', $action)) fail('Tên chức năng không hợp lệ.', 400);
    $method = $_SERVER['REQUEST_METHOD'];
    $maintenance=maintenance_read();
    maintenance_gate($action,$method,$maintenance);
    $routes = require STORE_ROOT . '/config/api.php';
    $entry = $routes[$method][$action] ?? null;
    if (!$entry) {
        foreach ($routes as $registered) {
            if (isset($registered[$action])) fail('Phương thức không hợp lệ.', 405);
        }
        fail('Không tìm thấy chức năng.', 404);
    }
    // Quyền do config quy định, URL không được tự chọn đường dẫn hoặc quyền.
    [$file, $access] = $entry;
    $user = match ($access) {
        'public' => null,
        'user' => require_user(),
        'customer' => require_customer(),
        'admin' => require_user(),
        default => throw new LogicException('Quyền API chưa được cấu hình.'),
    };
    if ($access === 'admin') admin_route($user,$action);
    $uid = (int) ($user['id'] ?? 0);
    $data = $method === 'POST' ? body() : $_GET;
    if ($method === 'POST' && $user && backoffice($user)) {v11_schema(); audit_start($user,$action,$data);}
    if (($entry[2] ?? '') === 'account') account_schema();
    if($method==='GET'&&$access==='public'&&in_array($action,['bootstrap','products','product','shopping-product','theme','branding','season','music','contact-channels'],true)&&session_status()===PHP_SESSION_ACTIVE)session_write_close();
    require STORE_ROOT . '/' . $file;
    fail('Chức năng chưa trả phản hồi.', 500);
} catch (ApiError $error) {
    respond(['error' => $error->getMessage()], $error->getCode());
} catch (Throwable $error) {
    error_log('[code lỏ store] ' . get_class($error) . ' code=' . $error->getCode());
    if ($error instanceof PDOException
        && (int) ($error->errorInfo[1] ?? 0) === 1054
        && in_array($action, ['product', 'admin-product', 'save-product'], true)
        && preg_match("/Unknown column '(?:description|specifications)'/i", $error->getMessage())) {
        respond(['error' => 'Cơ sở dữ liệu cần nâng cấp. Nhập database/nang_cap_chi_tiet_san_pham.sql trong phpMyAdmin.'], 503);
    }
    if (in_array($action??'', ['returns','return-start','return-part','return-video'],true)) {
        $driver=$error instanceof PDOException?(int)($error->errorInfo[1]??0):0;
        // Log only the endpoint and error codes, not queries, video content, or customer data.
        error_log('[return] action='.$action.' sqlstate='.$error->getCode().' driver='.$driver.' file='.basename($error->getFile()).':'.$error->getLine());
        $message=match($driver){
            1153,2006,2013=>'MySQL mất kết nối hoặc giới hạn gói video. Kiểm tra max_allowed_packet và nhật ký MySQL.',
            1054,1146,1364,1265=>'Cấu trúc bảng đổi trả chưa tương thích. Quản trị viên cần kiểm tra return_requests và return_video_parts.',
            1406,1366=>'MySQL không lưu được dữ liệu video. Quản trị viên cần kiểm tra cột content (MEDIUMBLOB).',
            1205,1213=>'Database đang bận. Vui lòng thử gửi lại yêu cầu.',
            default=>'Máy chủ chưa xử lý được yêu cầu đổi trả. Liên hệ quản trị viên kiểm tra nhật ký PHP.',
        };
        respond(['error'=>$message.' ('.($driver?'DB-'.$driver:'RETURN-500').')'],500);
    }
    respond(['error' => 'Máy chủ chưa xử lý được yêu cầu. Kiểm tra cấu hình PHP và MySQL.'], 500);
}
