<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function body(): array
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        fail('Phương thức không hợp lệ.', 405);
    }
    if (($_SERVER['HTTP_SEC_FETCH_SITE']??'')==='cross-site') fail('Yêu cầu khác nguồn không hợp lệ.',403);
    if (!hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) {
        fail('Phiên làm việc đã thay đổi. Hãy tải lại trang.', 403);
    }
    if (str_starts_with(strtolower($_SERVER['CONTENT_TYPE'] ?? ''), 'multipart/form-data')) {
        if (!$_POST && !$_FILES) fail('Không nhận được file. Kiểm tra post_max_size và upload_max_filesize trong php.ini.',413);
        return $_POST;
    }
    if(strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json') fail('Yêu cầu JSON hoặc multipart.',415);
    $raw = file_get_contents('php://input', false, null, 0, 32769);
    if ($raw === false || strlen($raw) > 32768) {
        fail('Dữ liệu gửi lên quá lớn.', 413);
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        fail('Dữ liệu gửi lên không hợp lệ.', 400);
    }
    return $data;
}

function text_field(array $data, string $key, string $label, int $max, bool $optional = false): string
{
    $value = $data[$key] ?? '';
    if (!is_string($value)) {
        fail($label . ' không hợp lệ.');
    }
    $value = trim($value);
    if ((!$optional && $value === '') || mb_strlen($value, 'UTF-8') > $max) {
        fail($label . ' không hợp lệ hoặc quá dài.');
    }
    return $value;
}

function int_field($value, int $min, int $max, string $label): int
{
    $number = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]]);
    if ($number === false || is_bool($value)) {
        fail($label . ' không hợp lệ.');
    }
    return $number;
}

function duplicate_key(PDOException $error): bool
{
    return (int) ($error->errorInfo[1] ?? 0) === 1062;
}
