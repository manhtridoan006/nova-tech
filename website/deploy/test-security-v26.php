<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
define('STORE_API',true);define('STORE_ROOT',dirname(__DIR__));
require STORE_ROOT.'/dung-chung/php/phan-hoi.php';
require STORE_ROOT.'/dung-chung/php/bao-mat-v26.php';
require STORE_ROOT.'/admin/nghiep-vu/thuong-mai-v26.php';
function check26($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
$secret='12345678901234567890';
foreach([59=>'94287082',1111111109=>'07081804',1111111111=>'14050471',1234567890=>'89005924',2000000000=>'69279037'] as $time=>$expected)
    check26(security26_totp($secret,intdiv($time,30),8)===$expected,'RFC 6238 vector');
check26(security26_base32('foo')==='MZXW6','base32');
$code=security26_totp($secret,12345);
check26(security26_match($secret,$code,-1,12345*30)===12345,'valid OTP');
check26(security26_match($secret,$code,12345,12345*30)===null,'replay');
check26(security26_match($secret,$code,-1,12348*30)===null,'expired OTP');
putenv('STORE_2FA_KEY='.bin2hex(random_bytes(32)));
if(security26_key()){
 $cipher=security26_encrypt($secret);check26(security26_decrypt($cipher)===$secret&&security26_encrypt($secret)!==$cipher,'authenticated encryption and random nonce');
 $bytes=base64_decode($cipher);$bytes[29]=chr(ord($bytes[29])^1);
 try{security26_decrypt(base64_encode($bytes));throw new RuntimeException('accepted modified cipher');}catch(ApiError $err){}
}
foreach(['=CMD','+SUM(1,2)','  @formula',"\t-1"] as $s)check26(commerce26_csv_cell($s)==="'".$s,'CSV formula guard');
check26(commerce26_csv_cell('Tên sản phẩm')==='Tên sản phẩm','UTF8 CSV');
echo "PASS: RFC TOTP vectors, expiry/replay, base32, encryption and CSV formula defense\n";
