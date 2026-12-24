<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__.'/zip-luu.php';
require_once __DIR__.'/quan-ly-sao-luu.php';

function sys_cfg(): array { return require STORE_ROOT.'/config/he-thong.php'; }
function sys_normal(string $p): string {
    $p=rtrim(str_replace('\\','/',$p),'/');
    return DIRECTORY_SEPARATOR==='\\'?strtolower($p):$p;
}
function sys_inside(string $p,string $root): bool {
    $p=sys_normal($p);$root=sys_normal($root);
    return $p===$root||str_starts_with($p,$root.'/');
}
function sys_document_root(): string {
    $cfg=sys_cfg();$root=realpath(STORE_ROOT);
    $doc=$cfg['document_root']?:($_SERVER['DOCUMENT_ROOT']??'');
    if(!$doc){
        $doc=$root;
        for($p=$root;dirname($p)!==$p;$p=dirname($p)){
            if(in_array(strtolower(basename($p)),['htdocs','www','public_html'],true)){$doc=$p;break;}
        }
    }
    $doc=realpath($doc);
    if(!$root||!$doc)throw new RuntimeException('Không xác định được DocumentRoot.');
    return $doc;
}
function sys_directory(): string {
    $cfg=sys_cfg();$root=realpath(STORE_ROOT);$doc=sys_document_root();
    $actual=!empty($_SERVER['DOCUMENT_ROOT'])?(realpath($_SERVER['DOCUMENT_ROOT'])?:$doc):$doc;
    $path=$cfg['backup_dir']?:dirname($doc).'/store-backups/'.substr(hash('sha256',sys_normal($root)),0,24);
    if(!preg_match('~^(?:/|[A-Za-z]:[/\\\\])~',$path)||sys_inside($path,$root)||sys_inside($path,$doc)||sys_inside($path,$actual))throw new RuntimeException('Chọn thư mục sao lưu tuyệt đối ngoài web root.');
    // Resolve closest existing parent before mkdir, including symlink ancestors.
    $parent=$path;while(!is_dir($parent)&&dirname($parent)!==$parent)$parent=dirname($parent);
    $realParent=realpath($parent);
    if(!$realParent||sys_inside($realParent,$root)||sys_inside($realParent,$doc)||sys_inside($realParent,$actual))throw new RuntimeException('Thư mục sao lưu không an toàn.');
    if(!is_dir($path)&&!@mkdir($path,0700,true)&&!is_dir($path))throw new RuntimeException('Không tạo được thư mục sao lưu.');
    $real=realpath($path);
    if(!$real||is_link($path)||sys_inside($real,$root)||sys_inside($real,$doc)||sys_inside($real,$actual)||!is_writable($real))throw new RuntimeException('Thư mục sao lưu không an toàn hoặc không ghi được.');
    if(DIRECTORY_SEPARATOR!=='\\')@chmod($real,0700);
    return $real;
}
function sys_filename(string $name): bool {return preg_match('/^backup-(manual|auto)-\d{8}-\d{6}-[a-f0-9]{16}\.zip$/D',$name)===1;}
function sys_backups(): array {
    $dir=sys_directory();$rows=[];
    foreach(scandir($dir)?:[] as $n){
        $p=$dir.'/'.$n;
        if(sys_filename($n)&&is_file($p)&&!is_link($p))$rows[]=['id'=>$n,'size'=>filesize($p),'created'=>filemtime($p),'type'=>str_starts_with($n,'backup-auto-')?'auto':'manual'];
    }
    usort($rows,fn($a,$b)=>$b['created']<=>$a['created']?:strcmp($b['id'],$a['id']));
    return $rows;
}
function sys_backup_path(string $id): string {
    if(!sys_filename($id))throw new RuntimeException('Tên bản sao lưu không hợp lệ.');
    $p=sys_directory().'/'.$id;
    if(is_link($p)||!is_file($p))throw new RuntimeException('Không tìm thấy bản sao lưu.');
    return $p;
}
function sys_ident(string $name): string {return '`'.str_replace('`','``',$name).'`';}
function sys_sql_value($v): string {
    if($v===null)return 'NULL';
    return strlen((string)$v)===0?"''":"0x".bin2hex((string)$v);
}
function sys_write($fh,string $s,int &$written,int $max): void {
    $written+=strlen($s);
    if($written>$max||fwrite($fh,$s)!==strlen($s))throw new RuntimeException('Vượt giới hạn sao lưu hoặc không ghi được dữ liệu.');
}
function sys_dump(string $path,int $max): int {
    $pdo=db();$fh=fopen($path,'xb');if(!$fh)throw new RuntimeException('Không tạo được SQL.');
    $written=0;
    $write=static function(string $s)use($fh,&$written,$max){sys_write($fh,$s,$written,$max);};
    $started=false;
    try{
        $pdo->exec('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
        $pdo->beginTransaction();$started=true;
        $tables=$pdo->query("SELECT TABLE_NAME,ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE' ORDER BY TABLE_NAME")->fetchAll(PDO::FETCH_NUM);
        if(!$tables)throw new RuntimeException('Database không có bảng.');
        // V25 dành cho database riêng của cửa hàng, không xuất view/trigger/routine.
        if((int)$pdo->query("SELECT COUNT(*) FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE()")->fetchColumn()>0)throw new RuntimeException('Database có trigger: hãy dùng mysqldump riêng.');
        $write("-- V25 snapshot. Import only into a NEW EMPTY database.\nSET NAMES utf8mb4;\nSET SQL_MODE='NO_AUTO_VALUE_ON_ZERO';\nSET time_zone='+07:00';\nSET FOREIGN_KEY_CHECKS=0;\nSTART TRANSACTION;\n");
        foreach($tables as [$table,$engine]){
            if(strcasecmp((string)$engine,'InnoDB')!==0)throw new RuntimeException('Database có bảng không dùng InnoDB; cần sao lưu chuyên dụng.');
            $t=sys_ident($table);
            $ddl=$pdo->query("SHOW CREATE TABLE $t")->fetch(PDO::FETCH_NUM)[1];
            $write("\n".$ddl.";\n");
        }
        foreach($tables as [$table]){
            $t=sys_ident($table);
            $columns=$pdo->query("SHOW FULL COLUMNS FROM $t")->fetchAll();
            $pk=array_column(array_filter($columns,fn($c)=>$c['Key']==='PRI'),'Field');
            $cols=array_column(array_filter($columns,fn($c)=>!str_contains(strtoupper($c['Extra']),'GENERATED')),'Field');
            $colSql=implode(',',array_map('sys_ident',$cols));
            $pdo->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY,false);
            $stmt=$pdo->query("SELECT $colSql FROM $t");
            try{
                while($row=$stmt->fetch(PDO::FETCH_ASSOC)){
                    $values=[];$large=[];
                    foreach($cols as $col){
                        $v=$row[$col];
                        if($v!==null&&strlen((string)$v)>16384){
                            if(!$pk||in_array($col,$pk,true))throw new RuntimeException('Dữ liệu lớn thiếu khóa chính.');
                            $type='';foreach($columns as $d)if($d['Field']===$col){$type=$d['Type'];break;}
                            // All V24 large binary fields are BLOBs; text chunks must not split UTF-8.
                            $binary=preg_match('/blob|binary/i',$type)===1;
                            $first=$binary?substr($v,0,16384):mb_strcut($v,0,16384,'UTF-8');
                            $large[$col]=[(string)$v,$binary,strlen($first)];$v=$first;
                        }
                        // Encode text/binary losslessly; numbers explicitly use decimal literals.
                        $values[]=sys_sql_value($v);
                    }
                    // MySQL/MariaDB hex values assigned to numeric columns otherwise act as a binary integer.
                    foreach(array_values(array_filter($columns,fn($c)=>in_array($c['Field'],$cols,true))) as $i=>$c){
                        $v=$row[$c['Field']];
                        if($v!==null&&preg_match('/^(tinyint|smallint|mediumint|int|bigint|decimal|numeric|float|double|real|year)\b/i',$c['Type'])){
                            if(!preg_match('/^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?$/D',(string)$v))throw new RuntimeException('Giá trị số không hợp lệ.');
                            $values[$i]=(string)$v;
                        }
                    }
                    $write("INSERT INTO $t ($colSql) VALUES (".implode(',',$values).");\n");
                    if($large){
                        // V24 keys are text/numeric. Use direct typed comparison for numeric and binary keys.
                        $where=implode(' AND ',array_map(function($c)use($row,$columns){
                            $type='';foreach($columns as $d)if($d['Field']===$c){$type=$d['Type'];break;}
                            $v=$row[$c];return sys_ident($c).'='.(preg_match('/^(tinyint|smallint|mediumint|int|bigint|decimal|numeric|year)\b/i',$type)?(string)$v:sys_sql_value($v));
                        },$pk));
                        $preserve='';foreach($columns as $d)if(str_contains(strtolower($d['Extra']),'on update')){$c=sys_ident($d['Field']);$preserve.=",$c=$c";}
                        foreach($large as $col=>[$v,$binary,$off])while($off<strlen($v)){
                            $chunk=$binary?substr($v,$off,16384):mb_strcut($v,$off,16384,'UTF-8');
                            if($chunk==='')throw new RuntimeException('Không chia được dữ liệu.');
                            $c=sys_ident($col);$write("UPDATE $t SET $c=CONCAT($c,".sys_sql_value($chunk).")$preserve WHERE $where;\n");
                            $off+=strlen($chunk);
                        }
                    }
                }
            }finally{$stmt->closeCursor();$pdo->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY,true);}
        }
        $write("COMMIT;\nSET FOREIGN_KEY_CHECKS=1;\n");
        $pdo->commit();$started=false;return $written;
    }finally{
        if($started&&$pdo->inTransaction())$pdo->rollBack();
        fclose($fh);
    }
}
function sys_source_files(): iterable {
    // Avoid symlinks, git, old dumps/archives and runtime output within the project.
    $root=realpath(STORE_ROOT);
    $allowed=['admin','assets','config','database','deploy','docs','dung-chung','khach-hang','vendor','views'];
    foreach(new DirectoryIterator($root) as $f){
        if($f->isDot()||$f->isLink()||!$f->isFile())continue;
        $n=$f->getFilename();
        if(in_array($n,['.htaccess','api.php','page.php','payment-notify.php','composer.json','composer.lock','cai-phpmailer.bat','web.config'],true))yield $n=>$f->getPathname();
    }
    foreach($allowed as $folder){
        if(!is_dir($root.'/'.$folder)||is_link($root.'/'.$folder))continue;
        $it=new RecursiveIteratorIterator(new RecursiveCallbackFilterIterator(new RecursiveDirectoryIterator($root.'/'.$folder,FilesystemIterator::SKIP_DOTS),fn($f)=>!$f->isLink()&&!in_array($f->getFilename(),['.git','node_modules','__pycache__'],true)));
        foreach($it as $f)if($f->isFile()&&!$f->isLink()){
            $p=$f->getPathname();$rel=str_replace('\\','/',substr($p,strlen($root)+1));
            if(!preg_match('~\.(?:zip|bak|log|tmp)$~i',$rel))yield $rel=>$p;
        }
    }
}
function sys_create_backup(string $type='manual'): array {
    if(!in_array($type,['manual','auto'],true))throw new RuntimeException('Loại sao lưu không hợp lệ.');
    $cfg=sys_cfg();$dir=sys_directory();$lock=sys_backup_lock();
    $id='backup-'.$type.'-'.date('Ymd-His').'-'.bin2hex(random_bytes(8)).'.zip';
    $stage=$dir.'/work-'.bin2hex(random_bytes(12));
    $zipPath=$stage.'/'.$id;$sqlPath=$stage.'/database.sql';
    try{
        if(!mkdir($stage,0700))throw new RuntimeException('Không tạo được thư mục tạm.');
        @set_time_limit(300);
        if(disk_free_space($dir)!==false&&disk_free_space($dir)<16*1024*1024)throw new RuntimeException('Không đủ dung lượng trống.');
        $total=sys_dump($sqlPath,(int)$cfg['max_bytes']);
        $manifest=['format'=>'store-backup-v25','created'=>date(DATE_ATOM),'type'=>$type,'files'=>[]];
        $zip=new StoreBackupZip($zipPath);
        $manifest['files']['database.sql']=$zip->addFile($sqlPath,'database.sql');
        foreach(sys_source_files() as $rel=>$p){
            $size=filesize($p);$total+=$size;
            if($total>$cfg['max_bytes'])throw new RuntimeException('Bản sao lưu vượt giới hạn dung lượng.');
            $key='website/'.$rel;
            $manifest['files'][$key]=$zip->addFile($p,$key);
            $total+=$manifest['files'][$key]['size']-$size;
            if($total>$cfg['max_bytes'])throw new RuntimeException('Bản sao lưu vượt giới hạn dung lượng.');
        }
        $zip->addText('manifest.json',json_encode($manifest,JSON_UNESCAPED_SLASHES|JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
        $zip->finish();
        unset($zip);
        if(!rename($zipPath,$dir.'/'.$id))throw new RuntimeException('Không hoàn tất được ZIP.');
        @chmod($dir.'/'.$id,0600);
        $retention=null;
        if($type==='auto'){
            try{$retention=sys_prune_backups($id);}
            catch(Throwable $e){error_log('Backup retention skipped: invalid or unavailable policy');$retention=['warning'=>'Tạo ZIP thành công nhưng chưa dọn bản cũ.'];}
        }
        return ['id'=>$id,'size'=>filesize($dir.'/'.$id),'retention'=>$retention];
    }finally{
        unset($zip);if(is_file($sqlPath))@unlink($sqlPath);if(is_file($zipPath))@unlink($zipPath);if(is_dir($stage))@rmdir($stage);
        sys_backup_unlock($lock);
    }
}
