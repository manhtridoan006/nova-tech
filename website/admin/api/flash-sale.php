<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/flash-sale.php';
if ($method==='GET') respond(['flash'=>flash_config()]);
$start=home_time($data,'start','Ngày bắt đầu');
$end=home_time($data,'end','Ngày kết thúc');
if ($end <= $start) fail('Ngày kết thúc phải sau ngày bắt đầu.');
$ids=$data['ids'] ?? null;
if (!is_array($ids) || count($ids)>100) fail('Chọn tối đa 100 sản phẩm.');
$ids=array_values(array_unique(array_map(fn($id)=>home_product_id($id,false),$ids)));
$enabled=home_flag($data['enabled'] ?? false);
if ($enabled && !$ids) fail('Hãy chọn ít nhất một sản phẩm hoặc tắt Flash Sale.');
$prices=[]; $raw=$data['prices']??[]; if(!is_array($raw))fail('Giá không hợp lệ.'); foreach($ids as $id){if(!isset($raw[$id]) || $raw[$id]==='')continue; $base=(int)sql('SELECT price FROM products WHERE id=?',[$id])->fetchColumn(); $prices[$id]=int_field($raw[$id],1,max(0,$base-1),'Giá Flash Sale');}
$value=['prices'=>$prices,'enabled'=>$enabled,'title'=>text_field($data,'title','Tên chương trình',80),'ids'=>$ids,
    'start'=>$start,'end'=>$end,'automatic'=>false];
home_save('flash-sale',$value);
respond(['flash'=>flash_config()]);
