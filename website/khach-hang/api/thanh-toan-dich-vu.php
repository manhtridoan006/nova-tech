<?php
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/thanh-toan-v11.php';
require_once STORE_ROOT.'/dung-chung/php/voucher.php';
require_once STORE_ROOT.'/dung-chung/php/flash-sale.php';
if($action==='payment-options')respond(['methods'=>payment_options()]);
v11_schema();
if($action==='checkout-quote'){
 $items=$data['items']??null;if(!is_array($items)||count($items)<1||count($items)>50)fail('Giỏ hàng không hợp lệ.');
 $prices=flash_prices();$subtotal=0;$seen=[];
 foreach($items as $item){$id=int_field($item['id']??null,1,2147483647,'Sản phẩm');$qty=int_field($item['quantity']??null,1,999,'Số lượng');if(isset($seen[$id]))fail('Sản phẩm trùng.');$seen[$id]=true;$p=sql('SELECT id,price,stock,active FROM products WHERE id=?',[$id])->fetch();if(!$p||!$p['active']||$p['stock']<$qty)fail('Sản phẩm không đủ hàng.');$subtotal+=flash_product($p,$prices)['price']*$qty;}
 $shipping=$subtotal>=1000000?0:30000;db()->beginTransaction();
 try{$discount=voucher_discount(strtoupper(text_field($data,'voucher','Voucher',32,true)),$uid,$subtotal);db()->commit();}catch(Throwable $e){db()->rollBack();throw $e;}
 respond(['subtotal'=>$subtotal,'shipping'=>$shipping,'discount'=>$discount,'total'=>$subtotal+$shipping-$discount]);
}
$id=int_field($data['id']??null,1,2147483647,'Đơn hàng');
$p=sql("SELECT p.* FROM store_payments p JOIN orders o ON o.id=p.order_id WHERE p.order_id=? AND o.user_id=? AND o.status='pending' AND p.status='pending'",[$id,$uid])->fetch();
if(!$p || !in_array($p['provider'],payment_options(),true))fail('Đơn không còn chờ thanh toán hoặc dịch vụ chưa bật.',409);
respond(payment_start($p));
