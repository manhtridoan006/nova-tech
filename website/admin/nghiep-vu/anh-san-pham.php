<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function product_image_name(string $input): string {
    if(str_starts_with($input,'assets/')) $input=substr($input,7);
    if($input==='' || mb_strlen($input,'UTF-8')>200 || str_contains($input,'..') ||
        !preg_match('/^[\p{L}\p{N}][\p{L}\p{N}\p{M} ._-]*$/uD',$input)) fail('Chỉ nhập tên ảnh trong thư mục assets, không nhập đường dẫn khác.');
    return $input;
}
function resolve_product_image(string $input): string {
    if(trim($input)==='') return '';
    $name=product_image_name(trim($input));
    $extensions=['jpg','jpeg','jfif','png','webp','gif'];
    $ext=strtolower(pathinfo($name,PATHINFO_EXTENSION));
    // Nếu có phần mở rộng, chỉ nhận định dạng ảnh cho phép.
    if($ext!=='' && !in_array($ext,$extensions,true))fail('Hỗ trợ JPG, JPEG, JFIF, PNG, WebP, GIF.');
    $dir=STORE_ROOT.'/assets';
    $matches=[];
    foreach(scandir($dir)?:[] as $entry){
        if(!in_array(strtolower(pathinfo($entry,PATHINFO_EXTENSION)),$extensions,true))continue;
        $full=$dir.'/'.$entry;
        if(!is_file($full)||is_link($full))continue;
        $compare=$ext!==''?$entry:pathinfo($entry,PATHINFO_FILENAME);
        if(mb_strtolower($compare,'UTF-8')===mb_strtolower($name,'UTF-8')){
            if($ext!==''&&$entry===$name){$matches=[$entry];break;}
            $matches[]=$entry;
        }
    }
    if(!$matches)fail('Không tìm thấy ảnh trong thư mục assets. Hãy kiểm tra tên hoặc tải ảnh lên.');
    if(count($matches)>1)fail('Có nhiều ảnh cùng tên. Hãy nhập cả phần mở rộng.');
    product_image_name($matches[0]);
    $info=@getimagesize($dir.'/'.$matches[0]);
    if(!$info||!in_array($info['mime'],['image/jpeg','image/png','image/webp','image/gif'],true))fail('Tệp ảnh không hợp lệ.');
    return 'assets/'.$matches[0];
}
function upload_product_image(array $file): string {
    if(($file['error']??null)!==UPLOAD_ERR_OK||!is_string($file['tmp_name']??null)||!is_uploaded_file($file['tmp_name']))fail('Không nhận được ảnh tải lên.');
    $tmp=$file['tmp_name'];$size=filesize($tmp);
    if(!$size||$size>8*1024*1024)fail('Ảnh tối đa 8 MB.',413);
    $info=@getimagesize($tmp);
    $types=['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp','image/gif'=>'gif'];
    $mime=(new finfo(FILEINFO_MIME_TYPE))->file($tmp);
    if(!$info||!isset($types[$mime])||$info['mime']!==$mime||$info[0]>6000||$info[1]>6000||$info[0]*$info[1]>24000000)fail('Ảnh phải là JPG, PNG, GIF hoặc WebP tối đa 6000 px mỗi chiều.');
    $original=is_string($file['name']??null)?$file['name']:'san-pham';
    $stem=preg_replace('/[^\p{L}\p{N}\p{M} _-]/u','-',pathinfo($original,PATHINFO_FILENAME))?:'san-pham';
    $stem=mb_substr(trim($stem,' _-'),0,80,'UTF-8')?:'san-pham';
    $dir=STORE_ROOT.'/assets';
    // Tên ngẫu nhiên ở cuối tránh ghi đè tệp cũ, kể cả khi 2 Admin tải lên cùng lúc.
    $name=$stem.'-'.bin2hex(random_bytes(6)).'.'.$types[$mime];
    if(!move_uploaded_file($tmp,$dir.'/'.$name))fail('Không ghi được thư mục assets.',503);
    return 'assets/'.$name;
}
