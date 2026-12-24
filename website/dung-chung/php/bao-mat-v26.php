<?php
declare(strict_types=1);
defined('STORE_API') || exit;
function security26_schema(): void {
    static $done=false;if($done)return;
    if((int)sql("SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('store_admin_mfa','store_login_sessions')")->fetchColumn()<2)
        foreach(explode(';',file_get_contents(STORE_ROOT.'/database/nang_cap_v26.sql')) as $q)if(trim($q)!=='')db()->exec($q);
    $done=true;
}
function security26_key(): ?string {
    $key=getenv('STORE_2FA_KEY');
    return is_string($key)&&preg_match('/^[a-f0-9]{64}$/iD',$key)&&function_exists('openssl_encrypt')?hex2bin($key):null;
}
function security26_encrypt(string $secret): string {
    $key=security26_key();if($key===null)fail('Cần cấu hình STORE_2FA_KEY và OpenSSL trước.',503);
    $iv=random_bytes(12);$tag='';$enc=openssl_encrypt($secret,'aes-256-gcm',$key,OPENSSL_RAW_DATA,$iv,$tag,'store-admin-mfa-v26',16);
    if($enc===false)throw new RuntimeException('Không mã hóa được khóa.');
    return base64_encode($iv.$tag.$enc);
}
function security26_decrypt(string $box): string {
    $key=security26_key();if($key===null)fail('Dịch vụ 2FA chưa sẵn sàng; dùng mã khôi phục nếu có.',503);
    $raw=base64_decode($box,true);
    if($raw===false||strlen($raw)!==48)throw new RuntimeException('Khóa 2FA không hợp lệ.');
    $s=openssl_decrypt(substr($raw,28),'aes-256-gcm',$key,OPENSSL_RAW_DATA,substr($raw,0,12),substr($raw,12,16),'store-admin-mfa-v26');
    if($s===false)fail('Không đọc được khóa 2FA. Kiểm tra cấu hình hoặc dùng mã khôi phục.',503);
    return $s;
}
function security26_base32(string $raw): string {
    $abc='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';$buf=0;$bits=0;$out='';
    foreach(str_split($raw) as $c){$buf=($buf<<8)|ord($c);$bits+=8;while($bits>=5){$bits-=5;$out.=$abc[($buf>>$bits)&31];}$buf&=(1<<$bits)-1;}
    if($bits)$out.=$abc[($buf<<(5-$bits))&31];return $out;
}
function security26_totp(string $raw,int $step,int $digits=6): string {
    $h=hash_hmac('sha1',pack('N2',intdiv($step,4294967296),$step%4294967296),$raw,true);
    $offset=ord($h[19])&15;$n=unpack('N',substr($h,$offset,4))[1]&0x7fffffff;
    return str_pad((string)($n%(10**$digits)),$digits,'0',STR_PAD_LEFT);
}
function security26_match(string $raw,$code,int $last=-1,?int $now=null): ?int {
    if(!is_string($code)||!preg_match('/^\d{6}$/D',$code))return null;
    $step=intdiv($now??time(),30);
    foreach([$step,$step-1,$step+1] as $n)if($n>$last&&$n>=0&&hash_equals(security26_totp($raw,$n),$code))return $n;
    return null;
}
function security26_mfa(int $uid): ?array {
    security26_schema();return sql('SELECT * FROM store_admin_mfa WHERE user_id=?',[$uid])->fetch()?:null;
}
function security26_verify(int $uid,$code): void {
    security26_schema();
    db()->beginTransaction();
    try{
      $row=sql('SELECT * FROM store_admin_mfa WHERE user_id=? FOR UPDATE',[$uid])->fetch();
      if(!$row){db()->commit();return;}
      if(!is_string($code)||$code==='')fail('Tài khoản Admin cần mã 2FA hoặc mã khôi phục.',401);
      $code=trim($code);$hashes=json_decode($row['recovery_hashes'],true,512,JSON_THROW_ON_ERROR);
      if(preg_match('/^[a-f0-9]{32}$/iD',$code)&&in_array(hash('sha256',strtolower($code)),$hashes,true)){
          $hashes=array_values(array_diff($hashes,[hash('sha256',strtolower($code))]));
          sql('UPDATE store_admin_mfa SET recovery_hashes=? WHERE user_id=?',[json_encode($hashes),$uid]);
      }else{
          $step=security26_match(security26_decrypt($row['secret_box']),$code,(int)$row['last_step']);
          if($step===null)fail('Mã 2FA sai, hết hạn hoặc đã sử dụng.',401);
          sql('UPDATE store_admin_mfa SET last_step=? WHERE user_id=?',[$step,$uid]);
      }
      db()->commit();
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
}
function security26_require_password(int $uid,$password): void {
    require_once STORE_ROOT.'/dung-chung/php/mat-khau.php';
    auth_rate('admin-security',(string)$uid,8,40);
    $hash=sql('SELECT password_hash FROM users WHERE id=?',[$uid])->fetchColumn();
    if(!is_string($hash)||!store_password_verify($password,$hash))fail('Mật khẩu không đúng.',403);
}
function security26_session_new(int $uid): void {
    security26_schema();
    security26_session_remove();
    $token=bin2hex(random_bytes(32));$hash=hash('sha256',$token);
    $ua=mb_substr(preg_replace('/[\x00-\x1f\x7f]/',' ',mb_convert_encoding($_SERVER['HTTP_USER_AGENT']??'Thiết bị chưa xác định','UTF-8','UTF-8'))??'',0,180);
    $start=(int)($_SESSION['auth_started_at']??time());
    sql('DELETE FROM store_login_sessions WHERE expires_at<=NOW() LIMIT 200');
    sql('INSERT INTO store_login_sessions(token_hash,user_id,device,started_at,seen_at,expires_at) VALUES(?,?,?,FROM_UNIXTIME(?),NOW(),FROM_UNIXTIME(?))',[$hash,$uid,$ua,$start,$start+28800]);
    $_SESSION['security26_token']=$token;
    $_SESSION['security26_seen']=time();
}
function security26_session_hash(): string {return hash('sha256',(string)($_SESSION['security26_token']??''));}
function security26_session_remove(): void {
    if(isset($_SESSION['security26_token'])){security26_schema();sql('DELETE FROM store_login_sessions WHERE token_hash=?',[security26_session_hash()]);unset($_SESSION['security26_token']);}
}
function security26_session_ok(int $uid,bool $touch): bool {
    security26_schema();
    // Existing sessions from previous releases need a fresh login, not an automatic security bypass.
    if(!isset($_SESSION['security26_token']))return false;
    $row=sql('SELECT user_id FROM store_login_sessions WHERE token_hash=? AND user_id=? AND expires_at>NOW()',[security26_session_hash(),$uid])->fetchColumn();
    if($row===false)return false;
    if($touch&&time()-(int)($_SESSION['security26_seen']??0)>=60){
        sql('UPDATE store_login_sessions SET seen_at=NOW() WHERE token_hash=?',[security26_session_hash()]);$_SESSION['security26_seen']=time();
    }
    return true;
}
function security26_revoke_others(int $uid): void {sql('DELETE FROM store_login_sessions WHERE user_id=? AND token_hash<>?',[$uid,security26_session_hash()]);}
function security26_invalidate_others(int $uid): void {
    // Also invalidate legacy PHP sessions via existing access revision.
    sql('INSERT INTO store_access(user_id,revision) VALUES(?,1) ON DUPLICATE KEY UPDATE revision=revision+1',[$uid]);
    security26_revoke_others($uid);
}
function security26_sync_revision(int $uid): void {$_SESSION['access_revision']=(int)access_info($uid)['revision'];}
