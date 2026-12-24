<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT . '/dung-chung/php/giao-dien-trang.php';
$page = appearance_page($data['page'] ?? null);
if ($action === 'appearance-image') appearance_send_image($page);
respond(['appearance'=>appearance_read($page)]);
