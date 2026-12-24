<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function admin_report(string $period): array
{
    if (!in_array($period, ['current', 'previous'], true)) {
        fail('Kỳ báo cáo không hợp lệ.');
    }
    $today = new DateTimeImmutable('today');
    $end = $period === 'previous' ? $today->modify('-6 days') : $today->modify('+1 day');
    $start = $end->modify('-7 days');
    $range = [$start->format('Y-m-d'), $end->format('Y-m-d')];
    $daily = sql('SELECT DATE(completed_at) AS day, SUM(total) AS sales FROM orders WHERE completed_at >= ? AND completed_at < ? GROUP BY DATE(completed_at)', $range)->fetchAll(PDO::FETCH_KEY_PAIR);
    $sales = [];
    $labels = [];
    for ($day = $start; $day < $end; $day = $day->modify('+1 day')) {
        $labels[] = $day->format('d/m');
        $sales[] = (int) ($daily[$day->format('Y-m-d')] ?? 0);
    }
    return [
        'sales' => $sales,
        'labels' => $labels,
        'orders' => (int) sql('SELECT COUNT(*) FROM orders WHERE created_at >= ? AND created_at < ?', $range)->fetchColumn(),
        'customers' => (int) sql("SELECT COUNT(*) FROM users WHERE role = 'customer' AND created_at >= ? AND created_at < ?", $range)->fetchColumn(),
    ];
}
