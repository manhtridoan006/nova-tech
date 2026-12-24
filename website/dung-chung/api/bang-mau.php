<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/bang-mau.php';
if($method==='GET')respond(['theme'=>theme_read(),'defaults'=>theme_defaults()]);
require_user(true);
$value=$data['theme']??null;
if(!is_array($value))fail('Bảng màu không hợp lệ.');
$area=$data['area']??null;
if($area!==null){
    if(!is_string($area)||!array_key_exists($area,theme_defaults())||!isset($value[$area])||!is_array($value[$area]))fail('Khu vực màu không hợp lệ.');
    $part=$value[$area];
    $theme=home_change('theme-v12',theme_defaults(),function($current)use($area,$part){
        return theme_validate(array_replace($current,[$area=>$part]));
    });
}else{
    $theme=theme_validate($value);
    home_save('theme-v12',$theme);
}
respond(['theme'=>$theme]);
