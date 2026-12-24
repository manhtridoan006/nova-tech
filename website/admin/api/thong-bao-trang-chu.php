<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/thong-bao-trang-chu.php';
require_once STORE_ROOT.'/dung-chung/php/giao-dien-thong-bao.php';
if ($method==='GET') respond(['notice'=>notice_config(),'appearance'=>notice_appearance_read()]);
$cards=$data['cards'] ?? [];
if (!is_array($cards) || count($cards)>12) fail('Tối đa 12 thẻ nội dung.');
$cards=array_map(function($row){
    if (!is_array($row)) fail('Thẻ nội dung không hợp lệ.');
    return ['title'=>text_field($row,'title','Tiêu đề thẻ',80),
        'text'=>text_field($row,'text','Nội dung thẻ',420)];
},array_values($cards));
$message=text_field($data,'message','Nội dung thông báo',2400,true);
$enabled=home_flag($data['enabled'] ?? false);
if ($enabled && !$message && !$cards) fail('Nhập nội dung hoặc ít nhất một thẻ.');
$value=['enabled'=>$enabled,'title'=>text_field($data,'title','Tiêu đề thông báo',100),
    'message'=>$message,'cards'=>$cards,'snooze'=>int_field($data['snooze'] ?? 10,1,1440,'Số phút tạm ẩn'),
    'revision'=>bin2hex(random_bytes(12)),'updated'=>date('Y-m-d H:i:s')];
home_save('notice',$value);
respond(['notice'=>$value,'appearance'=>notice_appearance_read()]);
