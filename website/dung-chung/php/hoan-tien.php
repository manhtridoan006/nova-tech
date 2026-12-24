<?php
defined('STORE_API') || exit;
require_once __DIR__.'/thanh-toan-v11.php';
function refund_full(int $id): string {
 v11_schema();account_schema();$cfg=services();
 db()->beginTransaction();
 try{
  $o=sql('SELECT status FROM orders WHERE id=? FOR UPDATE',[$id])->fetch();
  $p=sql('SELECT * FROM store_payments WHERE order_id=? FOR UPDATE',[$id])->fetch();
  if(!$o||!$p||!in_array($p['status'],['paid','manual_review'],true))fail('Không có thanh toán đủ điều kiện hoàn tiền.',409);
  $return=sql("SELECT id FROM return_requests WHERE order_id=? AND kind='return' AND status='resolved' LIMIT 1",[$id])->fetchColumn();
  if($o['status']!=='cancelled'&&!$return)fail('Chỉ hoàn toàn bộ khi đơn bị hủy hoặc yêu cầu trả hàng đã xử lý.',409);
  if(!in_array($p['provider'],['momo','vnpay'],true)||!in_array($p['provider'],payment_options(),true))fail('Chuyển khoản/COD cần hoàn tiền thủ công hoặc chưa cấu hình cổng.',409);
  if(sql('SELECT order_id FROM store_refunds WHERE order_id=?',[$id])->fetchColumn())fail('Đã tạo yêu cầu hoàn tiền; kiểm tra đối soát trước khi thực hiện thêm.',409);
  $ref='R'.$id.bin2hex(random_bytes(8));$amount=(int)$p['amount'];
  sql("INSERT INTO store_refunds(order_id,reference,amount,status) VALUES(?,?,?,'processing')",[$id,$ref,$amount]);db()->commit();
 }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
 $ok=false;
 try {
  if($p['provider']==='momo'){
   $m=$cfg['momo'];$q=['partnerCode'=>$m['partner'],'orderId'=>$ref,'requestId'=>$ref,'amount'=>$amount,'transId'=>(int)$p['provider_txn'],'description'=>'Hoan tien don '.$id];
   $q['signature']=momo_sign($q+['accessKey'=>$m['access']],$m['secret']);$q['lang']='vi';
   $r=payment_http('https://test-payment.momo.vn/v2/gateway/api/refund',$q);
   $ok=($r['resultCode']??null)===0 && ($r['partnerCode']??null)===$m['partner'] && ($r['orderId']??null)===$ref && ($r['requestId']??null)===$ref && (int)($r['amount']??0)===$amount;
  }else{
   $v=$cfg['vnpay'];$q=['vnp_RequestId'=>$ref,'vnp_Version'=>'2.1.0','vnp_Command'=>'refund','vnp_TmnCode'=>$v['merchant'],'vnp_TransactionType'=>'02','vnp_TxnRef'=>$p['reference'],'vnp_Amount'=>$amount*100,'vnp_TransactionNo'=>$p['provider_txn'],'vnp_TransactionDate'=>$p['provider_date'],'vnp_CreateBy'=>'Admin','vnp_CreateDate'=>date('YmdHis'),'vnp_IpAddr'=>$_SERVER['REMOTE_ADDR']??'127.0.0.1','vnp_OrderInfo'=>'Hoan tien don '.$id];
   $q['vnp_SecureHash']=hash_hmac('sha512',implode('|',$q),$v['secret']);
   $r=payment_http('https://sandbox.vnpayment.vn/merchant_webapi/api/transaction',$q);
   $keys=['vnp_ResponseId','vnp_Command','vnp_ResponseCode','vnp_Message','vnp_TmnCode','vnp_TxnRef','vnp_Amount','vnp_BankCode','vnp_PayDate','vnp_TransactionNo','vnp_TransactionType','vnp_TransactionStatus','vnp_OrderInfo'];
   $raw=implode('|',array_map(fn($k)=>(string)($r[$k]??''),$keys));
   $ok=is_string($r['vnp_SecureHash']??null)&&hash_equals(hash_hmac('sha512',$raw,$v['secret']),$r['vnp_SecureHash'])&&($r['vnp_ResponseCode']??'')==='00'&&($r['vnp_TransactionStatus']??'')==='00'&&($r['vnp_TmnCode']??'')===$v['merchant']&&($r['vnp_TxnRef']??'')===$p['reference']&&(int)($r['vnp_Amount']??0)===$amount*100&&($r['vnp_TransactionType']??'')==='02';
  }
 }catch(Throwable $e){error_log('Refund needs reconciliation: '.$e->getMessage());}
 db()->beginTransaction();
 try{sql('UPDATE store_refunds SET status=? WHERE order_id=?',[$ok?'refunded':'manual_review',$id]);if($ok)sql("UPDATE store_payments SET status='refunded' WHERE order_id=?",[$id]);db()->commit();}catch(Throwable $e){db()->rollBack();throw $e;}
 return $ok?'Đã xác nhận hoàn tiền sandbox.':'Cần đối soát trên cổng thanh toán; không gửi lại tự động.';
}
