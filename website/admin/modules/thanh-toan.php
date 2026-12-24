<?php
defined('STORE_MODULE')||exit;require_user(true);v11_schema();
require_once STORE_ROOT."/admin/nghiep-vu/giao-dien-module.php";
require_once STORE_ROOT.'/dung-chung/php/hoan-tien.php';
if($isPost){
 $id=int_field($input['id']??null,1,2147483647,'Mã đơn');$op=$input['operation']??'';
 if($op==='bank'){
  $p=sql("SELECT * FROM store_payments WHERE order_id=? AND provider='bank' AND status='pending'",[$id])->fetch();
  if(!$p)fail('Không có giao dịch chuyển khoản chờ xác nhận.');
  $txn=text_field($input,'transaction','Mã giao dịch ngân hàng',100); if((int)($input['amount']??0)!==(int)$p['amount'])fail('Số tiền đối soát không trùng khớp.');
  if(payment_paid('bank',$p['reference'],(int)$p['amount'],$txn,date('YmdHis'))!=='00')fail('Giao dịch không thể xác nhận.');
  echo '<p class="module-notice" role="status">Đã ghi nhận đối soát chuyển khoản.</p>';
 }elseif($op==='refund'){echo '<p class="module-notice" role="status">'.e(refund_full($id)).'</p>';}else fail('Thao tác không hợp lệ.');
}
$total=(int)sql('SELECT COUNT(*) FROM store_payments p JOIN orders o ON o.id=p.order_id')->fetchColumn();
[$page,$last,$off]=admin_paging($total,$input['page']??1);
$rows=sql("SELECT p.*,o.status order_status,r.status refund_status FROM store_payments p JOIN orders o ON o.id=p.order_id LEFT JOIN store_refunds r ON r.order_id=p.order_id ORDER BY p.order_id DESC LIMIT 10 OFFSET $off")->fetchAll();
?><section class="panel module-panel"><header class="module-head"><h2>Thanh toán &amp; hoàn tiền</h2><p>MoMo/VNPay sandbox. QR ngân hàng cần đối soát thực tế. Chỉ xác nhận sau khi kiểm tra số tiền và mã giao dịch. Hoàn tiền toàn phần cho đơn hủy hoặc trả hàng đã xử lý. Không gửi lại khi chưa rõ kết quả.</p><p>Phương thức đang bật: <?=e(implode(', ',payment_options()))?></p></header><div class="table-wrap"><table><thead><tr><th>Đơn</th><th>Phương thức</th><th>Số tiền</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody><?php if(!$rows):?><tr><td colspan="5" class="module-empty">Chưa có giao dịch thanh toán.</td></tr><?php endif?><?php foreach($rows as $r):?><tr><td>#<?=e($r['order_id'])?><br><?=e($r['reference'])?></td><td><?=e($r['provider'])?></td><td><?=number_format((int)$r['amount'],0,',','.')?> đ</td><td><?=e($r['status'])?><br><?=e($r['refund_status']??'')?></td><td><?php if($r['provider']==='bank'&&$r['status']==='pending'):?><form method="post" class="module-payment" data-confirm="Đã đối soát đúng số tiền và tài khoản ngân hàng?"><input type="hidden" name="page" value="<?=$page?>"><input type="hidden" name="id" value="<?=e($r['order_id'])?>"><input name="amount" type="number" min="1" required aria-label="Số tiền thực nhận" placeholder="Số tiền thực nhận"><input name="transaction" required maxlength="100" aria-label="Mã giao dịch ngân hàng" placeholder="Mã giao dịch ngân hàng"><button name="operation" value="bank" class="button button-outline">Xác nhận đã nhận</button></form><?php elseif(in_array($r['provider'],['momo','vnpay'])&&in_array($r['status'],['paid','manual_review'])&&!$r['refund_status']):?><form method="post" class="module-payment" data-confirm="Yêu cầu hoàn toàn bộ tiền qua cổng sandbox?"><input type="hidden" name="page" value="<?=$page?>"><input type="hidden" name="id" value="<?=e($r['order_id'])?>"><button name="operation" value="refund" class="button button-outline">Hoàn toàn bộ</button></form><?php endif?></td></tr><?php endforeach?></tbody></table></div><?php admin_pager($total,$page,$last);?></section>
