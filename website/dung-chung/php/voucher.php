<?php
defined('STORE_API') || exit;
function voucher_discount(string $code,int $uid,int $subtotal): int {
    if($code==='')return 0;
    $v=sql('SELECT * FROM store_vouchers WHERE code=? FOR UPDATE',[$code])->fetch();
    if(!$v || !$v['enabled'] || strtotime($v['starts_at'])>time() || strtotime($v['ends_at'])<=time() || $subtotal<(int)$v['min_subtotal'])fail('Voucher không hợp lệ, hết hạn hoặc chưa đủ giá trị đơn.',409);
    $uses=sql('SELECT user_id FROM store_order_discounts WHERE code=? FOR UPDATE',[$code])->fetchAll(PDO::FETCH_COLUMN);
    $n=count($uses);$u=count(array_filter($uses,fn($id)=>(int)$id===$uid));
    if(($v['usage_limit'] && $n>=$v['usage_limit']) || ($v['per_user_limit'] && $u>=$v['per_user_limit']))fail('Voucher đã hết lượt.',409);
    $d=$v['kind']==='percent'?intdiv($subtotal*(int)$v['value'],100):(int)$v['value'];
    return min($subtotal,$d,$v['max_discount']?(int)$v['max_discount']:PHP_INT_MAX);
}
