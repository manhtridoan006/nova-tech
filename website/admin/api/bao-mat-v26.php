<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/bao-mat-v26.php';
if(($user['role']??'')!=='admin')fail('Chỉ Admin được phép.',403);
security26_schema();$uid=(int)$user['id'];
if($method==='GET'){
    $mfa=security26_mfa($uid);
    $sessions=sql('SELECT token_hash,device,started_at,seen_at,expires_at FROM store_login_sessions WHERE user_id=? AND expires_at>NOW() ORDER BY seen_at DESC LIMIT 100',[$uid])->fetchAll();
    foreach($sessions as &$s){$s['current']=hash_equals(security26_session_hash(),$s['token_hash']);$s['id']=$s['token_hash'];unset($s['token_hash']);}unset($s);
    respond(['enabled'=>$mfa!==null,'ready'=>security26_key()!==null,'recovery_count'=>$mfa?count(json_decode($mfa['recovery_hashes'],true)):0,'sessions'=>$sessions]);
}
$op=$data['op']??'';
if(!in_array($op,['prepare','enable','disable','revoke','revoke-others'],true))fail('Thao tác không hợp lệ.');
security26_require_password($uid,$data['password']??null);
if($op==='prepare'){
    if(security26_mfa($uid))fail('2FA đã bật.',409);
    if(security26_key()===null)fail('Cấu hình STORE_2FA_KEY để bật 2FA.',503);
    $raw=random_bytes(20);$_SESSION['mfa_pending']=['uid'=>$uid,'secret'=>base64_encode($raw),'expires'=>time()+300];
    respond(['secret'=>security26_base32($raw),'expires_in'=>300]);
}
if($op==='enable'){
    $p=$_SESSION['mfa_pending']??null;
    if(!is_array($p)||$p['uid']!==$uid||$p['expires']<time())fail('Phiên thiết lập hết hạn. Tạo khóa mới.',409);
    $raw=base64_decode($p['secret'],true);$step=security26_match($raw,$data['code']??null);
    if($step===null)fail('Mã xác nhận không đúng.',401);
    $codes=[];for($i=0;$i<8;$i++)$codes[]=bin2hex(random_bytes(16));
    $box=security26_encrypt($raw);
    db()->beginTransaction();try{
        if(sql('SELECT user_id FROM store_admin_mfa WHERE user_id=? FOR UPDATE',[$uid])->fetchColumn())fail('2FA đã bật.',409);
        sql('INSERT INTO store_admin_mfa(user_id,secret_box,recovery_hashes,last_step) VALUES(?,?,?,?)',[$uid,$box,json_encode(array_map(fn($c)=>hash('sha256',$c),$codes)),$step]);
        security26_invalidate_others($uid);db()->commit();
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
    security26_sync_revision($uid);unset($_SESSION['mfa_pending']);auth_rate_success('admin-security',(string)$uid);
    respond(['enabled'=>true,'recovery_codes'=>$codes]);
}
if($op==='disable'){
    if(!security26_mfa($uid))fail('2FA chưa bật.',409);
    security26_verify($uid,$data['code']??null);
    db()->beginTransaction();try{sql('DELETE FROM store_admin_mfa WHERE user_id=?',[$uid]);security26_invalidate_others($uid);db()->commit();}catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
    security26_sync_revision($uid);respond(['ok'=>true]);
}
if(security26_mfa($uid))security26_verify($uid,$data['code']??null);
if($op==='revoke'){
    $id=$data['id']??null;if(!is_string($id)||!preg_match('/^[a-f0-9]{64}$/D',$id)||hash_equals(security26_session_hash(),$id))fail('Phiên không hợp lệ.');
    sql('DELETE FROM store_login_sessions WHERE token_hash=? AND user_id=?',[$id,$uid]);
}else security26_revoke_others($uid);
auth_rate_success('admin-security',(string)$uid);respond(['ok'=>true]);
