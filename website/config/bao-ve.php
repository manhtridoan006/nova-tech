<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// Cứu hộ tại máy chủ: true => tắt lớp giới hạn API bất kể cài đặt Admin.
// Không để người truy cập web sửa file này.
return [
    'force_off' => false,
    // null: tự tạo thư mục bên ngoài DocumentRoot (XAMPP: C:/xampp/store-guard-data).
    // Có thể chỉ định thư mục tuyệt đối riêng, có quyền ghi cho PHP và ngoài web root.
    'storage_directory' => null,
    'defaults' => [
        'mode' => 'enforce', // enforce | monitor | off
        'per_ip' => 240,
        'auth' => 12,
        'write' => 90,
        'global' => 0, // 0 = tắt trần toàn máy chủ; chỉ bật sau khi đo lưu lượng thật.
    ],
];
