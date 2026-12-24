<?php
declare(strict_types=1);
define('STORE_ROOT',__DIR__);define('STORE_API',true);
require STORE_ROOT.'/dung-chung/php/an-ninh.php';
security_headers();
date_default_timezone_set('Asia/Ho_Chi_Minh');
header('Content-Type: application/json');header('Cache-Control: no-store');
foreach(['phan-hoi','ket-noi','du-lieu','v11','thanh-toan-v11'] as $f)require STORE_ROOT.'/dung-chung/php/'.$f.'.php';
$provider=$_GET['provider']??'vnpay';
try{
 $c=services();$code='97';
 if($provider==='vnpay' && $_SERVER['REQUEST_METHOD']==='GET' && $c['vnpay']['secret']){
  $q=$_GET;unset($q['provider']);$sig=$q['vnp_SecureHash']??'';unset($q['vnp_SecureHash'],$q['vnp_SecureHashType']);
  $valid=is_string($sig);foreach($q as $k=>$v)if(!str_starts_with($k,'vnp_')||!is_string($v))$valid=false;
  if($valid && hash_equals(vnp_sign($q,$c['vnpay']['secret']),$sig) && ($q['vnp_TmnCode']??'')===$c['vnpay']['merchant']){
   $code='99';
   if(($q['vnp_ResponseCode']??'')==='00' && ($q['vnp_TransactionStatus']??'')==='00' && ctype_digit($q['vnp_Amount']??'') && (int)$q['vnp_Amount']%100===0 && !empty($q['vnp_TransactionNo']) && preg_match('/^\d{14}$/D',$q['vnp_PayDate']??'')){
    $code=payment_paid('vnpay',$q['vnp_TxnRef']??'',intdiv((int)$q['vnp_Amount'],100),$q['vnp_TransactionNo'],$q['vnp_PayDate']);
   }
  }
  echo json_encode(['RspCode'=>$code,'Message'=>$code==='00'?'Confirm success':'Not confirmed']);exit;
 }
 if($provider==='momo' && $_SERVER['REQUEST_METHOD']==='POST' && $c['momo']['secret']){
  $q=json_decode(file_get_contents('php://input',false,null,0,16384),true,512,JSON_THROW_ON_ERROR);
  $fields=['amount','extraData','message','orderId','orderInfo','orderType','partnerCode','payType','requestId','responseTime','resultCode','transId'];$p=['accessKey'=>$c['momo']['access']];
  foreach($fields as $k){if(!isset($q[$k])||!is_scalar($q[$k]))throw new RuntimeException('Invalid');$p[$k]=$q[$k];}
  if(!is_string($q['signature']??null)||!hash_equals(momo_sign($p,$c['momo']['secret']),$q['signature'])||$q['partnerCode']!==$c['momo']['partner']||$q['requestId']!==$q['orderId'])throw new RuntimeException('Invalid');
  if((int)$q['resultCode']===0 && ctype_digit((string)$q['amount']) && !empty($q['transId'])){$code=payment_paid('momo',$q['orderId'],(int)$q['amount'],(string)$q['transId'],date('YmdHis'));if(!in_array($code,['00','02']))throw new RuntimeException('Rejected');}
  http_response_code(204);exit;
 }
 http_response_code(400);
}catch(Throwable $e){error_log('Payment callback rejected: '.get_class($e));if($provider==='vnpay')echo '{"RspCode":"99","Message":"Rejected"}';else http_response_code(400);}
