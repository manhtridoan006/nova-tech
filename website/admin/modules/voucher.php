<?php
defined('STORE_MODULE') || exit; require_user(true);v11_schema();
require_once STORE_ROOT."/admin/nghiep-vu/giao-dien-module.php";
require_once STORE_ROOT.'/dung-chung/php/trang-chu.php';
if($isPost){
 $code=strtoupper(text_field($input,'code','Mã',32));if(!preg_match('/^[A-Z0-9_-]{3,32}$/D',$code))fail('Mã gồm 3–32 chữ, số, dấu gạch.');
 $kind=$input['kind']??'';if(!in_array($kind,['fixed','percent'],true))fail('Loại không hợp lệ.');
 $value=int_field($input['value']??null,1,$kind==='percent'?100:1000000000,'Mức giảm');
 $start=home_time($input,'start','Bắt đầu');$end=home_time($input,'end','Kết thúc');if($end<=$start)fail('Ngày kết thúc phải sau ngày bắt đầu.');
 $nums=[];foreach(['min_subtotal','max_discount','usage_limit','per_user_limit'] as $f)$nums[]=int_field($input[$f]??0,0,1000000000,$f);
 sql('INSERT INTO store_vouchers(code,kind,value,min_subtotal,max_discount,usage_limit,per_user_limit,starts_at,ends_at,enabled) VALUES(?,?,?,?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE kind=VALUES(kind),value=VALUES(value),min_subtotal=VALUES(min_subtotal),max_discount=VALUES(max_discount),usage_limit=VALUES(usage_limit),per_user_limit=VALUES(per_user_limit),starts_at=VALUES(starts_at),ends_at=VALUES(ends_at),enabled=VALUES(enabled)',[$code,$kind,$value,...$nums,$start,$end,int_field($input['enabled']??0,0,1,'Trạng thái')]);
 echo '<p class="module-notice" role="status">Đã lưu voucher.</p>';
}
$total=(int)sql('SELECT COUNT(*) FROM store_vouchers')->fetchColumn();
[$page,$last,$off]=admin_paging($total,$input['page']??1);
$rows=sql("SELECT * FROM store_vouchers ORDER BY code LIMIT 10 OFFSET $off")->fetchAll();
?>
<section class="panel module-panel">
<header class="module-head"><h2>Thiết lập voucher</h2><p>Tạo mã mới hoặc nhập lại mã đã có để cập nhật. Lượt sử dụng được ghi khi đặt đơn, kể cả đơn hủy.</p></header>
<div class="module-body"><form method="post" class="module-form">
<fieldset><legend>Thông tin mã giảm giá</legend><div class="module-grid">
<label>Mã voucher<input name="code" required maxlength="32" placeholder="VD: SALE2026"></label>
<label>Loại giảm<select name="kind"><option value="fixed">Số tiền (đ)</option><option value="percent">Phần trăm (%)</option></select></label>
<label>Giá trị giảm<input type="number" name="value" min="1" required placeholder="Nhập mức giảm"></label>
<label>Trạng thái<select name="enabled"><option value="1">Bật</option><option value="0">Tắt</option></select></label>
</div></fieldset>
<fieldset><legend>Điều kiện sử dụng</legend><div class="module-grid">
<label>Đơn tối thiểu (đ)<input type="number" name="min_subtotal" min="0" value="0" required></label>
<label>Giảm tối đa (đ)<input type="number" name="max_discount" min="0" value="0"></label>
<label>Tổng lượt<input type="number" name="usage_limit" min="0" value="0"></label>
<label>Lượt mỗi khách<input type="number" name="per_user_limit" min="0" value="1"></label>
</div><p class="module-hint">Giá trị 0 ở giới hạn lượt hoặc mức giảm tối đa nghĩa là không giới hạn.</p></fieldset>
<fieldset><legend>Thời gian áp dụng</legend><div class="module-grid">
<label>Bắt đầu<input type="datetime-local" name="start" required></label>
<label>Kết thúc<input type="datetime-local" name="end" required></label></div></fieldset>
<div class="module-actions"><button type="reset" class="button button-outline">Đặt lại</button><button class="button button-purple">Lưu voucher</button></div>
</form></div></section>
<section class="panel module-panel"><header class="module-head"><h2>Danh sách voucher</h2><p><?=$total?> mã giảm giá</p></header>
<div class="table-wrap"><table><thead><tr><th>Mã</th><th>Mức giảm</th><th>Thời gian</th><th>Trạng thái</th></tr></thead><tbody>
<?php if(!$rows):?><tr><td colspan="4" class="module-empty">Chưa có voucher. Tạo mã đầu tiên ở phía trên.</td></tr><?php endif?>
<?php foreach($rows as $r):?><tr><td><strong><?=e($r['code'])?></strong></td><td><?=number_format((int)$r['value'],0,',','.')?> <?=$r['kind']==='percent'?'%':'đ'?></td><td><?=e($r['starts_at'])?><small>Đến <?=e($r['ends_at'])?></small></td><td><span class="module-tag <?=$r['enabled']?'ok':'warn'?>"><?=$r['enabled']?'Bật':'Tắt'?></span></td></tr><?php endforeach?>
</tbody></table></div><?php admin_pager($total,$page,$last);?>
</section>
