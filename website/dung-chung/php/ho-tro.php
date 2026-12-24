<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function support_list(array $user, bool $mine = false): array
{
    $lookup = 'SELECT t.id, t.order_id, t.category, t.subject, t.status, t.updated_at, u.name AS customer
        FROM support_tickets t JOIN users u ON u.id = t.user_id';
    $sort = " ORDER BY CASE t.status WHEN 'open' THEN 0 WHEN 'answered' THEN 1 ELSE 2 END, t.updated_at DESC, t.id DESC";
    if (backoffice($user) && !$mine) {
        return sql($lookup . $sort)->fetchAll();
    }
    return sql($lookup . ' WHERE t.user_id = ?' . $sort, [$user['id']])->fetchAll();
}

function support_ticket(int $id, array $user, bool $lock = false): array
{
    $ticket = sql('SELECT t.*, u.name AS customer FROM support_tickets t JOIN users u ON u.id = t.user_id WHERE t.id = ?' .
        ($lock ? ' FOR UPDATE' : ''), [$id])->fetch();
    if (!$ticket || (!backoffice($user) && (int) $ticket['user_id'] !== (int) $user['id'])) {
        fail('Không tìm thấy yêu cầu hỗ trợ.', 404);
    }
    return $ticket;
}

function support_thread(int $id, array $user): array
{
    $ticket = support_ticket($id, $user);
    $ticket['messages'] = sql('SELECT m.author_type, m.message, m.created_at, u.name AS author
        FROM support_messages m JOIN users u ON u.id = m.author_id WHERE m.ticket_id = ? ORDER BY m.id', [$id])->fetchAll();
    return $ticket;
}

function support_message(int $id, int $authorId, string $authorType, string $message): void
{
    sql('INSERT INTO support_messages (ticket_id, author_id, author_type, message) VALUES (?, ?, ?, ?)',
        [$id, $authorId, $authorType, $message]);
}

function support_reply(int $id, array $user, array $data): void
{
    $message = text_field($data, 'message', 'Nội dung', 2500);
    $pdo = db();
    $pdo->beginTransaction();
    try {
        $ticket = support_ticket($id, $user, true);
        if ($ticket['status'] === 'closed') {
            fail('Yêu cầu đã đóng. Hãy mở lại hoặc tạo yêu cầu mới.', 409);
        }
        $authorType = backoffice($user) ? 'admin' : 'customer';
        support_message($id, (int) $user['id'], $authorType, $message);
        sql('UPDATE support_tickets SET status = ?, updated_at = NOW() WHERE id = ?',
            [$authorType === 'admin' ? 'answered' : 'open', $id]);
        $pdo->commit();
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $error;
    }
}
