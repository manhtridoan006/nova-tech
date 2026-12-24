<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function branding_schema(): void
{
    static $ready = false;
    if ($ready) return;

    $exists = sql(
        "SELECT 1 FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'store_branding'"
    )->fetchColumn();

    if (!$exists) {
        db()->exec(
            "CREATE TABLE IF NOT EXISTS `store_branding` (
                `id` TINYINT UNSIGNED NOT NULL PRIMARY KEY,
                `shop_name` VARCHAR(100) NOT NULL DEFAULT 'code lỏ store',
                `shop_tagline` VARCHAR(150) NOT NULL DEFAULT 'By 5 coder lỏ cùng hợp tác phát triển',
                `name_color` VARCHAR(7) NULL DEFAULT NULL,
                `name_color_dark` VARCHAR(7) NULL DEFAULT NULL,
                `accent_color` VARCHAR(7) NULL DEFAULT NULL,
                `logo` LONGBLOB NULL,
                `logo_type` VARCHAR(50) NULL,
                `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
        );
        sql(
            'INSERT IGNORE INTO store_branding (id, shop_name, shop_tagline) VALUES (1, ?, ?)',
            ['code lỏ store', 'By 5 coder lỏ cùng hợp tác phát triển']
        );
    } else {
        $rows = sql(
            "SELECT COLUMN_NAME FROM information_schema.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'store_branding'"
        )->fetchAll();
        $cols = [];
        foreach ($rows as $r) {
            $lower = array_change_key_case($r, CASE_LOWER);
            if (isset($lower['column_name'])) {
                $cols[strtolower((string)$lower['column_name'])] = true;
            }
        }
        foreach (['name_color', 'name_color_dark', 'accent_color'] as $col) {
            if (!isset($cols[$col])) {
                db()->exec("ALTER TABLE `store_branding` ADD COLUMN `{$col}` VARCHAR(7) NULL DEFAULT NULL");
            }
        }
    }
    $ready = true;
}

function color_field(array $data, string $key, string $label): ?string
{
    $raw = trim((string)($data[$key] ?? ''));
    if ($raw === '') {
        return null;
    }
    if (!preg_match('/^#[0-9a-fA-F]{6}$/D', $raw)) {
        fail($label . ' không hợp lệ (dùng dạng #RRGGBB).');
    }
    return strtolower($raw);
}

function branding_info(): array
{
    branding_schema();
    $row = sql(
        "SELECT shop_name, shop_tagline, name_color, name_color_dark, accent_color,
                (logo IS NOT NULL) AS has_logo,
                COALESCE(SHA2(logo, 256), '') AS ver
         FROM store_branding WHERE id = 1"
    )->fetch();

    if (!$row) {
        return [
            'shop_name'       => 'code lỏ store',
            'shop_tagline'    => 'By 5 coder lỏ cùng hợp tác phát triển',
            'name_color'      => '',
            'name_color_dark' => '',
            'accent_color'    => '',
            'has_logo'        => false,
            'logo_url'        => '',
        ];
    }

    $hasLogo = !empty($row['has_logo']);
    return [
        'shop_name'       => (string)$row['shop_name'],
        'shop_tagline'    => (string)$row['shop_tagline'],
        'name_color'      => (string)($row['name_color'] ?? ''),
        'name_color_dark' => (string)($row['name_color_dark'] ?? ''),
        'accent_color'    => (string)($row['accent_color'] ?? ''),
        'has_logo'        => $hasLogo,
        'logo_url'        => $hasLogo ? ('api.php?action=shop-logo&v=' . rawurlencode((string)$row['ver'])) : '',
    ];
}

