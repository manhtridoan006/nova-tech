<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/don-hang.php';

switch ($action) {
    case 'order':
        respond(['order' => order_detail(int_field($_GET['id'] ?? null, 1, 2147483647, 'Mã đơn'), $user)]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
