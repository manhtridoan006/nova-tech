<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/fulfillment-v29.php';


function cancel_customer_order(int $id, int $userId): void
{
    fulfillment_available();
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $order = sql('SELECT user_id, status FROM orders WHERE id = ? FOR UPDATE', [$id])->fetch();
        if (!$order || (int) $order['user_id'] !== $userId) {
            fail('Không tìm thấy đơn hàng.', 404);
        }
        if ($order['status'] !== 'pending') {
            fail('Chỉ có thể hủy đơn khi đơn đang ở trạng thái Chờ xác nhận.', 409);
        }
        foreach (sql('SELECT product_id, quantity FROM order_items WHERE order_id = ? ORDER BY product_id', [$id])->fetchAll() as $item) {
            sql('UPDATE products SET stock = stock + ? WHERE id = ?', [$item['quantity'], $item['product_id']]);
        }
        sql("UPDATE orders SET status = 'cancelled', completed_at = NULL WHERE id = ?", [$id]);
        fulfillment_event($id,'cancelled');
        $pdo->commit();
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $error;
    }
}

function update_customer_order_address(int $id, int $userId, array $data): void
{
    $recipient = text_field($data, 'recipient', 'Tên người nhận', 100);
    $phone = text_field($data, 'phone', 'Số điện thoại', 24);
    if (!preg_match('/^\+?(?:[\s().-]*\d){8,15}$/D', $phone)) {
        fail('Số điện thoại không hợp lệ.');
    }
    $address = text_field($data, 'address', 'Địa chỉ giao hàng', 255);
    if (mb_strlen($address, 'UTF-8') < 5) {
        fail('Địa chỉ giao hàng quá ngắn, vui lòng nhập đầy đủ hơn.');
    }

    $pdo = db();
    $pdo->beginTransaction();
    try {
        $order = sql('SELECT user_id, status FROM orders WHERE id = ? FOR UPDATE', [$id])->fetch();
        if (!$order || (int) $order['user_id'] !== $userId) {
            fail('Không tìm thấy đơn hàng.', 404);
        }
        if ($order['status'] !== 'pending') {
            fail('Chỉ được thay đổi địa chỉ khi đơn đang ở trạng thái Chờ xác nhận.', 409);
        }
        sql('UPDATE orders SET recipient = ?, phone = ?, address = ? WHERE id = ?', [$recipient, $phone, $address, $id]);
        $pdo->commit();
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $error;
    }
}

function confirm_receipt(int $uid, int $order): void
{
    fulfillment_available();
    $pdo=db();$pdo->beginTransaction();
    try {
        $result=sql("UPDATE orders SET status='completed', completed_at=NOW() WHERE id=? AND user_id=? AND status='shipping'",[$order,$uid]);
        if(!$result->rowCount())fail('Bạn chỉ có thể xác nhận đơn đang giao của mình.',409);
        fulfillment_event($order,'completed');
        $pdo->commit();
    }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
}

switch ($action) {
    case 'my-orders':
        respond(['orders' => sql('SELECT id, recipient, phone, total, status, created_at FROM orders WHERE user_id = ? ORDER BY id DESC', [$user['id']])->fetchAll()]);
        break;
    case 'cancel-order':
        cancel_customer_order(int_field($data['id'] ?? null, 1, 2147483647, 'Mã đơn'), (int) $user['id']);
        respond(['ok' => true]);
        break;
    case 'update-order-address':
        update_customer_order_address(int_field($data['id'] ?? null, 1, 2147483647, 'Mã đơn'), (int) $user['id'], $data);
        respond(['ok' => true]);
        break;
    case 'confirm-received':
        confirm_receipt($uid,int_field($data['id'] ?? null,1,2147483647,'Mã đơn'));
        respond(['ok'=>true]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
