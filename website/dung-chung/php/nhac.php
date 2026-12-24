<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__.'/trang-chu.php';
const MUSIC_KEY='music_v21';
function music_defaults(): array {
    return ['enabled'=>false,'volume'=>35,'tracks'=>[['file'=>'demo-minh-thong.mp3','title'=>'Giai điệu cửa hàng (demo)']]];
}
function music_file($name): bool {
    if(!is_string($name)||!preg_match('/^[a-zA-Z0-9_-]{1,80}\.(mp3|ogg)$/D',$name))return false;
    $path=STORE_ROOT.'/assets/music/'.$name;
    return is_file($path)&&!is_link($path);
}
function music_files(): array {
    $files=array_values(array_filter(scandir(STORE_ROOT.'/assets/music')?:[],'music_file'));
    sort($files);return $files;
}
function music_read(): array {
    $s=home_get(MUSIC_KEY,music_defaults());
    $s['tracks']=array_values(array_filter($s['tracks']??[],fn($t)=>is_array($t)&&music_file($t['file']??null)&&is_string($t['title']??null)));
    return ['enabled'=>(bool)($s['enabled']??false),'volume'=>(int)($s['volume']??35),'tracks'=>$s['tracks']];
}
function music_validate(array $data): array {
    $tracks=$data['tracks']??null;
    if(!is_array($tracks)||!array_is_list($tracks)||count($tracks)>30)fail('Danh sách tối đa 30 bài.');
    $out=[];$seen=[];
    foreach($tracks as $t){
        if(!is_array($t)||!music_file($t['file']??null))fail('Tệp nhạc không tồn tại hoặc không hợp lệ.');
        if(isset($seen[$t['file']]))fail('Không thể thêm trùng bài nhạc.');
        $seen[$t['file']]=true;
        $out[]=['file'=>$t['file'],'title'=>text_field($t,'title','Tên bài nhạc',100)];
    }
    $enabled=home_flag($data['enabled']??false);
    if($enabled&&!$out)fail('Thêm ít nhất một bài trước khi bật.');
    return ['enabled'=>$enabled,'volume'=>int_field($data['volume']??null,0,100,'Âm lượng'),'tracks'=>$out];
}
function music_public(): array {
    $s=music_read();
    return ['enabled'=>$s['enabled']&&!empty($s['tracks']),'volume'=>$s['volume'],'tracks'=>$s['enabled']?$s['tracks']:[]];
}
function music_upload(array $file): string {
    if(($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK||!is_string($file['tmp_name']??null)||!is_uploaded_file($file['tmp_name']))fail('Không tải được nhạc. Kiểm tra giới hạn upload PHP.');
    $tmp=$file['tmp_name'];$size=filesize($tmp);
    if(!$size||$size>12*1024*1024)fail('Nhạc tối đa 12 MB.',413);
    $mime=(new finfo(FILEINFO_MIME_TYPE))->file($tmp);
    $head=file_get_contents($tmp,false,null,0,32);
    if(!is_string($head)||strlen($head)<4)fail('Tệp âm thanh không hợp lệ.');
    $ext=match($mime){'audio/mpeg'=>'mp3','audio/ogg','application/ogg'=>'ogg',default=>null};
    if(!$ext||($ext==='mp3'&&!(str_starts_with($head,'ID3')||(ord($head[0])===255&&(ord($head[1])&224)===224)))||($ext==='ogg'&&!str_starts_with($head,'OggS')))fail('Chỉ chấp nhận âm thanh MP3, OGG hợp lệ.');
    $name=bin2hex(random_bytes(16)).'.'.$ext;
    if(!move_uploaded_file($tmp,STORE_ROOT.'/assets/music/'.$name))fail('Không ghi được thư mục nhạc.',503);
    return $name;
}

// File identifier remains ASCII/random; display title is persisted separately in music_v21.
function music_title_from_filename(string $name): string {
    $name=basename(str_replace('\\','/',$name));
    $name=preg_replace('/\.(mp3|ogg)$/i','',$name)??'';
    $name=preg_replace('/[\x00-\x1f\x7f]/u',' ',$name)??'';
    $name=trim($name);
    return $name!==''?mb_substr($name,0,100,'UTF-8'):'Bài nhạc';
}
function music_library_map(array $s): array {
    $map=is_array($s['library']??null)?$s['library']:[];
    // Preserve the manually named tracks already present on previous versions.
    foreach($s['tracks']??[] as $t)if(is_array($t)&&is_string($t['file']??null)&&is_string($t['title']??null)&&!isset($map[$t['file']]))$map[$t['file']]=$t['title'];
    return array_filter($map,fn($v,$k)=>music_file($k)&&is_string($v)&&trim($v)!=='',ARRAY_FILTER_USE_BOTH);
}
function music_library(): array {
    $map=music_library_map(home_get(MUSIC_KEY,music_defaults()));$out=[];
    foreach(music_files() as $file){
        $title=$map[$file]??music_title_from_filename($file);
        $out[]=['file'=>$file,'title'=>$title,'size'=>filesize(STORE_ROOT.'/assets/music/'.$file)];
    }
    return $out;
}
function music_admin_payload(): array {
    return ['files'=>music_files(),'library'=>music_library(),'settings'=>music_read()];
}
function music_save_title(string $file,string $title): void {
    home_change(MUSIC_KEY,music_defaults(),function($s)use($file,$title){
        if(!music_file($file))fail('Không tìm thấy tệp nhạc.',404);
        $map=music_library_map($s);$map[$file]=$title;
        foreach($s['tracks']??[] as $i=>$t)if(($t['file']??null)===$file)$s['tracks'][$i]['title']=$title;
        $s['library']=$map;return $s;
    });
}
function music_save_settings(array $data): void {
    home_change(MUSIC_KEY,music_defaults(),function($s)use($data){
        $next=music_validate($data);$map=music_library_map($s);
        foreach($next['tracks'] as $t)$map[$t['file']]=$t['title'];
        $next['library']=$map;return $next;
    });
}
function music_delete_unused(string $file): void {
    home_change(MUSIC_KEY,music_defaults(),function($s)use($file){
        if(!music_file($file))fail('Không tìm thấy tệp nhạc.',404);
        foreach($s['tracks']??[] as $t)if(($t['file']??null)===$file)fail('Hãy bỏ bài khỏi playlist và lưu trước khi xóa tệp.',409);
        $map=music_library_map($s);
        if(!unlink(STORE_ROOT.'/assets/music/'.$file))fail('Không xóa được tệp nhạc.',503);
        unset($map[$file]);$s['library']=$map;return $s;
    });
}
