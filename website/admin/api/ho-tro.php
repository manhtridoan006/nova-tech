<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/ho-tro.php';

function support_change_status(int $id, string $status): void
{
    if (!in_array($status, ['open', 'closed'], true)) {
        fail('Trạng thái yêu cầu không hợp lệ.');
    }
    sql('UPDATE support_tickets SET status = ?, updated_at = NOW() WHERE id = ? AND status <> ?', [$status, $id, $status]);
}

switch ($action) {
    case 'support-status':
        $id = int_field($data['id'] ?? null, 1, 2147483647, 'Mã yêu cầu');
        support_ticket($id, $user);
        support_change_status($id, text_field($data, 'status', 'Trạng thái', 20));
        respond(['ok' => true]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
