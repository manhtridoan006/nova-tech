<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit;
define('STORE_API',true);
define('STORE_ROOT',dirname(__DIR__));
require STORE_ROOT.'/dung-chung/php/phan-hoi.php';
require STORE_ROOT.'/dung-chung/php/du-lieu.php';
require STORE_ROOT.'/admin/nghiep-vu/enterprise-v28.php';
function check(bool $ok,string $label):void{if(!$ok)throw new RuntimeException($label);}
function denied(callable $fn):void{try{$fn();}catch(ApiError $e){return;}throw new RuntimeException('Expected validation failure');}
$d=['supplier_id'=>1,'request_key'=>str_repeat('a',32),'note'=>'test','items'=>[
 ['id'=>2,'quantity'=>3,'unit_cost'=>100],
 ['id'=>1,'quantity'=>5,'unit_cost'=>50]
]];
$p=enterprise_purchase_fields($d);
check($p['total']===550,'total');check(array_keys($p['lines'])===[1,2],'lock order');
$d['items']=array_reverse($d['items']);check($p['hash']===enterprise_purchase_fields($d)['hash'],'stable request hash');
$d['items'][]=$d['items'][0];denied(fn()=>enterprise_purchase_fields($d));
check(enterprise_stock_after(99,1)===100,'receipt stock');
denied(fn()=>enterprise_stock_after(999999,2));
denied(fn()=>enterprise_stock_after(5,-1));
check(enterprise_page(['page'=>999],11)['page']===2,'page bound');
echo "PASS: server-side purchase validation, request normalization, inventory bounds and pagination.\n";
