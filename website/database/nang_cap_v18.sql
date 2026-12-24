CREATE TABLE IF NOT EXISTS store_maintenance (
    id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
    enabled TINYINT UNSIGNED NOT NULL DEFAULT 0,
    title VARCHAR(100) NOT NULL DEFAULT 'Website đang bảo trì',
    message VARCHAR(1000) NOT NULL DEFAULT 'Cửa hàng đang nâng cấp hệ thống để phục vụ bạn tốt hơn. Vui lòng quay lại sau.',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
