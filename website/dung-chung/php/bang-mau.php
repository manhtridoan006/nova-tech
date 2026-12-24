<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__.'/trang-chu.php';
function theme_defaults(): array {
 return [
   'shop'=>['accent'=>'#6836ed','background'=>'#f6f7fb'],
   'admin'=>['accent'=>'#6836ed','background'=>'#f6f7fb','sidebar'=>'#261745'],
 ];
}
function theme_lum(string $hex): float {
 $v=array_map(fn($i)=>hexdec(substr($hex,$i,2))/255,[1,3,5]);
 $v=array_map(fn($n)=>$n<=.04045?$n/12.92:pow(($n+.055)/1.055,2.4),$v);
 return .2126*$v[0]+.7152*$v[1]+.0722*$v[2];
}
function theme_validate(array $input): array {
 $out=theme_defaults();
 foreach($out as $area=>&$fields){
   foreach($fields as $key=>&$default){
      $v=$input[$area][$key]??null;
      if(!is_string($v)||!preg_match('/^#[a-f0-9]{6}$/iD',$v))fail('Mã màu không hợp lệ.');
      $v=strtolower($v);
      $lum=theme_lum($v);
      if($key==='background' && $lum<.72)fail('Chọn màu nền sáng để giữ chữ và thẻ sản phẩm dễ đọc.');
      if($key!=='background' && (1.05/($lum+.05))<4.5)fail('Màu nút hoặc menu quá sáng. Hãy chọn màu đậm để chữ trắng dễ đọc.');
      $default=$v;
   }unset($default);
 }unset($fields);
 return $out;
}
function theme_read(): array {
 try{return theme_validate(home_get('theme-v12',theme_defaults()));}
 catch(ApiError $e){return theme_defaults();}
}
