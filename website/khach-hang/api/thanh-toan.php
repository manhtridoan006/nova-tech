<?php
declare(strict_types=1);
defined('STORE_API') || exit;


require_once STORE_ROOT."/dung-chung/php/flash-sale.php";
require_once STORE_ROOT."/dung-chung/php/voucher.php";
require_once STORE_ROOT."/dung-chung/php/thanh-toan-v11.php";
function place_order(int $userId, array $data): array
{
    $requestKey = text_field($data, 'request_key', 'Mã giao dịch', 36);
    if (!preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/D', $requestKey)) {
        fail('Mã giao dịch không hợp lệ.');
    }
    $recipient = text_field($data, 'recipient', 'Tên người nhận', 100);
    $phone = text_field($data, 'phone', 'Số điện thoại', 24);
    if (!preg_match('/^\+?(?:[\s().-]*\d){8,15}$/D', $phone)) {
        fail('Số điện thoại không hợp lệ.');
    }
    $address = text_field($data, 'address', 'Địa chỉ', 255);
    $items = $data['items'] ?? null;
    if (!is_array($items) || count($items) < 1 || count($items) > 50) {
        fail('Giỏ hàng phải có từ 1 đến 50 sản phẩm khác nhau.');
    }
    $cart = [];
    foreach ($items as $row) {
        if (!is_array($row)) {
            fail('Sản phẩm trong giỏ không hợp lệ.');
        }
        $id = int_field($row['id'] ?? null, 1, 2147483647, 'Mã sản phẩm');
        if (isset($cart[$id])) {
            fail('Sản phẩm bị trùng trong giỏ.');
        }
        $cart[$id] = int_field($row['quantity'] ?? null, 1, 999, 'Số lượng');
    }
    ksort($cart, SORT_NUMERIC);
    $prices=flash_prices();v11_schema();
    $provider=payment_choice($data);
    $code=strtoupper(text_field($data,"voucher","Voucher",32,true));
    $pdo = db();
    $pdo->beginTransaction();
    try {
        // Lock one customer row so concurrent retries share a single order.
        sql('SELECT id FROM users WHERE id = ? FOR UPDATE', [$userId]);
        $existing = sql('SELECT id, total FROM orders WHERE user_id = ? AND request_key = ?', [$userId, $requestKey])->fetch();
        if ($existing) {
            $pdo->commit();
            return $existing + ["payment"=>payment_info((int)$existing["id"])];
        }
        $subtotal = 0;
        $lines = [];
        foreach ($cart as $id => $quantity) {
            $product = sql('SELECT id, name, price, stock, active FROM products WHERE id = ? FOR UPDATE', [$id])->fetch();
            if (!$product || !$product['active'] || (int) $product['stock'] < $quantity) {
                fail(($product ? $product['name'] : 'Một sản phẩm') . ' đã ngừng bán hoặc không còn đủ hàng.', 409);
            }
            $product=flash_product($product,$prices);
            $subtotal += (int) $product['price'] * $quantity;
            $lines[] = [$id, $product['name'], $product['price'], $quantity];
        }
        $shipping = $subtotal >= 1000000 ? 0 : 30000;
        $discount=voucher_discount($code,$userId,$subtotal);
        $total = $subtotal + $shipping - $discount;
        if(isset($data["expected_total"]) && int_field($data["expected_total"],0,2147483647,"Tổng tiền")!==$total)fail("Giá đã thay đổi, vui lòng kiểm tra lại.",409);
        if($total>2147483647)fail("Giá trị đơn quá lớn.");
        sql('INSERT INTO orders (user_id, request_key, recipient, phone, address, subtotal, shipping, total) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
            [$userId, $requestKey, $recipient, $phone, $address, $subtotal, $shipping, $total]);
        $orderId = (int) $pdo->lastInsertId();
        if($code!=="")sql("INSERT INTO store_order_discounts(order_id,user_id,code,discount) VALUES(?,?,?,?)",[$orderId,$userId,$code,$discount]);
        payment_create($orderId,$provider,$total);
        foreach ($lines as [$id, $name, $price, $quantity]) {
            sql('INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?)',
                [$orderId, $id, $name, $price, $quantity]);
            sql('UPDATE products SET stock = stock - ? WHERE id = ?', [$quantity, $id]);
        }
        $pdo->commit();
        return ['id' => $orderId, 'total' => $total,'discount'=>$discount,'payment'=>payment_info($orderId)];
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $error;
    }
}

switch ($action) {
    case 'checkout':
        respond(['order' => place_order((int) $user['id'], $data)], 201);
        break;
}
fail('Không tìm thấy chức năng.', 404);
