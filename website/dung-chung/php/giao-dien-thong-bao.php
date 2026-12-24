<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__.'/bang-mau.php';

function notice_appearance_defaults(): array {
    return ['head_start'=>'#482478','head_end'=>'#7253a3','accent'=>'#6136a0','background'=>'#f7f5fb','card'=>'#ffffff','radius'=>20,'width'=>820,'columns'=>3,'icon'=>'sparkle','blur'=>3,'dim'=>67];
}
function notice_appearance_validate(array $data): array {
    $out=notice_appearance_defaults();
    foreach(['head_start','head_end','accent','background','card'] as $key){
        $v=$data[$key]??null;
        if(!is_string($v)||!preg_match('/^#[a-f0-9]{6}$/iD',$v))fail('Mã màu không hợp lệ.');
        $v=strtolower($v);$lum=theme_lum($v);
        if(in_array($key,['head_start','head_end','accent'],true) && 1.05/($lum+.05)<4.5)fail('Màu tiêu đề và nút phải đủ đậm để chữ trắng dễ đọc.');
        if(in_array($key,['background','card'],true) && $lum<.72)fail('Màu nền và thẻ cần đủ sáng để nội dung dễ đọc.');
        $out[$key]=$v;
    }
    $out['radius']=int_field($data['radius']??null,0,32,'Bo góc');
    $out['width']=int_field($data['width']??null,480,1100,'Chiều rộng');
    $out['columns']=int_field($data['columns']??null,1,3,'Số cột');
    $out['blur']=int_field($data['blur']??null,0,8,'Độ mờ nền');
    $out['dim']=int_field($data['dim']??null,30,85,'Độ tối nền');
    $icon=$data['icon']??null;
    if(!in_array($icon,['sparkle','bell','gift','info','tag','heart','none'],true))fail('Biểu tượng không hợp lệ.');
    $out['icon']=$icon;
    return $out;
}
function notice_appearance_read(): array {
    try { return notice_appearance_validate(home_get('notice-appearance-v16',notice_appearance_defaults())); }
    catch(ApiError $e){return notice_appearance_defaults();}
}
