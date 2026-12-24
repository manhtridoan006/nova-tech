<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function fulfillment_available(bool $refresh=false): bool {
    static $ready=null;
    if($ready===null||$refresh)$ready=(int)sql("SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('store_order_tracking','store_order_events')")->fetchColumn()===2;
    return $ready;
}
function fulfillment_schema(): void {
    if(fulfillment_available())return;
    try{
        $script=file_get_contents(STORE_ROOT.'/database/nang_cap_v29_van_chuyen.sql');
        if($script===false)throw new RuntimeException('Missing fulfillment migration');
        foreach(explode(';',$script) as $s)if(trim($s)!=='')db()->exec($s);
        if(!fulfillment_available(true))throw new RuntimeException('Incomplete tracking schema');
    }catch(Throwable $e){error_log('[V29 tracking schema] '.get_class($e).' code='.$e->getCode());fail('Hãy nhập database/nang_cap_v29_van_chuyen.sql vào database hiện tại.',503);}
}
function fulfillment_event(int $id,string $status): void {
    // No guessed timestamps for past events. Call inside the order transition transaction.
    if(fulfillment_available())sql('INSERT INTO store_order_events(order_id,status) VALUES(?,?)',[$id,$status]);
}
function fulfillment_order(array $order): array {
    $id=(int)$order['id'];$tracking=null;
    $events=[['status'=>'pending','created_at'=>$order['created_at']]];
    if(fulfillment_available()){
        $tracking=sql('SELECT carrier,tracking_code,estimated_date,revision,updated_at FROM store_order_tracking WHERE order_id=?',[$id])->fetch()?:null;
        $events=array_merge($events,sql('SELECT status,created_at FROM store_order_events WHERE order_id=? ORDER BY id',[$id])->fetchAll());
    }
    if($order['status']==='completed'&&!empty($order['completed_at'])&&!in_array('completed',array_column($events,'status'),true)){
        $events[]=['status'=>'completed','created_at'=>$order['completed_at']];
    }
    return ['tracking'=>$tracking,'events'=>$events];
}
function fulfillment_date($raw): ?string {
    if($raw===''||$raw===null)return null;
    if(!is_string($raw)||!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$raw))fail('Ngày dự kiến không hợp lệ.');
    $d=DateTimeImmutable::createFromFormat('!Y-m-d',$raw);
    if(!$d||$d->format('Y-m-d')!==$raw||$raw<'2000-01-01'||$raw>'2100-12-31')fail('Ngày dự kiến không hợp lệ.');
    return $raw;
}
function fulfillment_save(int $uid,array $d): array {
    $id=int_field($d['id']??null,1,2147483647,'Đơn hàng');
    $revision=int_field($d['revision']??0,0,2147483647,'Phiên bản');
    $carrier=text_field($d,'carrier','Đơn vị vận chuyển',80);
    $code=text_field($d,'tracking_code','Mã vận đơn',100);
    $eta=fulfillment_date($d['estimated_date']??'');
    $pdo=db();$pdo->beginTransaction();
    try{
        $status=sql('SELECT status FROM orders WHERE id=? FOR UPDATE',[$id])->fetchColumn();
        if($status===false)fail('Không tìm thấy đơn.',404);
        if(!in_array($status,['confirmed','shipping'],true))fail('Chỉ cập nhật vận đơn khi đơn đã xác nhận hoặc đang giao.',409);
        $old=sql('SELECT revision FROM store_order_tracking WHERE order_id=? FOR UPDATE',[$id])->fetchColumn();
        if($old===false){
            if($revision!==0)fail('Thông tin đã thay đổi, tải lại đơn hàng.',409);
            sql('INSERT INTO store_order_tracking(order_id,carrier,tracking_code,estimated_date,updated_by) VALUES(?,?,?,?,?)',[$id,$carrier,$code,$eta,$uid]);
        }else{
            if((int)$old!==$revision)fail('Thông tin đã thay đổi, tải lại đơn hàng.',409);
            sql('UPDATE store_order_tracking SET carrier=?,tracking_code=?,estimated_date=?,updated_by=?,revision=revision+1 WHERE order_id=?',[$carrier,$code,$eta,$uid,$id]);
        }
        $pdo->commit();return ['ok'=>true];
    }catch(Throwable $e){try{if($pdo->inTransaction())$pdo->rollBack();}catch(Throwable $ignored){}throw $e;}
}
