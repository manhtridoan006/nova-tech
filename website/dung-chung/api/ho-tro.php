<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/ho-tro.php';

switch ($action) {
    case 'support-list':
        respond(['tickets' => support_list($user, ($_GET['mine'] ?? '') === '1')]);
        break;
    case 'support-detail':
        respond(['ticket' => support_thread(int_field($_GET['id'] ?? null, 1, 2147483647, 'Mã yêu cầu'), $user)]);
        break;
    case 'support-reply':
        support_reply(int_field($data['id'] ?? null, 1, 2147483647, 'Mã yêu cầu'), $user, $data);
        respond(['ok' => true]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
