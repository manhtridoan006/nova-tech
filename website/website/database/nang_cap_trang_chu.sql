-- Cấu hình banner, flash sale và thông báo trang chủ.
-- Chạy trên database hiện tại nếu tài khoản PHP không có quyền CREATE.
-- Không thay đổi hoặc xóa dữ liệu đang có.
CREATE TABLE IF NOT EXISTS store_home_settings (
    setting_key VARCHAR(64) NOT NULL PRIMARY KEY,
    setting_value MEDIUMTEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
