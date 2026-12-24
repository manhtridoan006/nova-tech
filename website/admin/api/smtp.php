<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_user(true);
require_once STORE_ROOT.'/dung-chung/php/gui-email.php';
if($method==='GET')respond(['smtp'=>smtp_status()]);
$c=smtp_require_ready();
if(time()-(int)($_SESSION['smtp_test_at']??0)<60)fail('Đợi 60 giây trước khi gửi kiểm tra lại.',429);
$_SESSION['smtp_test_at']=time();
try{smtp_send($c['from'],'Kiểm tra SMTP Minh Thong Store','Đã gửi thư kiểm tra bằng PHPMailer SMTP.');}
catch(Throwable $error){error_log('Admin SMTP test failed.');fail('Gửi thư không thành công. Kiểm tra mật khẩu ứng dụng, SMTP, chứng chỉ TLS và mạng.',502);}
respond(['ok'=>true,'message'=>'Máy chủ SMTP đã chấp nhận thư kiểm tra. Hãy xem hộp thư đến hoặc Spam.']);
