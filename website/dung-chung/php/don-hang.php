<?php
declare(strict_types=1);
defined('STORE_API') || exit;

const ORDER_STATUSES = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'];
const NEXT_STATUS = [
    'pending' => ['confirmed', 'cancelled'],
    'confirmed' => ['shipping', 'cancelled'],
    'shipping' => ['completed', 'cancelled'],
    'completed' => [],
    'cancelled' => [],
];

function order_detail(int $id, array $user): array
{
    $order = sql('SELECT id, user_id, recipient, phone, address, subtotal, shipping, total, status, created_at, completed_at FROM orders WHERE id = ?', [$id])->fetch();
    if (!$order || (!backoffice($user) && (int) $order['user_id'] !== (int) $user['id'])) {
        fail('Không tìm thấy đơn hàng.', 404);
    }
    require_once __DIR__.'/thanh-toan-v11.php';
    $order['payment']=payment_info($id);
    $order['discount']=(int)$order['subtotal']+(int)$order['shipping']-(int)$order['total'];
    $order['items'] = sql('SELECT product_name, unit_price, quantity FROM order_items WHERE order_id = ? ORDER BY product_id', [$id])->fetchAll();
    require_once __DIR__.'/fulfillment-v29.php';
    return $order+fulfillment_order($order);
}
