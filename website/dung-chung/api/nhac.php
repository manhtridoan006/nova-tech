<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/nhac.php';
if($action==='music')respond(['music'=>music_public()]);
require_user(true);
if($method==='POST'){
    if(isset($_FILES['audio'])){
        $file=music_upload($_FILES['audio']);
        try{music_save_title($file,music_title_from_filename((string)($_FILES['audio']['name']??'')));}
        catch(Throwable $e){if(music_file($file))@unlink(STORE_ROOT.'/assets/music/'.$file);throw $e;}
        respond(['file'=>$file]+music_admin_payload());
    }
    $op=$data['op']??'save';
    if($op==='rename'||$op==='delete'){
        $file=$data['file']??null;
        if(!music_file($file))fail('Tệp nhạc không tồn tại hoặc không hợp lệ.',404);
        if($op==='rename')music_save_title($file,text_field($data,'title','Tên bài nhạc',100));
        else{
            if(($data['confirm']??null)!==true)fail('Cần xác nhận xóa tệp.');
            music_delete_unused($file);
        }
    }elseif($op==='save')music_save_settings($data);
    else fail('Thao tác không hợp lệ.');
}
respond(music_admin_payload());
