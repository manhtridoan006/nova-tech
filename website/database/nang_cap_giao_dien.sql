-- Bổ sung bảng riêng, không xóa/sửa bảng hoặc dữ liệu hiện có.
-- Chọn database đang dùng trong phpMyAdmin trước khi nhập.
CREATE TABLE IF NOT EXISTS `store_page_appearance` (
  `page_key` VARCHAR(20) NOT NULL PRIMARY KEY,
  `settings` MEDIUMTEXT NOT NULL,
  `image` MEDIUMBLOB NULL,
  `image_type` VARCHAR(30) NULL,
  `image_hash` CHAR(64) NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
