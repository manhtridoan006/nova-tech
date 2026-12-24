<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
define('STORE_ROOT',dirname(__DIR__));define('STORE_API',true);
require STORE_ROOT.'/admin/nghiep-vu/sao-luu.php';
function check($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
$now=10000000;
$rows=[];
foreach([['new','auto',0,false],['recent','auto',1,false],['old','auto',10,false],['locked','auto',50,true],['manual','manual',50,false]] as [$id,$type,$days,$protected])$rows[]=['id'=>$id,'type'=>$type,'created'=>$now-$days*86400,'protected'=>$protected];
$p=['keep'=>2,'days'=>0,'include_manual'=>false];
check(sys_retention_candidates($rows,$p,$now)===['old'],'count without expiry');
$p=['keep'=>999,'days'=>5,'include_manual'=>false];
check(sys_retention_candidates($rows,$p,$now)===['old'],'expiry independent of count');
$p=['keep'=>999,'days'=>5,'include_manual'=>true];
check(sys_retention_candidates($rows,$p,$now)===['old','manual'],'manual opt-in');
check(sys_retention_candidates([['id'=>'one','type'=>'auto','created'=>0,'protected'=>false]],$p,$now)===[],'keep newest despite age');
echo "PASS: count, age, protected, manual opt-in, newest preserved\n";
