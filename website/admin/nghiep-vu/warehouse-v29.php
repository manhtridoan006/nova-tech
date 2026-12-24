<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function warehouse_schema(): void {
    static $ready=false;
    if($ready)return;
    $count=(int)sql("SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('store_purchase_receipts','store_purchase_receipt_items')")->fetchColumn();
    if($count!==2){
        try {
            $script=file_get_contents(STORE_ROOT.'/database/nang_cap_v29_kho.sql');
            if($script===false)throw new RuntimeException('Missing warehouse migration');
            foreach(explode(';',$script) as $s)if(trim($s)!=='')db()->exec($s);
        }catch(Throwable $e){error_log('[V29 warehouse schema] '.get_class($e).' code='.$e->getCode());fail('Hãy nhập database/nang_cap_v29_kho.sql vào database hiện tại (sau V28).',503);}
    }
    $ready=true;
}
function warehouse_received(int $purchase): array {
    $rows=sql('SELECT i.product_id,SUM(i.quantity) AS qty FROM store_purchase_receipts r JOIN store_purchase_receipt_items i ON i.receipt_id=r.id WHERE r.purchase_id=? GROUP BY i.product_id',[$purchase])->fetchAll();
    $qty=[];foreach($rows as $x)$qty[(int)$x['product_id']]=(int)$x['qty'];return $qty;
}
function warehouse_parse_lines($items): array {
    if(!is_array($items)||!array_is_list($items)||!count($items)||count($items)>20)fail('Chọn ít nhất một dòng nhận hàng, tối đa 20.');
    $out=[];
    foreach($items as $item){
        if(!is_array($item))fail('Dòng nhận hàng không hợp lệ.');
        $id=int_field($item['id']??null,1,2147483647,'Sản phẩm');
        if(isset($out[$id]))fail('SKU bị trùng trong đợt nhập.');
        $out[$id]=int_field($item['quantity']??null,1,100000,'Số lượng nhận');
    }
    ksort($out,SORT_NUMERIC);return $out;
}
function warehouse_receive(int $uid,array $d): array {
    $id=int_field($d['id']??null,1,2147483647,'Mã phiếu');
    // Legacy full-receive action remains compatible. A full receipt receives only the balance.
    $partial=($d['op']??'')==='receive-part';
    $requested=$partial?warehouse_parse_lines($d['items']??null):[];
    $key=$partial?($d['request_key']??''):substr(hash('sha256','v29-full-receipt:'.$id),0,32);
    if(!is_string($key)||!preg_match('/^[a-f0-9]{32}$/D',$key))fail('Mã đợt nhập không hợp lệ.');
    $hash=hash('sha256',json_encode([$id,$partial,$requested],JSON_THROW_ON_ERROR));
    return enterprise_transaction(function()use($id,$uid,$partial,$requested,$key,$hash){
        $po=sql('SELECT id,status FROM store_purchase_orders WHERE id=? FOR UPDATE',[$id])->fetch();
        if(!$po)fail('Không tìm thấy phiếu.',404);
        $old=sql('SELECT id,purchase_id,received_by,request_hash FROM store_purchase_receipts WHERE request_key=?',[$key])->fetch();
        if($old){
            if((int)$old['purchase_id']!==$id||($partial&&(int)$old['received_by']!==$uid)||!hash_equals($old['request_hash'],$hash))fail('Mã đợt nhập đã được dùng. Tải lại phiếu.',409);
            return ['id'=>$id,'receipt_id'=>(int)$old['id'],'status'=>$po['status'],'replayed'=>true];
        }
        if(!$partial&&$po['status']==='received')return ['id'=>$id,'status'=>'received','replayed'=>true];
        if($po['status']!=='draft')fail('Phiếu đã kết thúc.',409);
        $rows=sql('SELECT product_id,quantity,sku,unit_cost,stock_before FROM store_purchase_items WHERE purchase_id=? ORDER BY product_id',[$id])->fetchAll();
        if(!$rows)fail('Phiếu không có sản phẩm.',409);
        $prior=warehouse_received($id);
        $remaining=[];$lookup=[];
        foreach($rows as $line){
            $product=(int)$line['product_id'];$left=(int)$line['quantity']-($prior[$product]??0);
            if($left<0)fail('Dữ liệu nhập kho không nhất quán.',409);
            $remaining[$product]=$left;$lookup[$product]=$line;
        }
        $qty=$partial?$requested:array_filter($remaining,fn($v)=>$v>0);
        if(!$qty)fail('Phiếu đã nhận đủ hàng.',409);
        foreach($qty as $product=>$n)if(!isset($remaining[$product])||$n>$remaining[$product])fail('Số lượng nhận vượt số lượng còn lại. Hãy tải lại phiếu.',409);
        sql('INSERT INTO store_purchase_receipts(purchase_id,request_key,request_hash,received_by) VALUES(?,?,?,?)',[$id,$key,$hash,$uid]);
        $receipt=(int)db()->lastInsertId();
        foreach($qty as $product=>$n){
            $line=$lookup[$product];
            $p=sql('SELECT stock,sku FROM products WHERE id=? FOR UPDATE',[$product])->fetch();
            if(!$p||$p['sku']!==$line['sku'])fail('SKU đã thay đổi hoặc bị xóa. Hãy kiểm tra phiếu.',409);
            $old=(int)$p['stock'];$after=enterprise_stock_after($old,$n);
            sql('UPDATE products SET stock=? WHERE id=?',[$after,$product]);
            sql('INSERT INTO store_purchase_receipt_items(receipt_id,product_id,quantity,unit_cost,stock_before,stock_after) VALUES(?,?,?,?,?,?)',[$receipt,$product,$n,$line['unit_cost'],$old,$after]);
            sql('UPDATE store_purchase_items SET stock_before=COALESCE(stock_before,?),stock_after=? WHERE purchase_id=? AND product_id=?',[$old,$after,$id,$product]);
            $remaining[$product]-=$n;
        }
        $status=array_sum($remaining)===0?'received':'draft';
        if($status==='received')sql("UPDATE store_purchase_orders SET status='received',received_at=NOW(),received_by=? WHERE id=?",[$uid,$id]);
        enterprise_audit($uid,'purchase-receipt',$id);
        return ['id'=>$id,'receipt_id'=>$receipt,'status'=>$status,'replayed'=>false];
    });
}
function warehouse_cancel(int $uid,array $d): array {
    $id=int_field($d['id']??null,1,2147483647,'Mã phiếu');
    return enterprise_transaction(function()use($id,$uid){
        $po=sql('SELECT status FROM store_purchase_orders WHERE id=? FOR UPDATE',[$id])->fetchColumn();
        if($po===false)fail('Không tìm thấy phiếu.',404);
        if($po==='cancelled')return ['id'=>$id,'status'=>'cancelled','replayed'=>true];
        if($po!=='draft'||sql('SELECT id FROM store_purchase_receipts WHERE purchase_id=? LIMIT 1',[$id])->fetchColumn())fail('Phiếu đã nhập một phần hoặc toàn bộ, không thể hủy.',409);
        sql("UPDATE store_purchase_orders SET status='cancelled',cancelled_at=NOW() WHERE id=?",[$id]);
        enterprise_audit($uid,'purchase-cancel',$id);
        return ['id'=>$id,'status'=>'cancelled'];
    });
}
function warehouse_detail(array $data): array {
    $d=enterprise_purchase_detail($data);$id=(int)$d['purchase']['id'];
    $received=warehouse_received($id);
    // V28 completed receipts have no per-batch records: preserve their original full-receipt semantics.
    $legacy=$d['purchase']['status']==='received'&&!$received;
    foreach($d['items'] as &$line){
        $line['received']=$legacy?(int)$line['quantity']:($received[(int)$line['product_id']]??0);
        $line['remaining']=max(0,(int)$line['quantity']-$line['received']);
    }unset($line);
    $d['legacy_receipt']=$legacy;
    $d['receipts']=sql('SELECT r.id,r.received_at,r.received_by,i.product_id,i.quantity,i.unit_cost,i.stock_before,i.stock_after FROM store_purchase_receipts r JOIN store_purchase_receipt_items i ON i.receipt_id=r.id WHERE r.purchase_id=? ORDER BY r.id DESC,i.product_id LIMIT 201',[$id])->fetchAll();
    $d['receipt_history_truncated']=count($d['receipts'])>200;
    if($d['receipt_history_truncated'])array_pop($d['receipts']);
    return $d;
}
function warehouse_export(): void {
    require_once STORE_ROOT.'/admin/nghiep-vu/thuong-mai-v26.php';
    // Include V28 completed records and V29 actual batches; never count the same purchase twice.
    $rows=sql("SELECT p.id,r.id AS receipt_id,p.supplier_name,r.received_at,i.sku,i.product_name,ri.quantity,ri.unit_cost,ri.stock_before,ri.stock_after
        FROM store_purchase_receipts r JOIN store_purchase_orders p ON p.id=r.purchase_id
        JOIN store_purchase_receipt_items ri ON ri.receipt_id=r.id
        JOIN store_purchase_items i ON i.purchase_id=p.id AND i.product_id=ri.product_id
        WHERE r.received_at>=NOW()-INTERVAL 30 DAY
        UNION ALL
        SELECT p.id,NULL,p.supplier_name,p.received_at,i.sku,i.product_name,i.quantity,i.unit_cost,i.stock_before,i.stock_after
        FROM store_purchase_orders p JOIN store_purchase_items i ON i.purchase_id=p.id
        WHERE p.status='received' AND p.received_at>=NOW()-INTERVAL 30 DAY
        AND NOT EXISTS(SELECT 1 FROM store_purchase_receipts r WHERE r.purchase_id=p.id)
        ORDER BY received_at DESC,id DESC LIMIT 20001")->fetchAll(PDO::FETCH_NUM);
    if(count($rows)>20000)fail('Báo cáo vượt 20.000 dòng.');
    header('Content-Type: text/csv; charset=UTF-8');header('Content-Disposition: attachment; filename="dot-nhap-kho-30-ngay.csv"');header('Cache-Control: no-store, private');session_write_close();
    $out=fopen('php://output','wb');fwrite($out,"\xEF\xBB\xBF");
    fputcsv($out,['Phiếu','Đợt nhập (trống: V28)','Nhà cung cấp','Ngày nhập','SKU','Sản phẩm','Số nhận','Giá nhập','Tồn trước','Tồn sau'],',','"','');
    foreach($rows as $row)fputcsv($out,array_map('commerce26_csv_cell',$row),',','"','');
    fclose($out);exit;
}
