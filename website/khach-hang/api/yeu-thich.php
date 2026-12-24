<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/yeu-thich.php';

function favorite_set(int $uid, array $data): void
{
    $id = int_field($data['id'] ?? null,1,2147483647,'Sản phẩm');
    $liked = int_field($data['liked'] ?? null,0,1,'Yêu thích');
    db()->beginTransaction();
    try {
        sql('SELECT id FROM users WHERE id=? FOR UPDATE', [$uid]);
        $product = sql('SELECT name FROM products WHERE id=? AND active=1',[$id])->fetch();
        if (!$product) fail('Sản phẩm đã ngừng bán.',404);
        $previous = sql('SELECT liked FROM favorite_events WHERE user_id=? AND product_id=? ORDER BY id DESC LIMIT 1',[$uid,$id])->fetchColumn();
        if ($liked !== (int) $previous) {
            sql('INSERT INTO favorite_events(user_id,product_id,product_name,liked) VALUES (?,?,?,?)',[$uid,$id,$product['name'],$liked]);
        }
        db()->commit();
    } catch (Throwable $e) {
        db()->rollBack();
        throw $e;
    }
}

switch ($action) {
    case 'favorite-history':
        $events = sql('SELECT f.id, f.product_id, f.product_name, f.liked, f.created_at, p.image,p.active,p.price
            FROM favorite_events f LEFT JOIN products p ON p.id=f.product_id WHERE f.user_id=? ORDER BY f.id DESC',[$uid])->fetchAll();
        respond(['events'=>$events, 'ids'=>favorite_ids($uid)]);
        break;
    case 'favorite':
        favorite_set($uid,$data);
        respond(['ids'=>favorite_ids($uid)]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
