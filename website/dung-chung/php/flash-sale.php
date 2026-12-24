<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__ . '/trang-chu.php';

function flash_default(): array {
    $rows = sql("SELECT id FROM products WHERE active=1 AND stock>0 AND old_price>price
        ORDER BY CASE sku WHEN 'NVT-IP15' THEN 0 WHEN 'NVT-XM5' THEN 1 WHEN 'NVT-MBP14' THEN 2 WHEN 'NVT-GW7' THEN 3 WHEN 'NVT-S24U' THEN 4 ELSE 5 END,id LIMIT 5")->fetchAll();
    return ['enabled'=>true,'title'=>'Flash Sale','ids'=>array_map('intval',array_column($rows,'id')),
        'start'=>date('Y-m-d 00:00:00'),'end'=>date('Y-m-d 00:00:00',strtotime('tomorrow')),'automatic'=>true];
}
function flash_config(): array {
    $value = home_get('flash-sale',flash_default());
    $value['start_at'] = strtotime($value['start']);
    $value['end_at'] = strtotime($value['end']);
    return $value;
}
function flash_prices(): array {
    $f=flash_config();
    if(!$f['enabled'] || time()<$f['start_at'] || time()>=$f['end_at'])return [];
    return array_intersect_key($f['prices']??[],array_flip($f['ids']));
}
function flash_product(array $p,array $prices): array {
    $n=(int)($prices[$p['id']]??0);
    if($n>0 && $n<(int)$p['price']) {
        $p['old_price']=max((int)($p['old_price']??0),(int)$p['price']);$p['price']=$n;
    }
    return $p;
}
