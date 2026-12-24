<?php
declare(strict_types=1);
defined('STORE_API') || exit;
if(($user['role']??null)!=='admin')fail('Chỉ Admin được phép.',403);
require_once STORE_ROOT.'/admin/nghiep-vu/thuong-mai-v26.php';
if($action==='admin-commerce-export')commerce26_csv($data);
if($method==='GET')respond(commerce26_report($data));
$op=$data['op']??'';
if($op==='threshold'){home_save('commerce_v26',['threshold'=>int_field($data['threshold']??null,1,999,'Ngưỡng tồn kho')]);respond(['ok'=>true]);}
if($op==='stock'){
    $id=int_field($data['id']??null,1,2147483647,'Sản phẩm');$expected=int_field($data['expected']??null,0,4294967295,'Tồn kho hiện tại');$delta=int_field($data['delta']??null,-100000,100000,'Số lượng điều chỉnh');
    if(!$delta)fail('Số lượng điều chỉnh phải khác 0.');
    db()->beginTransaction();try{
        $p=sql('SELECT stock FROM products WHERE id=? FOR UPDATE',[$id])->fetch();
        if(!$p)fail('Sản phẩm không tồn tại.',404);
        if((int)$p['stock']!==$expected)fail('Tồn kho đã thay đổi. Hãy làm mới trước khi điều chỉnh.',409);
        $next=(int)$p['stock']+$delta;if($next<0||$next>1000000)fail('Tồn kho sau điều chỉnh phải từ 0 đến 1.000.000.');
        sql('UPDATE products SET stock=? WHERE id=?',[$next,$id]);
        sql('INSERT INTO store_audit(user_id,actor_role,action_name,target_id,http_status) VALUES(?,?,?,?,200)',[$user['id'],'admin','stock-adjust:'.($delta>0?'+':'').$delta,$id]);
        db()->commit();respond(['stock'=>$next]);
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
}
fail('Thao tác không hợp lệ.');
