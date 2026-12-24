<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/panel.php';

switch ($action) {
    case 'shop-module':
        panel_response('khach-hang');
        break;
}
fail('Không tìm thấy chức năng.', 404);
