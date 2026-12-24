<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// Mỗi kênh có danh sách máy chủ được phép. Không nhận URL tùy ý.
return [
    'facebook' => ['label'=>'Facebook', 'hint'=>'https://www.facebook.com/ten-trang', 'hosts'=>['facebook.com','www.facebook.com','m.facebook.com','fb.com','www.fb.com','fb.me']],
    'zalo' => ['label'=>'Zalo', 'hint'=>'https://zalo.me/so-dien-thoai', 'hosts'=>['zalo.me','www.zalo.me','oa.zalo.me','chat.zalo.me']],
    'messenger' => ['label'=>'Messenger', 'hint'=>'https://m.me/ten-trang', 'hosts'=>['m.me','www.m.me','messenger.com','www.messenger.com']],
];
