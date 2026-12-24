<?php
declare(strict_types=1);
defined('STORE_API') || exit;

date_default_timezone_set('Asia/Ho_Chi_Minh');
header('Content-Type: application/json; charset=UTF-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
ini_set('session.use_trans_sid', '0');
ini_set('session.gc_maxlifetime', '86400');
session_name('NOVA_TECH_SESSION');
session_set_cookie_params([
    'httponly' => true,
    'secure' => secure_transport(),
    'lifetime' => 0,
    'samesite' => 'Lax',
]);
session_start();
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));

require_once __DIR__ . '/phan-hoi.php';
require_once __DIR__ . '/ket-noi.php';
require_once __DIR__ . '/phien.php';
require_once __DIR__ . '/du-lieu.php';
