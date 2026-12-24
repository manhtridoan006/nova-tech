<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// Hash mới nhận mật khẩu Unicode 8–35 ký tự. Mã phiên bản phân biệt rõ với bcrypt cũ.
const PASSWORD_V2_PREFIX = 'store-v2:';
function valid_new_password($password): bool {
    return is_string($password) && strlen($password) <= 140 &&
        mb_check_encoding($password, 'UTF-8') && !str_contains($password, chr(0)) &&
        mb_strlen($password, 'UTF-8') >= 8 && mb_strlen($password, 'UTF-8') <= 35;
}
function password_material(string $password): string {
    return base64_encode(hash('sha384', "code-lo-store/password/v2\0" . $password, true));
}
function store_password_hash(string $password): string {
    return PASSWORD_V2_PREFIX . password_hash(password_material($password), PASSWORD_BCRYPT);
}
function store_password_verify($password, string $hash): bool {
    if (!is_string($password) || strlen($password)>140 || str_contains($password, chr(0))) return false;
    if (str_starts_with($hash, PASSWORD_V2_PREFIX)) {
        return valid_new_password($password) && password_verify(password_material($password), substr($hash, strlen(PASSWORD_V2_PREFIX)));
    }
    // Giữ tương thích tài khoản đã tạo từ bản cũ (có thể dài hơn 35 ký tự).
    return strlen($password) >= 8 && strlen($password) <= 72 && password_verify($password, $hash);
}
