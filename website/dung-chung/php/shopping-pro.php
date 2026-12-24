<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__.'/trang-chu.php';
require_once __DIR__.'/san-pham.php';
const SHOPPING_GROUP_KEY='shopping_variants_v27';
function shopping_groups(): array {
    $s=home_get(SHOPPING_GROUP_KEY,['groups'=>[]]);
    return is_array($s['groups']??null)?$s['groups']:[];
}
function shopping_group_validate(array $data): array {
    $title=text_field($data,'title','Tên nhóm',100);
    $items=$data['items']??null;
    if(!is_array($items)||!array_is_list($items)||count($items)<2||count($items)>12)fail('Mỗi nhóm cần 2–12 sản phẩm.');
    $seen=[];$labels=[];$out=[];
    foreach($items as $item){
        if(!is_array($item))fail('Phiên bản không hợp lệ.');
        $id=int_field($item['id']??null,1,2147483647,'Mã sản phẩm');
        $label=text_field($item,'label','Tên phiên bản',80);
        $labelKey=mb_strtolower($label,'UTF-8');
        if(isset($seen[$id])||isset($labels[$labelKey]))fail('Mỗi SKU và tên phiên bản phải khác nhau.');
        $seen[$id]=true;$labels[$labelKey]=true;$out[]=['id'=>$id,'label'=>$label];
    }
    $ids=array_keys($seen);$marks=implode(',',array_fill(0,count($ids),'?'));
    if((int)sql("SELECT COUNT(*) FROM products WHERE id IN ($marks)",$ids)->fetchColumn()!==count($ids))fail('Có sản phẩm không tồn tại.');
    return ['title'=>$title,'items'=>$out];
}
function shopping_group_save(array $data): array {
    $op=$data['op']??'save';$id=$data['group']??'';
    if(!is_string($id)||($id!==''&&!preg_match('/^[a-f0-9]{16}$/D',$id)))fail('Mã nhóm không hợp lệ.');
    if(!in_array($op,['save','delete'],true)||($op==='delete'&&$id===''))fail('Thao tác không hợp lệ.');
    $next=home_change(SHOPPING_GROUP_KEY,['groups'=>[]],function($s)use($data,$op,$id){
        $groups=is_array($s['groups']??null)?$s['groups']:[];
        if($id!==''&&!isset($groups[$id]))fail('Không tìm thấy nhóm.',404);
        if($op==='delete'){unset($groups[$id]);return ['groups'=>$groups];}
        $entry=shopping_group_validate($data);
        $ids=array_column($entry['items'],'id');
        foreach($groups as $key=>$g)if((string)$key!==$id&&array_intersect($ids,array_column($g['items'],'id')))fail('Sản phẩm đã thuộc nhóm khác. Hãy bỏ khỏi nhóm cũ trước.',409);
        if($id===''&&count($groups)>=500)fail('Tối đa 500 nhóm phiên bản.');
        $key=$id!==''?$id:bin2hex(random_bytes(8));$groups[$key]=$entry;return ['groups'=>$groups];
    });
    return $next['groups'];
}
function shopping_product(int $id, array $recentIds=[]): array {
    $p=product_detail($id);$prices=flash_prices();$variants=[];
    foreach(shopping_groups() as $g){
        $items=$g['items']??[];$ids=array_column($items,'id');
        if(!in_array($id,$ids,true))continue;
        if(!$ids)break;
        $marks=implode(',',array_fill(0,count($ids),'?'));
        $rows=sql("SELECT id,name,sku,price,old_price,stock,image,active FROM products WHERE active=1 AND id IN ($marks)",$ids)->fetchAll();
        $lookup=[];foreach($rows as $r)$lookup[(int)$r['id']]=flash_product($r,$prices);
        foreach($items as $entry)if(isset($lookup[$entry['id']]))$variants[]=$lookup[$entry['id']]+['label'=>$entry['label']];
        break;
    }
    // Same category, prefer matching brand, available stock, then stable recent ID.
    $related=sql('SELECT id,name,brand,category,sku,price,old_price,stock,image,active,badge FROM products WHERE active=1 AND category=? AND id<>? ORDER BY (brand=?) DESC,(stock>0) DESC,id DESC LIMIT 6',[$p['category'],$id,$p['brand']])->fetchAll();
    $recent=[];
    if($recentIds){
        $marks=implode(',',array_fill(0,count($recentIds),'?'));
        $recent=sql("SELECT id,name,price,old_price,stock,image,active FROM products WHERE active=1 AND id IN ($marks)",$recentIds)->fetchAll();
    }
    return ['variants'=>$variants,'related'=>array_map(fn($r)=>flash_product($r,$prices),$related),'recent'=>array_map(fn($r)=>flash_product($r,$prices),$recent)];
}
function shopping_loyalty(int $uid): array {
    v11_schema();account_schema();
    // Completed, not resolved return. Deduct confirmed refunds, exclude shipping.
    $row=sql("SELECT COUNT(*) AS orders,COALESCE(SUM(GREATEST(0,CAST(o.total AS DECIMAL(20,0))-o.shipping-COALESCE(CASE WHEN r.status='refunded' THEN r.amount ELSE 0 END,0))),0) AS eligible
      FROM orders o LEFT JOIN store_refunds r ON r.order_id=o.id
      WHERE o.user_id=? AND o.status='completed' AND NOT EXISTS(SELECT 1 FROM return_requests t WHERE t.order_id=o.id AND t.kind='return' AND t.status='resolved')",[$uid])->fetch();
    $points=intdiv(max(0,(int)$row['eligible']),10000);
    $tiers=[['name'=>'Thành viên','min'=>0],['name'=>'Bạc','min'=>100],['name'=>'Vàng','min'=>500],['name'=>'Kim cương','min'=>2000]];
    $rank=0;foreach($tiers as $i=>$t)if($points>=$t['min'])$rank=$i;
    return ['points'=>$points,'eligible'=>(int)$row['eligible'],'orders'=>(int)$row['orders'],'tiers'=>$tiers,'rank'=>$rank,'next'=>$tiers[$rank+1]['min']??null];
}
