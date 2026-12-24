<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/ho-tro.php';

function support_create(array $user, array $data): int
{
    if ($user['role'] === 'admin') {
        fail('Tài khoản quản trị không thể gửi yêu cầu hỗ trợ của khách hàng.', 403);
    }
    $subject = text_field($data, 'subject', 'Tiêu đề', 140);
    $category = text_field($data, 'category', 'Chủ đề', 20);
    if (!in_array($category, ['order', 'product', 'account', 'other'], true)) {
        fail('Chủ đề hỗ trợ không hợp lệ.');
    }
    $message = text_field($data, 'message', 'Nội dung', 2500);
    $orderId = null;
    if (($data['order_id'] ?? '') !== '') {
        $orderId = int_field($data['order_id'], 1, 2147483647, 'Mã đơn hàng');
        if (!sql('SELECT id FROM orders WHERE id = ? AND user_id = ?', [$orderId, $user['id']])->fetchColumn()) {
            fail('Đơn hàng này không có trong tài khoản của bạn.', 404);
        }
    }
    $pdo = db();
    $pdo->beginTransaction();
    try {
        sql('INSERT INTO support_tickets (user_id, order_id, category, subject) VALUES (?, ?, ?, ?)',
            [$user['id'], $orderId, $category, $subject]);
        $id = (int) $pdo->lastInsertId();
        support_message($id, (int) $user['id'], 'customer', $message);
        $pdo->commit();
        return $id;
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $error;
    }
}

switch ($action) {
    case 'support-create':
        respond(['id' => support_create($user, $data)], 201);
        break;
}
fail('Không tìm thấy chức năng.', 404);
