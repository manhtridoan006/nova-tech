<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT . '/dung-chung/php/lien-he.php';
header('Cache-Control: no-store');
respond(['channels'=>contact_public()]);
