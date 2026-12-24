<?php
declare(strict_types=1);
define('STORE_ROOT',__DIR__);
define('STORE_API',true);
require STORE_ROOT.'/dung-chung/php/an-ninh.php';
security_headers(true);
require STORE_ROOT.'/dung-chung/php/khoi-tao.php';
require STORE_ROOT.'/dung-chung/php/nang-cap.php';
require STORE_ROOT.'/dung-chung/php/v11.php';
require STORE_ROOT.'/dung-chung/php/bao-tri.php';
header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-store, private, max-age=0');
$pages=['index.html','dang-nhap.html','dang-ky.html','gio-hang.html','ho-tro.html','san-pham.html','trang-ca-nhan.html','quan-ly.html','quan-ly-san-pham.html','payment-return.html','nhac.html','bao-tri.html'];
$name=$_GET['_store_page']??'';
if(!is_string($name)||!in_array($name,$pages,true)){
    http_response_code(404);echo 'Không tìm thấy trang.';exit;
}
if(!in_array($_SERVER['REQUEST_METHOD'],['GET','HEAD'],true)){
    http_response_code(405);header('Allow: GET, HEAD');exit;
}
try {
    $settings=maintenance_read();
    if($settings['enabled']&&!maintenance_admin(current_user(false))){
        http_response_code(503);
        header('Retry-After: 60');
        header('X-Robots-Tag: noindex, nofollow');
        session_write_close();
        if($_SERVER['REQUEST_METHOD']==='GET')require STORE_ROOT.'/views/bao-tri.php';
        exit;
    }
    if($name==='bao-tri.html'){
        header('Location: index.html',true,302);exit;
    }
    session_write_close();
    if($_SERVER['REQUEST_METHOD']==='GET')readfile(STORE_ROOT.'/views/'.$name);
} catch(Throwable $e){
    error_log('[store-maintenance] page error '.get_class($e));
    http_response_code(503);header('Retry-After: 60');
    echo '<!doctype html><html lang="vi"><meta charset="utf-8"><title>Tạm thời không khả dụng</title><h1>Website tạm thời không khả dụng</h1><p>Vui lòng thử lại sau.</p></html>';
}
