<?php
defined('STORE_API') || exit;
function services(): array {static $cfg;return $cfg??=require STORE_ROOT.'/config/dich-vu.php';}
function payment_options(): array {
 $c=services();$out=['cod'];
 if($c['momo']['partner'] && $c['momo']['access'] && $c['momo']['secret'])$out[]='momo';
 if($c['vnpay']['merchant'] && $c['vnpay']['secret'])$out[]='vnpay';
 if($c['bank']['account'] && $c['bank']['name'] && $c['bank']['bank'])$out[]='bank';
 return $out;
}
function payment_choice(array $data): string {
 $p=$data['payment_method']??'cod';if(!in_array($p,payment_options(),true))fail('Phương thức thanh toán chưa được cấu hình.',409);return $p;
}
function payment_create(int $id,string $p,int $amount): void {
 if($p==='cod')return;
 if($amount<1000)fail('Thanh toán trực tuyến tối thiểu 1.000đ.');
 sql('INSERT INTO store_payments(order_id,provider,reference,amount) VALUES(?,?,?,?)',[$id,$p,'S'.$id.bin2hex(random_bytes(8)),$amount]);
}
function payment_info(int $id): ?array {
 v11_schema();
 $p=sql('SELECT provider,reference,amount,status,paid_at FROM store_payments WHERE order_id=?',[$id])->fetch();
 return $p?:null;
}
function payment_http(string $url,array $body): array {
 $c=curl_init($url);curl_setopt_array($c,[CURLOPT_POST=>true,CURLOPT_POSTFIELDS=>json_encode($body,JSON_THROW_ON_ERROR),CURLOPT_HTTPHEADER=>['Content-Type: application/json'],CURLOPT_RETURNTRANSFER=>true,CURLOPT_TIMEOUT=>35,CURLOPT_CONNECTTIMEOUT=>10,CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2]);
 $r=curl_exec($c);$status=curl_getinfo($c,CURLINFO_HTTP_CODE);curl_close($c);
 if($r===false || $status<200 || $status>=300)throw new RuntimeException('Cổng thanh toán không phản hồi hợp lệ.');
 $result=json_decode($r,true,512,JSON_THROW_ON_ERROR);if(!is_array($result))throw new RuntimeException('Phản hồi không hợp lệ.');return $result;
}
function vnp_sign(array $p,string $key): string {ksort($p,SORT_STRING);return hash_hmac('sha512',http_build_query($p,'','&',PHP_QUERY_RFC1738),$key);}
function momo_sign(array $p,string $secret): string {ksort($p,SORT_STRING);$s=[];foreach($p as $k=>$v)$s[]=$k.'='.$v;return hash_hmac('sha256',implode('&',$s),$secret);}
function payment_start(array $p): array {
 $c=services();$ref=$p['reference'];$amount=(int)$p['amount'];$id=(int)$p['order_id'];
 if($p['provider']==='bank')return ['bank'=>$c['bank'],'reference'=>$ref,'amount'=>$amount];
 if($p['provider']==='vnpay'){
  $v=$c['vnpay'];$q=['vnp_Version'=>'2.1.0','vnp_Command'=>'pay','vnp_TmnCode'=>$v['merchant'],'vnp_Amount'=>$amount*100,'vnp_CurrCode'=>'VND','vnp_TxnRef'=>$ref,'vnp_OrderInfo'=>'Thanh toan don '.$id,'vnp_OrderType'=>'other','vnp_Locale'=>'vn','vnp_ReturnUrl'=>$c['public_url'].'/payment-return.html','vnp_IpAddr'=>$_SERVER['REMOTE_ADDR']??'127.0.0.1','vnp_CreateDate'=>date('YmdHis'),'vnp_ExpireDate'=>date('YmdHis',time()+900)];
  $q['vnp_SecureHash']=vnp_sign($q,$v['secret']);return ['url'=>'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?'.http_build_query($q,'','&',PHP_QUERY_RFC1738)];
 }
 $m=$c['momo'];$q=['partnerCode'=>$m['partner'],'requestId'=>$ref,'amount'=>$amount,'orderId'=>$ref,'orderInfo'=>'Thanh toan don '.$id,'redirectUrl'=>$c['public_url'].'/payment-return.html','ipnUrl'=>$c['public_url'].'/payment-notify.php?provider=momo','requestType'=>'captureWallet','extraData'=>''];
 $q['signature']=momo_sign($q+['accessKey'=>$m['access']],$m['secret']);$q['lang']='vi';$q['autoCapture']=true;
 $r=payment_http('https://test-payment.momo.vn/v2/gateway/api/create',$q);
 if(($r['resultCode']??-1)!==0 || ($r['orderId']??'')!==$ref || !isset($r['payUrl']) || !str_starts_with($r['payUrl'],'https://'))fail('MoMo chưa tạo được thanh toán.',502);
 return ['url'=>$r['payUrl']];
}
// Chỉ webhook đã xác thực hoặc đối soát ngân hàng bởi Admin được gọi.
function payment_paid(string $provider,string $ref,int $amount,string $txn,string $date): string {
 v11_schema();db()->beginTransaction();
 try {
  $lookup=sql('SELECT order_id FROM store_payments WHERE reference=? AND provider=?',[$ref,$provider])->fetchColumn();
  if(!$lookup){db()->rollBack();return '01';}
  $order=sql('SELECT status FROM orders WHERE id=? FOR UPDATE',[$lookup])->fetchColumn();
  $p=sql('SELECT * FROM store_payments WHERE order_id=? FOR UPDATE',[$lookup])->fetch();
  if(!$p || !$order){db()->rollBack();return '01';}
  if((int)$p['amount']!==$amount){db()->rollBack();return '04';}
  if($p['status']!=='pending'){db()->rollBack();return '02';}
  sql("UPDATE store_payments SET status=?,provider_txn=?,provider_date=?,paid_at=NOW() WHERE order_id=?",[$order==='cancelled'?'manual_review':'paid',$txn,$date,$lookup]);db()->commit();return '00';
 }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
}
