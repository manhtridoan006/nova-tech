<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// Dữ liệu marketing độc lập, tạo bảng khi nâng cấp từ V3.
function home_schema(): void {
    static $ready = false;
    if ($ready) return;
    if (!sql("SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='store_home_settings'")->fetchColumn()) {
        try {
            db()->exec(file_get_contents(STORE_ROOT . '/database/nang_cap_trang_chu.sql'));
        } catch (PDOException $error) {
            error_log($error->getMessage());
            fail('Hãy nhập database/nang_cap_trang_chu.sql vào cơ sở dữ liệu hiện tại.', 503);
        }
    }
    $ready = true;
}
function home_get(string $key, array $default): array {
    home_schema();
    $raw = sql('SELECT setting_value FROM store_home_settings WHERE setting_key=?', [$key])->fetchColumn();
    return $raw === false ? $default : json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
}
function home_save(string $key, array $value): void {
    home_schema();
    sql('INSERT INTO store_home_settings(setting_key,setting_value) VALUES(?,?)
        ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)',
        [$key, json_encode($value, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)]);
}
// Lock từng loại nội dung để thao tác thêm/sửa/xóa đồng thời không mất dữ liệu.
function home_change(string $key, array $default, callable $change): array {
    home_schema();
    db()->beginTransaction();
    try {
        sql('INSERT IGNORE INTO store_home_settings(setting_key,setting_value) VALUES(?,?)',
            [$key, json_encode($default, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)]);
        $raw = sql('SELECT setting_value FROM store_home_settings WHERE setting_key=? FOR UPDATE', [$key])->fetchColumn();
        $next = $change(json_decode($raw, true, 512, JSON_THROW_ON_ERROR));
        home_save($key, $next);
        db()->commit();
        return $next;
    } catch (Throwable $error) {
        if (db()->inTransaction()) db()->rollBack();
        throw $error;
    }
}
function home_flag($value): bool {
    if (!in_array($value, [true,false,0,1,'0','1'], true)) fail('Trạng thái không hợp lệ.');
    return in_array($value, [true,1,'1'], true);
}
function home_time(array $data, string $key, string $label): string {
    $value = text_field($data,$key,$label,16);
    $dt = DateTimeImmutable::createFromFormat('!Y-m-d\\TH:i', $value, new DateTimeZone('Asia/Ho_Chi_Minh'));
    if (!$dt || $dt->format('Y-m-d\\TH:i') !== $value || (int)$dt->format('Y') < 2020 || (int)$dt->format('Y') > 2099) fail($label . ' không hợp lệ.');
    return $dt->format('Y-m-d H:i:s');
}
function home_product_id($value, bool $optional = true): int {
    $id = int_field($value, $optional ? 0 : 1, 2147483647, 'Sản phẩm');
    if ($id && !sql('SELECT id FROM products WHERE id=?', [$id])->fetchColumn()) fail('Sản phẩm không tồn tại.');
    return $id;
}
