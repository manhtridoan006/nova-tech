<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/admin/nghiep-vu/he-thong.php';
if(($user['role']??'')!=='admin')fail('Chỉ Admin được quản lý hệ thống.',403);
if($action==='admin-system-download'){
    $id=$data['id']??'';
    if(!is_string($id)||!sys_filename($id))fail('Bản sao lưu không hợp lệ.',404);
    try{$lock=sys_backup_lock(true);}catch(RuntimeException $e){fail($e->getMessage(),$e->getCode()===409?409:503);}
    try{$path=sys_backup_path($id);}catch(Throwable $e){sys_backup_unlock($lock);fail('Không tìm thấy bản sao lưu.',404);}
    $fh=@fopen($path,'rb');if(!$fh){sys_backup_unlock($lock);fail('Không đọc được bản sao lưu.',404);}
    session_write_close();
    header('Content-Type: application/zip');
    header('Content-Disposition: attachment; filename="'.$id.'"');
    header('Content-Length: '.filesize($path));
    header('Cache-Control: no-store, private');
    try{fpassthru($fh);}finally{fclose($fh);sys_backup_unlock($lock);}exit;
}
if($method==='GET')respond(sys_status($data));
if(($data['op']??'')!=='backup')respond(sys_backup_mutate($data,(int)$user['id']));
session_write_close();
ignore_user_abort(true);
$backupRef=bin2hex(random_bytes(6));
// Keep a small reserve for fatal error reporting; no sensitive exception detail sent to browser.
$reserve=str_repeat(' ',262144);
$backupDone=false;
register_shutdown_function(static function()use(&$reserve,&$backupDone,$backupRef){
    $reserve=null;
    $e=error_get_last();
    if($backupDone||!$e||!in_array($e['type'],[E_ERROR,E_PARSE,E_CORE_ERROR,E_COMPILE_ERROR,E_USER_ERROR,E_RECOVERABLE_ERROR],true))return;
    error_log('V25.1 backup fatal ref='.$backupRef.' type='.$e['type'].' line='.$e['line']);
    if(!headers_sent()){
        http_response_code(500);
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(['error'=>'Sao lưu bị PHP gián đoạn. Kiểm tra error.log (mã '.$backupRef.').','ref'=>$backupRef],JSON_UNESCAPED_UNICODE);
    }
});
try{$backup=sys_create_backup('manual');}catch(Throwable $e){
    $backupDone=true;
    error_log('V25.1 backup failure ref='.$backupRef.' '.get_class($e).' code='.$e->getCode());
    fail(($e instanceof RuntimeException && !$e instanceof PDOException ? $e->getMessage() : 'Không tạo được bản sao lưu. Kiểm tra cấu hình và nhật ký PHP.').' [Mã '.$backupRef.']',503);
}
$backupDone=true;
respond(['backup'=>$backup],201);
