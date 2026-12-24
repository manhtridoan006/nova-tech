<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT . '/dung-chung/php/giao-dien-trang.php';

appearance_schema();
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    respond([
        'appearances'=>['login'=>appearance_read('login'),'support'=>appearance_read('support')],
        'defaults'=>['login'=>appearance_default_view('login'),'support'=>appearance_default_view('support')],
    ]);
}
$page = appearance_page($data['page'] ?? null);
respond(['appearance'=>appearance_save($page,$data)]);
