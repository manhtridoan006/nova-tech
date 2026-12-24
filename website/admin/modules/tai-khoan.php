<?php
defined('STORE_MODULE') || exit;
require_user(true);
v11_schema();
require_once STORE_ROOT."/admin/nghiep-vu/giao-dien-module.php";
if($isPost){
    $id=int_field($input['id']??null,1,2147483647,'Tài khoản');
    $role=sql('SELECT role FROM users WHERE id=?',[$id])->fetchColumn();
    if($role!=='customer')fail('Không được sửa tài khoản Admin.',403);
    $locked=int_field($input['locked']??0,0,1,'Khóa');
    $staff=int_field($input['staff']??0,0,1,'Vai trò');
    sql('INSERT INTO store_access(user_id,locked,staff,revision) VALUES(?,?,?,1) ON DUPLICATE KEY UPDATE locked=VALUES(locked),staff=VALUES(staff),revision=revision+1',[$id,$locked,$staff]);
    echo '<p class="module-notice" role="status">Đã cập nhật; phiên cũ bị thu hồi.</p>';
}
$total=(int)sql("SELECT COUNT(*) FROM users WHERE role='customer'")->fetchColumn();
[$page,$last,$off]=admin_paging($total,$input['page']??1);
$rows=sql("SELECT u.id,u.name,u.email,COALESCE(a.locked,0) locked,COALESCE(a.staff,0) staff FROM users u LEFT JOIN store_access a ON a.user_id=u.id WHERE u.role='customer' ORDER BY u.id DESC LIMIT 10 OFFSET $off")->fetchAll();
?>
<section class="panel module-panel">
<header class="module-head"><h2>Phân quyền và khóa tài khoản</h2><p>Nhân viên quản lý sản phẩm, tồn kho, đơn hàng và hỗ trợ. Admin có toàn quyền.</p></header>
<div class="table-wrap"><table><thead><tr><th scope="col">Tài khoản</th><th scope="col">Trạng thái hiện tại</th><th scope="col">Cập nhật quyền truy cập</th></tr></thead><tbody>
<?php if(!$rows):?><tr><td colspan="3" class="module-empty">Chưa có tài khoản khách hàng.</td></tr><?php endif?>
<?php foreach($rows as $r):?><tr><td><strong><?=e($r['name'])?></strong><small><?=e($r['email'])?></small></td>
<td><span class="module-tag <?=$r['locked']?'warn':'ok'?>"><?=$r['locked']?'Đã khóa':'Hoạt động'?></span><small><?=$r['staff']?'Nhân viên':'Khách hàng'?></small></td>
<td><form method="post" class="module-inline"><input type="hidden" name="id" value="<?=e($r['id'])?>"><input type="hidden" name="page" value="<?=$page?>">
<label>Vai trò<select name="staff"><option value="0">Khách hàng</option><option value="1" <?=$r['staff']?'selected':''?>>Nhân viên</option></select></label>
<label>Trạng thái<select name="locked"><option value="0">Hoạt động</option><option value="1" <?=$r['locked']?'selected':''?>>Đã khóa</option></select></label>
<button class="button button-purple">Lưu</button></form></td></tr><?php endforeach?>
</tbody></table></div><?php admin_pager($total,$page,$last);?>
</section>
