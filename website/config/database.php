<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// Localhost vẫn chạy như V16. Production lấy thông tin từ biến môi trường PHP,
// không lưu mật khẩu thật vào source/Git. Tên DB có thể đổi.
$config = [
    'host' => '127.0.0.1',
    'port' => 3306,
    'database' => 'nova_tech',
    'username' => 'root',
    'password' => '',
];
foreach (['host'=>'STORE_DB_HOST','port'=>'STORE_DB_PORT','database'=>'STORE_DB_NAME','username'=>'STORE_DB_USER','password'=>'STORE_DB_PASSWORD'] as $key=>$var) {
    $value=getenv($var);
    if($value!==false)$config[$key]=$value;
}
if(!preg_match('/^[a-zA-Z0-9_-]+$/D',(string)$config['database']) ||
   !preg_match('/^[a-zA-Z0-9.:-]+$/D',(string)$config['host']) ||
   !filter_var($config['port'],FILTER_VALIDATE_INT,['options'=>['min_range'=>1,'max_range'=>65535]])) {
    throw new RuntimeException('Invalid database configuration.');
}
if(getenv('STORE_MODE')==='production' && (strtolower($config['username'])==='root'||$config['username']===''||$config['password']==='')) {
    throw new RuntimeException('Production requires a dedicated database account with password.');
}
return $config;
