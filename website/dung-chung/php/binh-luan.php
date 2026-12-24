<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function comments_schema(): void {
    static $ready=false;
    if ($ready) return;
    if (!sql("SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='product_comments'")->fetchColumn()) {
        try {
            db()->exec(file_get_contents(STORE_ROOT . '/database/nang_cap_binh_luan.sql'));
        } catch (PDOException $error) {
            error_log($error->getMessage());
            fail('Hãy nhập database/nang_cap_binh_luan.sql vào cơ sở dữ liệu hiện tại.',503);
        }
    }
    $ready=true;
}
function comment_product(int $id, bool $admin): void {
    if (!sql('SELECT id FROM products WHERE id=?'.($admin?'':' AND active=1'),[$id])->fetchColumn()) {
        fail('Không tìm thấy sản phẩm.',404);
    }
}
function product_comments(int $id, int $page, ?array $viewer): array {
    comments_schema();
    account_schema();
    $admin = ($viewer['role'] ?? '') === 'admin';
    comment_product($id, $admin);
    $total = (int)sql('SELECT COUNT(*) FROM product_comments WHERE product_id=?', [$id])->fetchColumn();
    $pages = max(1, (int)ceil($total / 10));
    $page = min($page, $pages);
    $offset = ($page - 1) * 10;

    $rows = sql('
        SELECT c.id, c.user_id, c.content, c.created_at, u.name, u.role, (p.avatar IS NOT NULL) AS has_avatar
        FROM product_comments c
        JOIN users u ON u.id = c.user_id
        LEFT JOIN store_profiles p ON p.user_id = c.user_id
        WHERE c.product_id = ?
        ORDER BY c.id DESC
        LIMIT 10 OFFSET ' . $offset,
        [$id]
    )->fetchAll();

    foreach ($rows as &$row) {
        $row['can_delete'] = $admin || (int)($viewer['id'] ?? 0) === (int)$row['user_id'];
        $row['avatar'] = !empty($row['has_avatar']) ? ('api.php?action=avatar&comment_id=' . (int)$row['id']) : '';
        unset($row['user_id'], $row['has_avatar']);
    }
    unset($row);

    return ['comments' => $rows, 'total' => $total, 'page' => $page, 'pages' => $pages];
}