<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function enterprise_schema(): void {
    static $ready=false;
    if($ready)return;
    $count=(int)sql("SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('store_suppliers','store_purchase_orders','store_purchase_items')")->fetchColumn();
    if($count!==3){
        try {
            $script=file_get_contents(STORE_ROOT.'/database/nang_cap_v28.sql');
            if($script===false)throw new RuntimeException('Missing V28 migration');
            foreach(explode(';',$script) as $s)if(trim($s)!=='')db()->exec($s);
        } catch(Throwable $err) {
            error_log('[V28 schema] '.get_class($err).' code='.$err->getCode());
            fail('Cần nhập database/nang_cap_v28.sql vào database đang sử dụng.',503);
        }
    }
    $ready=true;
}

function enterprise_transaction(callable $work) {
    db()->beginTransaction();
    try{$result=$work();db()->commit();return $result;}
    catch(Throwable $e){try{if(db()->inTransaction())db()->rollBack();}catch(Throwable $ignored){}throw $e;}
}

function enterprise_audit(int $uid,string $action,int $target): void {
    sql("INSERT INTO store_audit(user_id,actor_role,action_name,target_id,http_status) VALUES(?,'admin',?,?,200)",[$uid,$action,$target]);
}
function enterprise_page(array $data,int $total): array {
    $pages=max(1,(int)ceil($total/10));
    $page=min($pages,int_field($data['page']??1,1,1000000,'Trang'));
    return ['page'=>$page,'pages'=>$pages,'total'=>$total,'offset'=>($page-1)*10];
}
function enterprise_supplier_save(int $uid,array $d): array {
    $id=int_field($d['id']??0,0,2147483647,'Nhà cung cấp');
    $code=strtoupper(text_field($d,'code','Mã nhà cung cấp',40));
    if(!preg_match('/^[A-Z0-9][A-Z0-9_-]{0,39}$/D',$code))fail('Mã chỉ gồm chữ A-Z, số, gạch ngang hoặc gạch dưới.');
    $name=text_field($d,'name','Tên nhà cung cấp',160);
    $phone=text_field($d,'phone','Số điện thoại',32,true);
    $email=text_field($d,'email','Email',190,true);
    if($email!==''&&!filter_var($email,FILTER_VALIDATE_EMAIL))fail('Email không hợp lệ.');
    $note=text_field($d,'note','Ghi chú',500,true);
    $active=int_field($d['active']??1,0,1,'Trạng thái');
    $revision=$id?int_field($d['revision']??null,1,2147483647,'Phiên bản dữ liệu'):0;
    try{return enterprise_transaction(function()use($uid,$id,$code,$name,$phone,$email,$note,$active,$revision){
        if($id){
            if(!sql('UPDATE store_suppliers SET code=?,name=?,phone=?,email=?,note=?,active=?,revision=revision+1 WHERE id=? AND revision=?',[$code,$name,$phone,$email,$note,$active,$id,$revision])->rowCount())fail('Nhà cung cấp đã thay đổi. Tải lại danh sách.',409);
        }else{
            sql('INSERT INTO store_suppliers(code,name,phone,email,note,active) VALUES(?,?,?,?,?,?)',[$code,$name,$phone,$email,$note,$active]);
            $id=(int)db()->lastInsertId();
        }
        enterprise_audit($uid,'supplier-save',$id);
        return ['id'=>$id];
    });}catch(PDOException $e){if(duplicate_key($e))fail('Mã nhà cung cấp đã được sử dụng.',409);throw $e;}
}
function enterprise_suppliers(array $d): array {
    $q=text_field($d,'q','Tìm kiếm',100,true);
    $where=$q===''?'':' WHERE (name LIKE ? OR code LIKE ?)';
    $params=$q===''?[]:['%'.$q.'%','%'.$q.'%'];
    $p=enterprise_page($d,(int)sql('SELECT COUNT(*) FROM store_suppliers'.$where,$params)->fetchColumn());
    $rows=sql('SELECT id,code,name,phone,email,note,active,revision FROM store_suppliers'.$where.' ORDER BY id DESC LIMIT 10 OFFSET '.$p['offset'],$params)->fetchAll();
    return $p+['rows'=>$rows,'q'=>$q];
}
function enterprise_purchase_fields(array $d): array {
    $supplier=int_field($d['supplier_id']??null,1,2147483647,'Nhà cung cấp');
    $key=$d['request_key']??'';
    if(!is_string($key)||!preg_match('/^[a-f0-9]{32}$/D',$key))fail('Mã yêu cầu không hợp lệ.');
    $note=text_field($d,'note','Ghi chú',500,true);
    $items=$d['items']??null;
    if(!is_array($items)||!array_is_list($items)||!count($items)||count($items)>20)fail('Mỗi phiếu cần 1 đến 20 dòng sản phẩm.');
    $lines=[];$total=0;
    foreach($items as $line){
        if(!is_array($line))fail('Dòng sản phẩm không hợp lệ.');
        $id=int_field($line['id']??null,1,2147483647,'Sản phẩm');
        if(isset($lines[$id]))fail('Mỗi SKU chỉ xuất hiện một lần trong phiếu.');
        $qty=int_field($line['quantity']??null,1,100000,'Số lượng nhập');
        $cost=int_field($line['unit_cost']??null,0,2000000000,'Giá nhập');
        $lines[$id]=['id'=>$id,'quantity'=>$qty,'unit_cost'=>$cost];$total+=$qty*$cost;
    }
    ksort($lines,SORT_NUMERIC);
    $hash=hash('sha256',json_encode([$supplier,$note,array_values($lines)],JSON_THROW_ON_ERROR));
    return compact('supplier','key','note','lines','total','hash');
}
function enterprise_purchase_replay(int $uid,array $p): ?array {
    $old=sql('SELECT id,created_by,request_hash FROM store_purchase_orders WHERE request_key=?',[$p['key']])->fetch();
    if(!$old)return null;
    if((int)$old['created_by']!==$uid||!hash_equals($old['request_hash'],$p['hash']))fail('Mã phiếu đã được dùng cho dữ liệu khác. Hãy tạo phiếu mới.',409);
    return ['id'=>(int)$old['id'],'replayed'=>true];
}
function enterprise_purchase_create(int $uid,array $d): array {
    $p=enterprise_purchase_fields($d);
    $prior=enterprise_purchase_replay($uid,$p);if($prior)return $prior;
    try{return enterprise_transaction(function()use($uid,$p){
        $supplier=sql('SELECT id,name,active FROM store_suppliers WHERE id=? FOR UPDATE',[$p['supplier']])->fetch();
        if(!$supplier||!(int)$supplier['active'])fail('Nhà cung cấp không còn hoạt động.',409);
        $ids=array_keys($p['lines']);$marks=implode(',',array_fill(0,count($ids),'?'));
        $products=sql("SELECT id,sku,name FROM products WHERE id IN ($marks) ORDER BY id FOR UPDATE",$ids)->fetchAll();
        if(count($products)!==count($ids))fail('Có sản phẩm không còn tồn tại.',409);
        sql('INSERT INTO store_purchase_orders(supplier_id,supplier_name,request_key,request_hash,total,note,created_by) VALUES(?,?,?,?,?,?,?)',[$p['supplier'],$supplier['name'],$p['key'],$p['hash'],$p['total'],$p['note'],$uid]);
        $id=(int)db()->lastInsertId();
        foreach($products as $row){
            $line=$p['lines'][(int)$row['id']];
            sql('INSERT INTO store_purchase_items(purchase_id,product_id,sku,product_name,quantity,unit_cost) VALUES(?,?,?,?,?,?)',[$id,$row['id'],$row['sku'],$row['name'],$line['quantity'],$line['unit_cost']]);
        }
        enterprise_audit($uid,'purchase-create',$id);
        return ['id'=>$id,'replayed'=>false];
    });}catch(PDOException $e){if(duplicate_key($e)){ $old=enterprise_purchase_replay($uid,$p);if($old)return $old; }throw $e;}
}
function enterprise_stock_after(int $stock,int $quantity): int {
    if($stock<0||$quantity<1||$quantity>100000||$stock>1000000-$quantity)fail('Tồn kho vượt giới hạn 1.000.000. Không nhập phiếu.',409);
    return $stock+$quantity;
}
// Compatibility entrypoint: do not bypass the V29 receipt ledger.
function enterprise_purchase_transition(int $uid,array $d): array {
    require_once __DIR__.'/warehouse-v29.php';
    warehouse_schema();
    if(($d['op']??'')==='receive')return warehouse_receive($uid,$d);
    if(($d['op']??'')==='cancel')return warehouse_cancel($uid,$d);
    fail('Thao tác không hợp lệ.');
}
function enterprise_purchases(array $d): array {
    $status=$d['status']??'';
    if(!in_array($status,['','draft','received','cancelled'],true))fail('Trạng thái không hợp lệ.');
    $where=$status===''?'':' WHERE status=?';
    $params=$status===''?[]:[$status];
    $page=enterprise_page($d,(int)sql('SELECT COUNT(*) FROM store_purchase_orders'.$where,$params)->fetchColumn());
    $rows=sql('SELECT id,supplier_name,status,total,note,created_at,received_at,cancelled_at,EXISTS(SELECT 1 FROM store_purchase_receipts r WHERE r.purchase_id=store_purchase_orders.id) AS has_receipts FROM store_purchase_orders'.$where.' ORDER BY id DESC LIMIT 10 OFFSET '.$page['offset'],$params)->fetchAll();
    return $page+['rows'=>$rows,'status'=>$status];
}
function enterprise_purchase_detail(array $d): array {
    $id=int_field($d['id']??null,1,2147483647,'Mã phiếu');
    $po=sql('SELECT id,supplier_name,status,total,note,created_at,received_at,cancelled_at,created_by,received_by FROM store_purchase_orders WHERE id=?',[$id])->fetch();
    if(!$po)fail('Không tìm thấy phiếu.',404);
    return ['purchase'=>$po,'items'=>sql('SELECT product_id,sku,product_name,quantity,unit_cost,stock_before,stock_after FROM store_purchase_items WHERE purchase_id=? ORDER BY product_id',[$id])->fetchAll()];
}
function enterprise_overview(): array {
    account_schema();
    // Rolling intervals use order creation (no shipping-start timestamp in base schema).
    $orders=sql("SELECT COALESCE(SUM(status='pending'),0) AS pending,COALESCE(SUM(status='pending' AND created_at<NOW()-INTERVAL 24 HOUR),0) AS old_pending,COALESCE(SUM(status='shipping' AND created_at<NOW()-INTERVAL 72 HOUR),0) AS old_shipping FROM orders WHERE status IN ('pending','shipping')")->fetch();
    $support=(int)sql("SELECT COUNT(*) FROM support_tickets WHERE status='open' AND updated_at<NOW()-INTERVAL 24 HOUR")->fetchColumn();
    $returns=(int)sql("SELECT COUNT(*) FROM return_requests WHERE status='pending' AND updated_at<NOW()-INTERVAL 24 HOUR")->fetchColumn();
    $waiting=(int)sql("SELECT COUNT(*) FROM store_purchase_orders WHERE status='draft'")->fetchColumn();
    $suppliers=(int)sql("SELECT COUNT(*) FROM store_suppliers WHERE active=1")->fetchColumn();
    $receipts=sql("SELECT COUNT(*) AS receipts,COALESCE(SUM(total),0) AS value FROM store_purchase_orders WHERE status='received' AND received_at>=NOW()-INTERVAL 30 DAY")->fetch();
    $recent=sql("SELECT id,supplier_name,total,received_at FROM store_purchase_orders WHERE status='received' ORDER BY received_at DESC,id DESC LIMIT 5")->fetchAll();
    return compact('orders','support','returns','waiting','suppliers','receipts','recent');
}

