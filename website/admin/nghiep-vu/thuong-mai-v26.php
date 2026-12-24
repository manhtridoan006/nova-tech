<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/trang-chu.php';
function commerce26_range(array $data): array {
    $today=new DateTimeImmutable('today');
    $from=$data['from']??$today->modify('-29 days')->format('Y-m-d');$to=$data['to']??$today->format('Y-m-d');
    $parse=static function($v){if(!is_string($v))fail('Ngày không hợp lệ.');$d=DateTimeImmutable::createFromFormat('!Y-m-d',$v);if(!$d||$d->format('Y-m-d')!==$v)fail('Ngày không hợp lệ.');return $d;};
    $a=$parse($from);$b=$parse($to);if($a>$b||$a->diff($b)->days>365)fail('Chọn khoảng thời gian tối đa 366 ngày.');
    return [$from,$to,$b->modify('+1 day')->format('Y-m-d')];
}
function commerce26_threshold(): int {return max(1,min(999,(int)(home_get('commerce_v26',['threshold'=>5])['threshold']??5)));}
function commerce26_report(array $d): array {
    [$from,$to,$end]=commerce26_range($d);$threshold=commerce26_threshold();
    $tot=sql("SELECT COUNT(*) AS orders,COALESCE(SUM(total),0) AS revenue,COALESCE(SUM(shipping),0) AS shipping FROM orders WHERE status='completed' AND completed_at>=? AND completed_at<?",[$from,$end])->fetch();
    $statuses=sql('SELECT status,COUNT(*) AS count FROM orders WHERE created_at>=? AND created_at<? GROUP BY status',[$from,$end])->fetchAll();
    $daily=sql("SELECT DATE(completed_at) AS day,COUNT(*) AS orders,SUM(total) AS revenue FROM orders WHERE status='completed' AND completed_at>=? AND completed_at<? GROUP BY DATE(completed_at) ORDER BY day",[$from,$end])->fetchAll();
    $top=sql("SELECT i.product_id,MAX(i.product_name) AS name,SUM(i.quantity) AS units,SUM(i.unit_price*i.quantity) AS sales FROM orders o JOIN order_items i ON i.order_id=o.id WHERE o.status='completed' AND o.completed_at>=? AND o.completed_at<? GROUP BY i.product_id ORDER BY units DESC,i.product_id LIMIT 10",[$from,$end])->fetchAll();
    $stock=sql('SELECT COUNT(*) AS products,COALESCE(SUM(stock),0) AS units,COALESCE(SUM(stock=0),0) AS empty,COALESCE(SUM(stock>0 AND stock<?),0) AS low,COALESCE(SUM(CAST(stock AS DECIMAL(20,0))*price),0) AS value FROM products WHERE active=1',[$threshold])->fetch();
    $total=(int)sql('SELECT COUNT(*) FROM products WHERE active=1 AND stock<?',[$threshold])->fetchColumn();
    $pages=max(1,(int)ceil($total/10));$page=min($pages,int_field($d['page']??1,1,1000000,'Trang'));$offset=($page-1)*10;
    $low=sql("SELECT id,sku,name,stock,price FROM products WHERE active=1 AND stock<? ORDER BY stock,id LIMIT 10 OFFSET $offset",[$threshold])->fetchAll();
    return compact('from','to','threshold','tot','statuses','daily','top','stock','low','total','page','pages');
}
function commerce26_csv_cell($v): string {
    $s=(string)$v;
    // Neutralize spreadsheet formula injection, including a leading tab/space before a formula.
    return preg_match('/^[\s\x00-\x1f]*[=+@-]|^[\t\r\n]/u',$s)?"'".$s:$s;
}
function commerce26_csv(array $data): void {
    [$from,$to,$end]=commerce26_range($data);
    $what=$data['kind']??'orders';
    if(!in_array($what,['orders','stock'],true))fail('Loại báo cáo không hợp lệ.');
    $count=$what==='orders'?(int)sql('SELECT COUNT(*) FROM orders WHERE created_at>=? AND created_at<?',[$from,$end])->fetchColumn():(int)sql('SELECT COUNT(*) FROM products')->fetchColumn();
    if($count>100000)fail('Quá 100.000 dòng. Hãy chọn khoảng thời gian ngắn hơn.');
    header('Content-Type: text/csv; charset=UTF-8');header('Content-Disposition: attachment; filename="store-'.$what.'-'.$from.'.csv"');
    header('Cache-Control: no-store, private');session_write_close();
    $out=fopen('php://output','wb');fwrite($out,"\xEF\xBB\xBF");
    if($what==='orders'){$headers=['Mã đơn','Ngày tạo','Ngày hoàn tất','Trạng thái','Tiền hàng','Phí giao','Tổng tiền'];$q='SELECT id,created_at,completed_at,status,subtotal,shipping,total FROM orders WHERE created_at>=? AND created_at<? ORDER BY id';$params=[$from,$end];}
    else{$headers=['Mã sản phẩm','SKU','Tên sản phẩm','Danh mục','Tồn kho','Giá bán','Đang bán'];$q='SELECT id,sku,name,category,stock,price,active FROM products ORDER BY id';$params=[];}
    fputcsv($out,$headers,',','"','');db()->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY,false);$stmt=sql($q,$params);
    try{while($row=$stmt->fetch(PDO::FETCH_NUM))fputcsv($out,array_map('commerce26_csv_cell',$row),',','"','');}finally{$stmt->closeCursor();db()->setAttribute(PDO::MYSQL_ATTR_USE_BUFFERED_QUERY,true);fclose($out);}exit;
}
