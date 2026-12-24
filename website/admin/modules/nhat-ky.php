<?php
defined('STORE_MODULE') || exit; require_user(true);v11_schema();
require_once STORE_ROOT."/admin/nghiep-vu/giao-dien-module.php";
$total=(int)sql('SELECT COUNT(*) FROM store_audit')->fetchColumn();
[$page,$last,$off]=admin_paging($total,$input['page']??1,50);
$rows=sql("SELECT a.*,u.name FROM store_audit a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 50 OFFSET $off")->fetchAll();
?><section class="panel module-panel"><header class="module-head"><h2>Nhật ký thao tác</h2><p>Ghi thao tác POST của Admin/nhân viên đã xác thực. Không lưu mật khẩu hoặc mã OTP.</p></header><div class="table-wrap"><table><thead><tr><th>Thời gian</th><th>Tài khoản</th><th>Thao tác</th><th>Mã đối tượng</th><th>HTTP</th></tr></thead><tbody><?php if(!$rows):?><tr><td colspan="5" class="module-empty">Chưa có nhật ký thao tác.</td></tr><?php endif?><?php foreach($rows as $r):?><tr><td><?=e($r['created_at'])?></td><td><?=e($r['name'])?> (<?=e($r['actor_role'])?>)</td><td><?=e($r['action_name'])?></td><td><?=e($r['target_id'])?></td><td><?=e($r['http_status'])?></td></tr><?php endforeach?></tbody></table></div><?php admin_pager($total,$page,$last);?></section>
