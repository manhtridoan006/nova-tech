<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/san-pham.php';
require_once STORE_ROOT . '/dung-chung/php/panel.php';

require_once STORE_ROOT . '/admin/nghiep-vu/bao-cao.php';
require_once STORE_ROOT . '/admin/nghiep-vu/khach-hang.php';

switch ($action) {
    case 'admin':
        respond([
            'menu' => array_values(panel_menu('admin')),
            'products' => catalog(true),
            'orders' => sql('SELECT id, recipient, phone, total, status, created_at FROM orders ORDER BY id DESC LIMIT 5')->fetchAll(),
            'customers' => $user['role']==='staff' ? [] : sql("SELECT id, name, email, created_at FROM users WHERE role = 'customer' ORDER BY id DESC")->fetchAll(),
            'report' => $user['role']==='staff' ? ['labels'=>[],'sales'=>[]] : admin_report((string) ($_GET['period'] ?? 'current')),
        ]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
