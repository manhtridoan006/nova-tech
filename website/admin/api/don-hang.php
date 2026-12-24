<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/don-hang.php';
require_once STORE_ROOT . '/dung-chung/php/fulfillment-v29.php';

function change_order(int $id, string $status): void
{
    v11_schema();
    fulfillment_available();
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $current = sql('SELECT status FROM orders WHERE id = ? FOR UPDATE', [$id])->fetchColumn();
        if ($current === false) {
            fail('Không tìm thấy đơn hàng.', 404);
        }
        if ($current !== $status) {
            $payment=sql('SELECT status FROM store_payments WHERE order_id=? FOR UPDATE',[$id])->fetchColumn();
            if($status==='confirmed' && $payment!==false && $payment!=='paid')fail('Đơn trực tuyến chưa thanh toán.',409);
            if (!in_array($status, NEXT_STATUS[$current], true)) {
                fail('Không thể chuyển đơn sang trạng thái đã chọn.', 409);
            }
            if ($status === 'cancelled') {
                foreach (sql('SELECT product_id, quantity FROM order_items WHERE order_id = ? ORDER BY product_id', [$id])->fetchAll() as $item) {
                    sql('UPDATE products SET stock = stock + ? WHERE id = ?', [$item['quantity'], $item['product_id']]);
                }
            }
            sql("UPDATE orders SET status = ?, completed_at = CASE WHEN ? = 'completed' THEN NOW() ELSE NULL END WHERE id = ?", [$status, $status, $id]);
            fulfillment_event($id,$status);
        }
        $pdo->commit();
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $error;
    }
}

function admin_orders_query(array $query): array
{
    $page = int_field($query['page'] ?? 1, 1, 1000000, 'Trang');
    $limit = int_field($query['limit'] ?? 10, 5, 50, 'Số đơn mỗi trang');
    $status = trim((string) ($query['status'] ?? ''));
    if ($status !== '' && !in_array($status, ORDER_STATUSES, true)) {
        fail('Trạng thái lọc không hợp lệ.');
    }
    $search = trim((string) ($query['q'] ?? ''));
    $from = trim((string) ($query['from'] ?? ''));
    $to = trim((string) ($query['to'] ?? ''));
    $sort = trim((string) ($query['sort'] ?? 'newest'));

    $where = [];
    $params = [];

    if ($status !== '') {
        $where[] = 'status = ?';
        $params[] = $status;
    }
    if ($search !== '') {
        $like = '%' . $search . '%';
        $digits = preg_replace('/\D+/', '', $search);
        if ($digits !== '' && ctype_digit($digits) && (int) $digits > 0 && (int) $digits <= 2147483647) {
            $where[] = '(id = ? OR recipient LIKE ? OR phone LIKE ?)';
            $params[] = (int) $digits;
            $params[] = $like;
            $params[] = $like;
        } else {
            $where[] = '(recipient LIKE ? OR phone LIKE ?)';
            $params[] = $like;
            $params[] = $like;
        }
    }
    if ($from !== '') {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) {
            fail('Ngày bắt đầu không hợp lệ.');
        }
        $where[] = 'created_at >= ?';
        $params[] = $from . ' 00:00:00';
    }
    if ($to !== '') {
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
            fail('Ngày kết thúc không hợp lệ.');
        }
        $where[] = 'created_at <= ?';
        $params[] = $to . ' 23:59:59';
    }

    $orderBy = match ($sort) {
        'oldest' => 'created_at ASC, id ASC',
        'total_desc' => 'total DESC, id DESC',
        'total_asc' => 'total ASC, id DESC',
        default => 'created_at DESC, id DESC',
    };

    $whereSql = $where ? ' WHERE ' . implode(' AND ', $where) : '';
    $total = (int) sql('SELECT COUNT(*) FROM orders' . $whereSql, $params)->fetchColumn();
    $pages = max(1, (int) ceil($total / $limit));
    if ($page > $pages) {
        $page = $pages;
    }
    $offset = ($page - 1) * $limit;

    $rows = sql(
        'SELECT id, recipient, phone, total, status, created_at FROM orders' . $whereSql . ' ORDER BY ' . $orderBy . " LIMIT $limit OFFSET $offset",
        $params
    )->fetchAll();

    $rawCounts = sql('SELECT status, COUNT(*) FROM orders GROUP BY status')->fetchAll(PDO::FETCH_KEY_PAIR);
    $counts = ['all' => 0];
    foreach (ORDER_STATUSES as $st) {
        $counts[$st] = (int) ($rawCounts[$st] ?? 0);
        $counts['all'] += $counts[$st];
    }

    return [
        'orders' => $rows,
        'total' => $total,
        'page' => $page,
        'limit' => $limit,
        'pages' => $pages,
        'counts' => $counts,
    ];
}

switch ($action) {
    case 'admin-orders':
        respond(admin_orders_query($_GET));
        break;
    case 'order-status':
        change_order(int_field($data['id'] ?? null, 1, 2147483647, 'Mã đơn'), text_field($data, 'status', 'Trạng thái', 20));
        respond(['ok' => true]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
