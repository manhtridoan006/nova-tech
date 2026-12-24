<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/shopping-pro.php';
if($action==='shopping-product'){
    $raw=$data['recent']??'';
    if(!is_string($raw)||strlen($raw)>65||($raw!==''&&!preg_match('/^[1-9][0-9]{0,9}(?:,[1-9][0-9]{0,9}){0,5}$/D',$raw)))fail('Lịch sử không hợp lệ.');
    $ids=$raw===''?[]:array_map(fn($n)=>int_field($n,1,2147483647,'Sản phẩm'),explode(',',$raw));
    respond(shopping_product(int_field($data['id']??null,1,2147483647,'Sản phẩm'),array_values(array_unique($ids))));
}
if($action==='shopping-loyalty'){if(($user['role']??null)!=='customer')fail('Chỉ tài khoản khách hàng.',403);respond(shopping_loyalty((int)$user['id']));}
fail('Không tìm thấy chức năng.',404);
