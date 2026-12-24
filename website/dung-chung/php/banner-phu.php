<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__ . '/banner.php';

// Mỗi vị trí lưu một cấu hình độc lập trong bảng store_home_settings hiện có.
function banner_slot($slot): string {
    if (!is_string($slot) || !in_array($slot, ['main', 'top', 'bottom'], true)) {
        fail('Vị trí banner không hợp lệ.', 422);
    }
    return $slot;
}
function banner_slot_key(string $slot): string {
    return match ($slot) {
        'main' => 'banner',
        'top' => 'banner-side-top',
        'bottom' => 'banner-side-bottom',
    };
}

// Giữ hai sản phẩm gợi ý của giao diện cũ khi chưa lưu cấu hình riêng.
function banner_side_defaults(): array {
    $stock = sql("SELECT id, sku, name FROM products WHERE active=1 AND stock>0 AND image<>'' ORDER BY id")->fetchAll();
    $priority = ['NVT-ZEN14'=>0, 'NVT-GW7'=>1];
    usort($stock, fn($a,$b)=>
        (($priority[$a['sku']] ?? 2) <=> ($priority[$b['sku']] ?? 2))
        ?: ((int)$a['id'] <=> (int)$b['id']));
    $names = ['ASUS Zenbook 14 OLED'=>'Zenbook 14', 'Samsung Galaxy Watch 7'=>'Galaxy Watch7'];
    $defaults = [];
    foreach (['top','bottom'] as $index=>$slot) {
        $p = $stock[$index] ?? null;
        $defaults[$slot] = ['enabled'=>true,'interval'=>5,'items'=>$p ? [[
            'id'=>'default-side-'.$slot,'title'=>$names[$p['name']] ?? $p['name'],
            'kind'=>'product','product_id'=>(int)$p['id'],'media'=>'','seconds'=>0,'enabled'=>true
        ]] : []];
    }
    return $defaults;
}
function banner_side_configs(): array {
    $top=home_get(banner_slot_key('top'),[]);
    $bottom=home_get(banner_slot_key('bottom'),[]);
    if(!$top||!$bottom){$defaults=banner_side_defaults();$top=$top?:$defaults['top'];$bottom=$bottom?:$defaults['bottom'];}
    return ['top'=>$top,'bottom'=>$bottom];
}
function banner_public_config(array $config): array {
    $config['items'] = $config['enabled']
        ? array_values(array_filter($config['items'], fn($item)=>$item['enabled']))
        : [];
    foreach($config['items'] as &$item){
        if(($item['media']??'')==='assets/banner-media/cbaf43a0e788c2835bb3475d7765bdcb.png'&&is_file(STORE_ROOT.'/assets/banner-media/cbaf43a0e788c2835bb3475d7765bdcb.webp'))
            $item['media']='assets/banner-media/cbaf43a0e788c2835bb3475d7765bdcb.webp';
    }unset($item);
    return $config;
}