function enterprise_export(): void {
    require_once STORE_ROOT.'/admin/nghiep-vu/thuong-mai-v26.php';
    $rows=sql("SELECT p.id,p.supplier_name,p.received_at,i.sku,i.product_name,i.quantity,i.unit_cost,i.stock_before,i.stock_after
      FROM store_purchase_orders p JOIN store_purchase_items i ON i.purchase_id=p.id
      WHERE p.status='received' AND p.received_at>=NOW()-INTERVAL 30 DAY
      ORDER BY p.id DESC,i.product_id LIMIT 20001")->fetchAll(PDO::FETCH_NUM);
    if(count($rows)>20000)fail('Báo cáo vượt 20.000 dòng. Liên hệ quản trị để trích xuất dữ liệu riêng.');
    header('Content-Type: text/csv; charset=UTF-8');
    header('Content-Disposition: attachment; filename="nhap-kho-30-ngay.csv"');
    header('Cache-Control: no-store, private');
    session_write_close();
    $out=fopen('php://output','wb');
    fwrite($out,"\xEF\xBB\xBF");
    fputcsv($out,['Mã phiếu','Nhà cung cấp','Ngày nhập','SKU','Sản phẩm','Số lượng','Giá nhập','Tồn trước','Tồn sau'],',','"','');
    foreach($rows as $row)fputcsv($out,array_map('commerce26_csv_cell',$row),',','"','');
    fclose($out);exit;
}
