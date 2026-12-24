<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit;
define('STORE_API',true);
define('STORE_ROOT',dirname(__DIR__));
require STORE_ROOT.'/dung-chung/php/phan-hoi.php';
require STORE_ROOT.'/dung-chung/php/du-lieu.php';
require STORE_ROOT.'/admin/nghiep-vu/warehouse-v29.php';
require STORE_ROOT.'/dung-chung/php/fulfillment-v29.php';
function check(bool $ok,string $label):void{if(!$ok)throw new RuntimeException($label);}
function denied(callable $fn):void{try{$fn();}catch(ApiError $e){return;}throw new RuntimeException('Expected validation failure');}
check(warehouse_parse_lines([['id'=>3,'quantity'=>1],['id'=>1,'quantity'=>2]])===[1=>2,3=>1],'stable lock order');
denied(fn()=>warehouse_parse_lines([['id'=>3,'quantity'=>0]]));
denied(fn()=>warehouse_parse_lines([['id'=>3,'quantity'=>1],['id'=>3,'quantity'=>1]]));
check(fulfillment_date('2028-02-29')==='2028-02-29','leap date');
check(fulfillment_date('')===null,'optional date');
denied(fn()=>fulfillment_date('2026-02-30'));
echo "PASS: receipt input and tracking date validation.\n";
