<?php
declare(strict_types=1);
defined('STORE_API') || exit;

final class ApiError extends RuntimeException {}

function respond(array $data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR);
    exit;
}

function fail(string $message, int $code = 422): void
{
    throw new ApiError($message, $code);
}
