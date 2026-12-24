<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/san-pham.php';

switch ($action) {
    case 'products':
        respond(['products' => catalog()]);
        break;
    case 'product':
        respond(['product' => product_detail(int_field($_GET['id'] ?? null, 1, 2147483647, 'Mã sản phẩm'))]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
