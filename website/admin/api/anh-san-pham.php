<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/admin/nghiep-vu/anh-san-pham.php';
if($method==='GET'){
    $path=resolve_product_image(text_field($data,'name','Tên ảnh',255));
    respond(['image'=>$path,'name'=>substr($path,7)]);
}
$path=upload_product_image($_FILES['image']??[]);
respond(['image'=>$path,'name'=>substr($path,7)],201);
