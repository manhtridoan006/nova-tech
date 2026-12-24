<?php
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/mat-khau.php';
require_once STORE_ROOT.'/dung-chung/php/gui-email.php';
v11_schema();
$c=smtp_require_ready();
$email=strtolower(text_field($data,'email','Email',190));if(!filter_var($email,FILTER_VALIDATE_EMAIL))fail('Email không hợp lệ.');
auth_rate($action,$email,$action==='reset-request'?4:8,$action==='reset-request'?20:50,600);
$u=sql('SELECT id FROM users WHERE email=?',[$email])->fetchColumn();
if($action==='reset-request'){
 if($u && !access_info((int)$u)['locked']){
  db()->beginTransaction();
  try{
   sql('SELECT id FROM users WHERE id=? FOR UPDATE',[$u]);
   $r=sql('SELECT sent_at FROM store_password_resets WHERE user_id=?',[$u])->fetchColumn();
   if(!$r || strtotime($r)<=time()-60){
    $otp=(string)random_int(100000,999999);$hash=hash_hmac('sha256',$u.':'.$otp,$c['otp_secret']);
    sql('INSERT INTO store_password_resets(user_id,otp_hash,expires_at,sent_at,attempts) VALUES(?,?,DATE_ADD(NOW(),INTERVAL 10 MINUTE),NOW(),0) ON DUPLICATE KEY UPDATE otp_hash=VALUES(otp_hash),expires_at=VALUES(expires_at),sent_at=NOW(),attempts=0',[$u,$hash]);
    db()->commit();
    try {
        smtp_send($email,'Mã OTP đặt lại mật khẩu','Mã OTP: '.$otp.'. Hết hạn sau 10 phút. Không chia sẻ mã này.');
    } catch(Throwable $mailError) {
        // Xóa mã chưa gửi thành công, không tiết lộ email có đăng ký hay không.
        sql('UPDATE store_password_resets SET expires_at=NOW(),attempts=5 WHERE user_id=? AND otp_hash=?',[$u,$hash]);
        error_log('OTP SMTP delivery failed; check mail settings.');
    }
   }else db()->commit();
  }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
 }
 respond(['ok'=>true,'message'=>'Nếu tài khoản hợp lệ, email OTP sẽ được gửi.']);
}
$otp=text_field($data,'otp','OTP',6);$pw=$data['password']??null;
if(!preg_match('/^\d{6}$/D',$otp)||!valid_new_password($pw)||$pw!==($data['password_confirm']??null))fail('OTP hoặc mật khẩu không hợp lệ (8–35 ký tự).');
if(!$u||access_info((int)$u)['locked'])fail('OTP không hợp lệ hoặc hết hạn.',400);
db()->beginTransaction();
try{
 sql('SELECT id FROM users WHERE id=? FOR UPDATE',[$u]);
 $r=sql('SELECT * FROM store_password_resets WHERE user_id=? FOR UPDATE',[$u])->fetch();
 if(!$r||$r['attempts']>=5||strtotime($r['expires_at'])<=time()){db()->rollBack();fail('OTP không hợp lệ hoặc hết hạn.');}
 if(!hash_equals($r['otp_hash'],hash_hmac('sha256',$u.':'.$otp,$c['otp_secret']))){sql('UPDATE store_password_resets SET attempts=attempts+1 WHERE user_id=?',[$u]);db()->commit();fail('OTP không hợp lệ hoặc hết hạn.');}
 sql('UPDATE users SET password_hash=? WHERE id=?',[store_password_hash($pw),$u]);sql('DELETE FROM store_password_resets WHERE user_id=?',[$u]);db()->commit();respond(['ok'=>true]);
}catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
