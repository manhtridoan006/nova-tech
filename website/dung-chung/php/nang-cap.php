<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// Tạo đúng 4 bảng bổ sung trên bản cũ. Không nhập lại dữ liệu mẫu.
function account_schema(): void
{
    static $ready = false;
    if ($ready) return;
    $count = sql("SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE()
        AND TABLE_NAME IN ('store_profiles','favorite_events','return_requests','return_video_parts')")->fetchColumn();
    if ((int) $count < 4) {
        $script = file_get_contents(STORE_ROOT . '/database/nang_cap_ca_nhan.sql');
        if ($script === false) fail('Thiếu database/nang_cap_ca_nhan.sql.', 503);
        try {
            foreach (explode(';', $script) as $statement) {
                if (trim($statement) !== '') db()->exec($statement);
            }
        } catch (PDOException $error) {
            error_log($error->getMessage());
            fail('Chọn database của cửa hàng và nhập database/nang_cap_ca_nhan.sql trong phpMyAdmin.', 503);
        }
    }
    $ready = true;
}
