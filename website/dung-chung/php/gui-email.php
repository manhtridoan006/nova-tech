<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function smtp_config(): array {
    static $result;
    if ($result !== null) return $result;
    $base=[
      'host'=>getenv('STORE_SMTP_HOST')?:'smtp.gmail.com',
      'port'=>getenv('STORE_SMTP_PORT')?:587,
      'encryption'=>getenv('STORE_SMTP_ENCRYPTION')?:'tls',
      'username'=>getenv('STORE_SMTP_USER')?:'',
      'password'=>getenv('STORE_SMTP_PASSWORD')?:'',
      'from'=>getenv('STORE_MAIL_FROM')?:'',
      'from_name'=>getenv('STORE_MAIL_NAME')?:'Minh Thong Store',
      'otp_secret'=>getenv('STORE_OTP_SECRET')?:'',
    ];
    $doc=realpath($_SERVER['DOCUMENT_ROOT']??STORE_ROOT)?:realpath(STORE_ROOT);
    $path=getenv('STORE_SMTP_CONFIG')?:dirname($doc).'/store-private/smtp.php';
    $real=realpath($path);
    if($real && is_file($real)){
        $normalize=fn($p)=>rtrim(strtolower(str_replace('\\','/',$p)),'/').'/';
        if(str_starts_with($normalize($real),$normalize($doc))||str_starts_with($normalize($real),$normalize(realpath(STORE_ROOT)))) {
            throw new RuntimeException('SMTP config must be outside document root.');
        }
        $local=require $real;
        if(is_array($local))$base=array_replace($base,array_intersect_key($local,$base));
    }
    return $result=$base;
}
function smtp_dependency(): bool {
    $file=STORE_ROOT.'/vendor/autoload.php';
    if(is_file($file))require_once $file;
    return class_exists(\PHPMailer\PHPMailer\PHPMailer::class);
}
function smtp_status(): array {
    $c=smtp_config();
    $configured=is_string($c['host'])&&preg_match('/^[a-zA-Z0-9.-]{1,253}$/D',$c['host'])
        && in_array((int)$c['port'],[465,587],true)
        && (($c['encryption']==='tls'&&(int)$c['port']===587)||($c['encryption']==='ssl'&&(int)$c['port']===465))
        && filter_var($c['username'],FILTER_VALIDATE_EMAIL)&&filter_var($c['from'],FILTER_VALIDATE_EMAIL)
        && is_string($c['password'])&&$c['password']!==''&&is_string($c['otp_secret'])&&strlen($c['otp_secret'])>=32;
    return ['installed'=>smtp_dependency(),'configured'=>(bool)$configured,'openssl'=>extension_loaded('openssl'),
        'sender'=>filter_var($c['from'],FILTER_VALIDATE_EMAIL)?$c['from']:'','host'=>is_string($c['host'])?$c['host']:'','port'=>(int)$c['port']];
}
function smtp_require_ready(): array {
    $status=smtp_status();
    if(!$status['installed'])fail('Máy chủ chưa cài PHPMailer. Vui lòng liên hệ quản trị viên.',503);
    if(!$status['configured']||!$status['openssl'])fail('Dịch vụ email SMTP chưa được cấu hình.',503);
    return smtp_config();
}
function smtp_send(string $to,string $subject,string $body): void {
    $c=smtp_require_ready();
    $mail=new \PHPMailer\PHPMailer\PHPMailer(true);
    $mail->isSMTP();
    $mail->Host=$c['host'];$mail->Port=(int)$c['port'];
    $mail->SMTPAuth=true;$mail->Username=$c['username'];$mail->Password=$c['password'];
    $mail->SMTPSecure=$c['encryption']==='ssl'?\PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS:\PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
    $mail->SMTPDebug=0;$mail->Timeout=12;$mail->CharSet='UTF-8';
    $mail->setFrom($c['from'],(string)$c['from_name']);
    $mail->addAddress($to);
    $mail->Subject=$subject;$mail->Body=$body;$mail->isHTML(false);
    $mail->send();
}
