<?php
declare(strict_types=1);
defined('STORE_API') || exit;
// Tuyệt đối không đặt thư mục backup trực tiếp trong htdocs/public_html.
return [
    'backup_dir' => getenv('STORE_BACKUP_DIR') ?: null,
    'document_root' => getenv('STORE_DOCUMENT_ROOT') ?: null, // cần thiết khi CLI chạy ngoài XAMPP
    'max_bytes' => 512 * 1024 * 1024, // tổng dữ liệu SQL + mã nguồn + assets
    'keep_automatic' => 7, // chỉ luân chuyển bản tự động, không xóa bản thủ công
    'automatic_enabled' => true, // cần cài Task Scheduler/cron để thực sự tự động
];
