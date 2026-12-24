<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
define('STORE_API',true);define('STORE_ROOT',dirname(__DIR__));
date_default_timezone_set('Asia/Ho_Chi_Minh');
require STORE_ROOT.'/dung-chung/php/an-ninh.php';
require STORE_ROOT.'/dung-chung/php/ket-noi.php';
require_once STORE_ROOT.'/dung-chung/php/phan-hoi.php';
require STORE_ROOT.'/admin/nghiep-vu/sao-luu.php';

function restore_path_ok(string $path): bool {
    if($path==='database.sql')return true;
    if(!str_starts_with($path,'website/')||preg_match('~[\\\\:\x00-\x1f]|(^|/)(?:\.|\.\.)(?:/|$)~',$path))return false;
    foreach(explode('/',$path) as $part)if($part===''||str_ends_with($part,' ')||str_ends_with($part,'.'))return false;
    return true;
}
function restore_archive(string $file,?string $dest): void {
    if(!class_exists('PharData'))throw new RuntimeException('Cần extension Phar.');
    $real=realpath($file);
    if(!$real||!is_file($real)||strtolower(pathinfo($real,PATHINFO_EXTENSION))!=='zip')throw new RuntimeException('ZIP không hợp lệ.');
    $zip=new PharData($real);
    if(!$zip->offsetExists('manifest.json')||$zip['manifest.json']->getSize()>2*1024*1024)throw new RuntimeException('Thiếu manifest.');
    $manifest=json_decode($zip['manifest.json']->getContent(),true,512,JSON_THROW_ON_ERROR);
    if(($manifest['format']??'')!=='store-backup-v25'||!is_array($manifest['files']??null)||!isset($manifest['files']['database.sql']))throw new RuntimeException('Sai định dạng V25.');
    $total=0;
    foreach($manifest['files'] as $path=>$meta){
        if(!is_string($path)||!restore_path_ok($path)||!is_array($meta)||!is_int($meta['size']??null)||$meta['size']<0||!preg_match('/^[a-f0-9]{64}$/D',$meta['sha256']??''))throw new RuntimeException('Manifest có đường dẫn hoặc dữ liệu không hợp lệ.');
        $total+=$meta['size'];if($total>sys_cfg()['max_bytes'])throw new RuntimeException('ZIP vượt giới hạn.');
        if(!$zip->offsetExists($path)||$zip[$path]->getSize()!==$meta['size']||!hash_equals($meta['sha256'],hash_file('sha256','phar://'.$real.'/'.$path)))throw new RuntimeException('Bản sao lưu bị hỏng hoặc thiếu tệp.');
    }
    if($dest===null){echo "PASS: ".count($manifest['files'])." files, SHA-256 verified.\n";return;}
    if(file_exists($dest)||is_link($dest))throw new RuntimeException('Thư mục phục hồi phải chưa tồn tại.');
    $parent=realpath(dirname($dest));if(!$parent||sys_inside($parent,STORE_ROOT)||sys_inside($parent,sys_document_root()))throw new RuntimeException('Chọn vị trí phục hồi ngoài website đang chạy.');
    if(!mkdir($dest,0700))throw new RuntimeException('Không tạo được thư mục mới.');
    $dest=realpath($dest);
    // Only listed files get extracted; never extract arbitrary entry names or overwrite existing data.
    foreach($manifest['files'] as $path=>$meta){
        $out=$dest.DIRECTORY_SEPARATOR.str_replace('/',DIRECTORY_SEPARATOR,$path);
        if(!is_dir(dirname($out))&&!mkdir(dirname($out),0700,true))throw new RuntimeException('Không tạo được thư mục phục hồi.');
        $in=fopen('phar://'.$real.'/'.$path,'rb');$fh=fopen($out,'xb');
        if(!$in||!$fh)throw new RuntimeException('Không ghi được tệp phục hồi.');
        stream_copy_to_stream($in,$fh);fclose($in);fclose($fh);
        if(!hash_equals($meta['sha256'],hash_file('sha256',$out)))throw new RuntimeException('Tệp phục hồi bị lỗi.');
    }
    echo "PASS: extracted verified files into a new folder. Import database.sql into an EMPTY database separately.\n";
}
try{
    $cmd=$argv[1]??'';
    if($cmd==='auto'){
        if(!sys_cfg()['automatic_enabled']){echo "Automatic backup disabled.\n";exit;}
        $r=sys_create_backup('auto');if(!empty($r['retention']['warning'])||!empty($r['retention']['failed']))fwrite(STDERR,"Cảnh báo: chưa dọn hết bản sao lưu cũ.\n");echo $r['id']."\n";
    }elseif($cmd==='backup'){
        $r=sys_create_backup('manual');echo $r['id']."\n";
    }elseif($cmd==='verify'&&isset($argv[2]))restore_archive($argv[2],null);
    elseif($cmd==='restore'&&isset($argv[2],$argv[3]))restore_archive($argv[2],$argv[3]);
    else {fwrite(STDERR,"Usage: php deploy/sao-luu-he-thong.php backup|auto|verify <zip>|restore <zip> <new-folder>\n");exit(2);}
}catch(Throwable $e){fwrite(STDERR,"V25: ".$e->getMessage()."\n");exit(1);}
