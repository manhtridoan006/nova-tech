<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__.'/sao-luu.php';
require_once STORE_ROOT.'/dung-chung/php/trang-chu.php';

function sys_media_kind(string $file): ?string {
    return match(strtolower(pathinfo($file,PATHINFO_EXTENSION))){
        'jpg','jpeg','jfif','png','webp','gif','svg'=>'image',
        'mp4','webm','mov'=>'video','mp3','ogg'=>'audio',default=>null
    };
}
function sys_media_path(string $path): bool {
    if(!str_starts_with($path,'assets/')||preg_match('~(^|/)\.|\\\\|[\x00-\x1f]~',$path)||preg_match('~\.(php[0-9]*|phtml|phar|cgi|pl|py|asp[x]?|jsp|shtml|html?|js|mjs|css)(\.|$)~i',$path)||!sys_media_kind($path))return false;
    $real=realpath(STORE_ROOT.'/'.$path);$assets=realpath(STORE_ROOT.'/assets');
    return $real&&$assets&&sys_inside($real,$assets)&&is_file($real)&&!is_link(STORE_ROOT.'/'.$path);
}
function sys_references(): array {
    $refs=[];
    foreach(sql("SELECT image FROM products WHERE image<>''")->fetchAll(PDO::FETCH_COLUMN) as $p)$refs[$p]=true;
    foreach(['banner','banner-side-top','banner-side-bottom'] as $key)foreach(home_get($key,[])['items']??[] as $m)if(is_string($m['media']??null)&&$m['media']!=='')$refs[$m['media']]=true;
    foreach(home_get('music_v21',[])['tracks']??[] as $m)if(is_string($m['file']??null))$refs['assets/music/'.$m['file']]=true;
    return $refs;
}
function sys_inventory(): array {
    $refs=sys_references();$rows=[];$total=0;$counts=['image'=>0,'video'=>0,'audio'=>0];
    $assets=realpath(STORE_ROOT.'/assets');
    $it=new RecursiveIteratorIterator(new RecursiveCallbackFilterIterator(new RecursiveDirectoryIterator($assets,FilesystemIterator::SKIP_DOTS),fn($f)=>!$f->isLink()));
    foreach($it as $f){
        if(!$f->isFile())continue;
        $rel='assets/'.str_replace('\\','/',substr($f->getPathname(),strlen($assets)+1));
        if(!sys_media_path($rel))continue;
        $kind=sys_media_kind($rel);$size=$f->getSize();$total+=$size;$counts[$kind]++;
        $rows[]=['path'=>$rel,'type'=>$kind,'size'=>$size,'modified'=>$f->getMTime(),'referenced'=>isset($refs[$rel])];
    }
    usort($rows,fn($a,$b)=>$b['modified']<=>$a['modified']?:strcmp($a['path'],$b['path']));
    $missing=[];foreach(array_keys($refs) as $p)if(str_starts_with($p,'assets/')&&!sys_media_path($p))$missing[]=$p;
    return ['rows'=>$rows,'total'=>$total,'counts'=>$counts,'missing'=>$missing];
}
function sys_count(string $sql): int{return (int)db()->query($sql)->fetchColumn();}
function sys_integrity(array $inventory): array {
    $checks=[
        ['id'=>'orders_without_items','label'=>'Đơn hàng thiếu chi tiết','count'=>sys_count('SELECT COUNT(*) FROM orders o WHERE NOT EXISTS(SELECT 1 FROM order_items i WHERE i.order_id=o.id)')],
        ['id'=>'orphan_items','label'=>'Chi tiết không có đơn hàng','count'=>sys_count('SELECT COUNT(*) FROM order_items i LEFT JOIN orders o ON o.id=i.order_id WHERE o.id IS NULL')],
        ['id'=>'subtotal_mismatch','label'=>'Sai tổng tiền sản phẩm','count'=>sys_count('SELECT COUNT(*) FROM orders o JOIN (SELECT order_id,SUM(unit_price*quantity) s FROM order_items GROUP BY order_id) i ON i.order_id=o.id WHERE o.subtotal<>i.s')],
        ['id'=>'total_mismatch','label'=>'Sai tổng thanh toán','count'=>sys_count('SELECT COUNT(*) FROM orders o LEFT JOIN store_order_discounts d ON d.order_id=o.id WHERE o.subtotal+o.shipping<>o.total+COALESCE(d.discount,0)')],
        ['id'=>'missing_media','label'=>'Tệp được tham chiếu nhưng bị thiếu','count'=>count($inventory['missing'])]
    ];
    return $checks;
}
function sys_blob_summary(): array {
    $spec=[
        ['label'=>'Avatar tài khoản','table'=>'store_profiles','col'=>'avatar','extra'=>''],
        ['label'=>'Avatar cũ','table'=>'users','col'=>'avatar','extra'=>''],
        ['label'=>'Logo cửa hàng','table'=>'store_branding','col'=>'logo','extra'=>''],
        ['label'=>'Ảnh giao diện','table'=>'store_page_appearance','col'=>'image','extra'=>''],
        ['label'=>'Video đổi trả (các phần)','table'=>'return_video_parts','col'=>'content','extra'=>'']
    ];
    $out=[];
    foreach($spec as $r){
        if(!sql('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?',[$r['table'],$r['col']])->fetchColumn())continue;
        $t=sys_ident($r['table']);$c=sys_ident($r['col']);
        $v=sql("SELECT COUNT($c) AS count,COALESCE(SUM(OCTET_LENGTH($c)),0) AS bytes FROM $t")->fetch();
        $out[]=['label'=>$r['label'],'count'=>(int)$v['count'],'bytes'=>(int)$v['bytes']];
    }
    return $out;
}
function sys_status(array $data): array {
    $start=microtime(true);db()->query('SELECT 1')->fetchColumn();$dbms=db()->getAttribute(PDO::ATTR_SERVER_VERSION);
    $latency=round((microtime(true)-$start)*1000,2);
    $inventory=sys_inventory();
    $storage=['available'=>false,'free'=>null,'total'=>null,'backup_bytes'=>null,'low_space'=>false,'backups'=>[],'policy'=>null];
    try{$storage=sys_backup_storage();}catch(Throwable $e){error_log('Backup storage status unavailable: '.get_class($e));}
    $limit=20;$page=max(1,min(1000000,(int)($data['page']??1)));$kind=$data['kind']??'all';$q=$data['q']??'';
    if(!is_string($q)||strlen($q)>200||!in_array($kind,['all','image','video','audio'],true))fail('Bộ lọc không hợp lệ.');
    $filtered=array_values(array_filter($inventory['rows'],fn($r)=>($kind==='all'||$r['type']===$kind)&&($q===''||stripos($r['path'],$q)!==false)));
    $pages=max(1,(int)ceil(count($filtered)/$limit));$page=min($page,$pages);
    $auditErrors=sys_count("SELECT COUNT(*) FROM store_audit WHERE created_at>=NOW()-INTERVAL 1 DAY AND http_status>=400");
    $stats=sql("SELECT COUNT(*) AS tables_count, COALESCE(SUM(DATA_LENGTH+INDEX_LENGTH),0) AS bytes FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE'")->fetch();
    return [
        'audit_errors_24h'=>$auditErrors,'php'=>PHP_VERSION,'database'=>$dbms,'db_ms'=>$latency,'db_tables'=>(int)$stats['tables_count'],'db_bytes'=>(int)$stats['bytes'],
        'media_bytes'=>$inventory['total'],'media_counts'=>$inventory['counts'],'media'=>array_slice($filtered,($page-1)*$limit,$limit),'page'=>$page,'pages'=>$pages,'media_total'=>count($filtered),
        'integrity'=>sys_integrity($inventory),'missing_media'=>array_slice($inventory['missing'],0,100),
        'blobs'=>sys_blob_summary(),'storage'=>$storage,
        'automatic_enabled'=>sys_cfg()['automatic_enabled'],'keep_automatic'=>$storage['policy']['keep']??sys_cfg()['keep_automatic'],'limit_bytes'=>sys_cfg()['max_bytes'],
        'now'=>date(DATE_ATOM)
    ];
}
