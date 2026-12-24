<?php
defined("STORE_API") || exit;
// Sandbox mặc định. Không đưa bí mật thật lên GitHub. Dùng biến môi trường Apache/PHP.
return [
 'public_url'=>rtrim(getenv('STORE_PUBLIC_URL')?:'http://localhost','/'),
 'momo'=>['partner'=>getenv('MOMO_PARTNER')?:'','access'=>getenv('MOMO_ACCESS')?:'','secret'=>getenv('MOMO_SECRET')?:''],
 'vnpay'=>['merchant'=>getenv('VNP_TMN_CODE')?:'','secret'=>getenv('VNP_SECRET')?:''],
 'bank'=>['account'=>getenv('STORE_BANK_ACCOUNT')?:'','name'=>getenv('STORE_BANK_NAME')?:'','bank'=>getenv('STORE_BANK')?:'','qr'=>getenv('STORE_BANK_QR')?:''],
 'mail'=>['from'=>getenv('STORE_MAIL_FROM')?:'','otp_secret'=>getenv('STORE_OTP_SECRET')?:''],
];
