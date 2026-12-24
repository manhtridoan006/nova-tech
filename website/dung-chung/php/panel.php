<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// Cả menu và bộ nạp dùng cùng danh sách đăng ký. URL không được quyết định đường dẫn file.
function panel_menu(string $area): array
{
    static $config = null;
    $config ??= require STORE_ROOT . '/config/panel.php';
    $items = [];
    $staff = $area==='admin' && (current_user()['role']??'')==='staff';
    foreach ($config[$area] as $id => $entry) {
        if ($staff && !in_array($id,staff_modules(),true)) continue;
        if (!($entry['enabled'] ?? true)) {
            continue;
        }
        if (!is_string($id) || !preg_match('/^[a-z][a-z0-9-]*$/D', $id) ||
            !is_string($entry['label'] ?? null) || trim($entry['label']) === '') {
            throw new LogicException('Tên hoặc mã chức năng trong config/panel.php không hợp lệ.');
        }
        $items[$id] = [
            'id' => $id,
            'label' => $entry['label'],
            'title' => $entry['title'] ?? $entry['label'],
            'description' => $entry['description'] ?? '',
            'icon' => $entry['icon'] ?? 'grid',
            'type' => $area === 'admin' ? ($entry['type'] ?? 'php') : 'php',
            'period' => !empty($entry['period']),
            'post' => $area === 'admin' && !empty($entry['post']),
        ];
    }
    return $items;
}

function e($value): string
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

// PHP trong modules in phần nội dung HTML. Khung trang, menu và phiên dùng chung.
function panel_response(string $area, ?array $body = null): void
{
    if (!in_array($area, ['admin', 'khach-hang'], true)) {
        fail('Không tìm thấy khu vực.', 404);
    }
    $user = $area === 'admin' ? require_user() : current_user();
    $id = $_GET['module'] ?? '';
    $menu = panel_menu($area);
    $entry = is_string($id) ? ($menu[$id] ?? null) : null;
    if (!$entry || $entry['type'] !== 'php') {
        fail('Chức năng chưa được bật hoặc không tồn tại.', 404);
    }
    $isPost = $body !== null;
    if ($isPost && !$entry['post']) {
        fail('Chức năng này chỉ cho phép xem.', 405);
    }
    $file = STORE_ROOT . '/' . $area . '/modules/' . $entry['id'] . '.php';
    if (!is_file($file)) {
        fail('Chưa có file cho chức năng ' . $entry['label'] . '.', 404);
    }
    $input = $body ?? $_GET;
    unset($input['action'], $input['module']);
    define('STORE_MODULE', true);
    ob_start();
    try {
        require $file;
        $html = ob_get_clean();
    } catch (Throwable $error) {
        ob_end_clean();
        throw $error;
    }
    respond(['html' => $html]);
}
