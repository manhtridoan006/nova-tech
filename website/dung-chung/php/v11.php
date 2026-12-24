<?php
declare(strict_types=1);
defined('STORE_API') || exit;
function v11_schema(): void {
    static $done=false;
    if($done)return;
    $n=sql("SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('store_access','store_audit','store_vouchers','store_order_discounts','store_password_resets','store_payments','store_refunds')")->fetchColumn();
    if((int)$n<7)foreach(explode(';',file_get_contents(STORE_ROOT.'/database/nang_cap_v11.sql')) as $s)if(trim($s)!=='')db()->exec($s);
    $done=true;
}
function access_info(int $id): array {
    v11_schema();
    return sql('SELECT locked,staff,revision FROM store_access WHERE user_id=?',[$id])->fetch() ?: ['locked'=>0,'staff'=>0,'revision'=>0];
}
function backoffice(array $user): bool { return in_array($user['role'],['admin','staff'],true); }
function staff_modules(): array {return ['don-hang','san-pham','ton-kho','ho-tro','mua-su-kien'];}
function admin_route(array $user,string $action): void {
    if($user['role']==='admin')return;
    $allowed=['admin-season','admin','admin-product','product-image','save-product','archive-product','admin-orders','order-status','admin-tracking','support-status'];
    if($user['role']==='staff' && (in_array($action,$allowed,true) || ($action==='admin-module' && in_array($_GET['module']??'',staff_modules(),true))))return;
    fail('Bạn không có quyền thực hiện thao tác này.',403);
}
function audit_start(array $user,string $action,array $data): void {
    if(!backoffice($user))return;
    $name=$action.($action==='admin-module'?':'.substr((string)($_GET['module']??''),0,60):'');
    $id=filter_var($data['id']??null,FILTER_VALIDATE_INT)?:null;
    register_shutdown_function(static function()use($user,$name,$id){
        try { if(db()->inTransaction())db()->rollBack(); sql('INSERT INTO store_audit(user_id,actor_role,action_name,target_id,http_status) VALUES(?,?,?,?,?)',[$user['id'],$user['role'],$name,$id,http_response_code()?:200]); } catch(Throwable $e){error_log('V11 audit: '.$e->getMessage());}
    });
}
