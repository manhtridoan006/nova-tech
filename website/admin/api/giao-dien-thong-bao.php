<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_user(true);
require_once STORE_ROOT.'/dung-chung/php/giao-dien-thong-bao.php';
if($method==='POST'){
    $value=$data['appearance']??null;
    if(!is_array($value))fail('Cấu hình giao diện không hợp lệ.');
    $appearance=notice_appearance_validate($value);
    home_save('notice-appearance-v16',$appearance);
}else $appearance=notice_appearance_read();
respond(['appearance'=>$appearance,'defaults'=>notice_appearance_defaults()]);
