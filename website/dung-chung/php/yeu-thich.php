<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function favorite_ids(int $uid): array
{
    return array_map('intval',sql('SELECT f.product_id FROM favorite_events f JOIN
        (SELECT MAX(id) id FROM favorite_events WHERE user_id=? GROUP BY product_id) latest ON latest.id=f.id
        JOIN products p ON p.id=f.product_id AND p.active=1 WHERE f.liked=1 ORDER BY f.id DESC',[$uid])->fetchAll(PDO::FETCH_COLUMN));
}
