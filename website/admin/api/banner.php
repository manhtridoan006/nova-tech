<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/banner-phu.php';
if ($method === 'GET') {
    $main = banner_config();
    respond(['banner'=>$main, 'side_banners'=>banner_side_configs()]);
}
$slot = banner_slot(array_key_exists('slot',$data) ? $data['slot'] : 'main');
$key = banner_slot_key($slot);
$default = $slot==='main' ? banner_default() : banner_side_defaults()[$slot];
$op = text_field($data,'op','Thao tác',16);
$oldMedia = '';
$newMedia = [];
try {
    if ($op==='save' && isset($_FILES['media']) && $_FILES['media']['error'] !== UPLOAD_ERR_NO_FILE) $newMedia = banner_upload($_FILES['media']);
    $value = home_change($key,$default,function(array $value) use($op,$data,$newMedia,&$oldMedia): array {
        if ($op==='settings') {
            $value['enabled'] = home_flag($data['enabled'] ?? false);
            $value['interval'] = int_field($data['interval'] ?? null,2,120,'Số giây chuyển banner');
            return $value;
        }
        $id = text_field($data,'id','Mã banner',64,true);
        $items = $value['items'];
        $idx = array_search($id,array_column($items,'id'),true);
        if ($op==='save') {
            if ($id!=='' && $idx===false) fail('Banner không tồn tại.',404);
            if ($idx===false && count($items)>=20) fail('Tối đa 20 banner.');
            $existing = $idx===false ? [] : $items[$idx];
            $title = text_field($data,'title','Tên banner',100);
            $kind = text_field($data,'kind','Loại banner',16);
            if (!in_array($kind,['product','media'],true)) fail('Loại banner không hợp lệ.');
            $product = home_product_id($data['product_id'] ?? 0,$kind!=='product');
            $row = ['id'=>$id ?: bin2hex(random_bytes(12)), 'title'=>$title, 'kind'=>'product', 'product_id'=>$product,
                'media'=>'','seconds'=>int_field($data['seconds'] ?? 0,0,120,'Số giây hiển thị'),
                'enabled'=>home_flag($data['enabled'] ?? false)];
            if ($row['seconds']===1) fail('Thời lượng phải là 0 (mặc định) hoặc từ 2 giây.');
            if ($kind==='media') {
                if ($newMedia) $row = array_replace($row,$newMedia);
                elseif (!empty($existing['media'])) $row = array_replace($row,['kind'=>$existing['kind'],'media'=>$existing['media']]);
                else fail('Chọn ảnh hoặc video cho banner.');
            } elseif ($newMedia) fail('Chọn loại ảnh/video để tải tệp.');
            $oldMedia = ($existing['media'] ?? '') !== $row['media'] ? ($existing['media'] ?? '') : '';
            if ($idx===false) $items[]=$row; else $items[$idx]=$row;
        } else {
            if ($idx===false) fail('Banner không tồn tại.',404);
            if ($op==='delete') { $oldMedia=$items[$idx]['media']; array_splice($items,$idx,1); }
            elseif ($op==='up' || $op==='down') {
                $other=$idx+($op==='up'?-1:1);
                if (isset($items[$other])) [$items[$idx],$items[$other]]=[$items[$other],$items[$idx]];
            } else fail('Thao tác không hợp lệ.');
        }
        $value['items']=$items;
        return $value;
    });
} catch (Throwable $error) {
    if ($newMedia) banner_remove_media($newMedia['media']);
    throw $error;
}
if ($oldMedia) banner_remove_media($oldMedia);
respond(['banner'=>$value, 'slot'=>$slot]);
