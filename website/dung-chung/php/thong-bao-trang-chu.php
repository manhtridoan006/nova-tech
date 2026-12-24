<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__ . '/trang-chu.php';
function notice_default(): array {
    return ['enabled'=>false,'title'=>'Thông báo cửa hàng','message'=>'','cards'=>[], 'snooze'=>10,'revision'=>'','updated'=>''];
}
function notice_config(): array { return home_get('notice',notice_default()); }
