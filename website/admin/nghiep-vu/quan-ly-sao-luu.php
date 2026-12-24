<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/trang-chu.php';
const SYS_BACKUP_KEY='backup_manager_v253';

function sys_backup_defaults(): array {
    return ['keep'=>max(1,min(999,(int)sys_cfg()['keep_automatic'])),'days'=>0,'include_manual'=>false,'protected'=>[]];
}
function sys_backup_policy(): array {
    $s=home_get(SYS_BACKUP_KEY,sys_backup_defaults());
    // Corrupt settings must fail closed rather than silently unlocking protected files.
    if(!is_int($s['keep']??null)||$s['keep']<1||$s['keep']>999||
       !is_int($s['days']??null)||$s['days']<0||$s['days']>3650||
       !is_bool($s['include_manual']??null)||!is_array($s['protected']??null))throw new RuntimeException('Cấu hình sao lưu không hợp lệ.');
    foreach($s['protected'] as $id)if(!is_string($id)||!sys_filename($id))throw new RuntimeException('Danh sách khóa sao lưu không hợp lệ.');
    return $s;
}
function sys_backup_lock(bool $shared=false) {
    $path=sys_directory().'/backup.lock';
    if(is_link($path)||!($fh=@fopen($path,'c+b')))throw new RuntimeException('Không mở được khóa sao lưu.');
    if(!flock($fh,($shared?LOCK_SH:LOCK_EX)|LOCK_NB)){fclose($fh);throw new RuntimeException('Đang có tác vụ sao lưu hoặc tải xuống. Hãy thử lại sau.',409);}
    return $fh;
}
function sys_backup_unlock($fh): void {flock($fh,LOCK_UN);fclose($fh);}
function sys_backup_rows(array $policy): array {
    $locked=array_fill_keys($policy['protected'],true);
    return array_map(fn($r)=>$r+['protected'=>isset($locked[$r['id']])],sys_backups());
}
function sys_backup_storage(): array {
    $dir=sys_directory();$policy=sys_backup_policy();$rows=sys_backup_rows($policy);
    $free=@disk_free_space($dir);$total=@disk_total_space($dir);
    return ['available'=>true,'free'=>$free===false?null:$free,'total'=>$total===false?null:$total,
      'backup_bytes'=>array_sum(array_column($rows,'size')),
      'low_space'=>$free!==false&&($free<1073741824||($total!==false&&$total>0&&$free/$total<0.10)),
      'backups'=>$rows,'policy'=>['keep'=>$policy['keep'],'days'=>$policy['days'],'include_manual'=>$policy['include_manual']]];
}
// Caller must hold backup.lock exclusively. Never remove the newest eligible file or a protected file.
function sys_retention_candidates(array $rows,array $policy,int $now): array {
    $eligible=array_values(array_filter($rows,fn($r)=>!$r['protected']&&($r['type']==='auto'||$policy['include_manual'])));
    $out=[];
    foreach($eligible as $i=>$r)if($i>0&&($i>=$policy['keep']||($policy['days']>0&&$r['created']<$now-$policy['days']*86400)))$out[]=$r['id'];
    return $out;
}
function sys_prune_backups(string $newest): array {
    $policy=sys_backup_policy();$rows=sys_backup_rows($policy);
    // Same-second ZIP names have random suffixes. Put the just-completed backup first.
    foreach($rows as $i=>$r)if($r['id']===$newest){unset($rows[$i]);array_unshift($rows,$r);break;}
    $deleted=[];$failed=[];
    foreach(sys_retention_candidates($rows,$policy,time()) as $id){
        try{if(!@unlink(sys_backup_path($id)))throw new RuntimeException('Không xóa được ZIP.');$deleted[]=$id;error_log('Backup auto retention deleted '.$id);}
        catch(Throwable $e){$failed[]=$id;error_log('Backup auto retention failed '.$id);}
    }
    return ['deleted'=>$deleted,'failed'=>$failed];
}
function sys_backup_audit_begin(int $uid,string $action,string $id=''): int {
    // Record the operation before deleting any bytes; if audit is unavailable do not delete.
    sql('INSERT INTO store_audit(user_id,actor_role,action_name,target_id,http_status) VALUES(?,?,?,?,?)',[$uid,'admin',$action.($id!==''?':'.$id:''),null,500]);
    return (int)db()->lastInsertId();
}
function sys_backup_audit_end(int $row,int $status): void {
    sql('UPDATE store_audit SET http_status=? WHERE id=?',[$status,$row]);
}
function sys_backup_mutate(array $data,int $uid): array {
    $op=$data['op']??'';
    if(!in_array($op,['backup-policy','backup-protect','backup-delete'],true))fail('Thao tác không hợp lệ.');
    try{$lock=sys_backup_lock();}catch(RuntimeException $e){fail($e->getMessage(),$e->getCode()===409?409:503);}
    try{
        $policy=sys_backup_policy();
        if($op==='backup-policy'){
            $policy['keep']=int_field($data['keep']??null,1,999,'Số bản giữ lại');
            $policy['days']=int_field($data['days']??null,0,3650,'Số ngày giữ lại');
            if(!is_bool($data['include_manual']??null))fail('Phạm vi tự động dọn không hợp lệ.');
            if($data['include_manual']&&($data['confirm']??null)!==true)fail('Cần xác nhận tự dọn cả bản thủ công.');
            $policy['include_manual']=$data['include_manual'];
            $log=sys_backup_audit_begin($uid,'backup-policy');
            home_save(SYS_BACKUP_KEY,$policy);sys_backup_audit_end($log,200);
            return ['ok'=>true];
        }
        if($op==='backup-protect'){
            $id=$data['id']??null;$protect=$data['protected']??null;
            if(!is_string($id)||!sys_filename($id)||!is_bool($protect))fail('Bản sao lưu không hợp lệ.');
            try{sys_backup_path($id);}catch(RuntimeException $e){fail('Không tìm thấy bản sao lưu.',404);}
            $locked=array_fill_keys($policy['protected'],true);
            if($protect)$locked[$id]=true;else unset($locked[$id]);
            $policy['protected']=array_keys($locked);
            $log=sys_backup_audit_begin($uid,$protect?'backup-lock':'backup-unlock',$id);
            home_save(SYS_BACKUP_KEY,$policy);sys_backup_audit_end($log,200);
            return ['ok'=>true];
        }
        $ids=$data['ids']??null;
        if(($data['confirm']??null)!==true||!is_array($ids)||!array_is_list($ids)||count($ids)<1||count($ids)>100)fail('Chọn 1–100 bản sao lưu và xác nhận xóa.');
        $paths=[];
        foreach($ids as $id){
            if(!is_string($id)||!sys_filename($id)||isset($paths[$id]))fail('Danh sách bản sao lưu không hợp lệ.');
            if(in_array($id,$policy['protected'],true))fail('Bản sao lưu đang khóa. Hãy mở khóa trước khi xóa.',409);
            try{$paths[$id]=sys_backup_path($id);}catch(RuntimeException $e){fail('Không tìm thấy bản sao lưu. Làm mới danh sách.',404);}
        }
        // Validate the complete selection first; handle partial filesystem errors explicitly.
        $deleted=[];$failed=[];
        foreach($paths as $id=>$path){
            $log=sys_backup_audit_begin($uid,'backup-delete',$id);
            if(@unlink($path)){$deleted[]=$id;sys_backup_audit_end($log,200);}
            else{$failed[]=$id;sys_backup_audit_end($log,503);}
        }
        return ['deleted'=>$deleted,'failed'=>$failed];
    }finally{sys_backup_unlock($lock);}
}
