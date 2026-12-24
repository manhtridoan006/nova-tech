<?php
declare(strict_types=1);
defined('STORE_API') || exit;
if(($user['role']??null)!=='admin')fail('Chỉ Admin được phép.',403);
require_once STORE_ROOT.'/admin/nghiep-vu/enterprise-v28.php';
enterprise_schema();
require_once STORE_ROOT.'/admin/nghiep-vu/warehouse-v29.php';
warehouse_schema();
if($action==='admin-warehouse-export')warehouse_export();
if($action==='admin-enterprise-export')enterprise_export();
if($method==='GET'){
    $section=$data['section']??'overview';
    respond(match($section){
        'overview'=>enterprise_overview(),
        'suppliers'=>enterprise_suppliers($data),
        'purchases'=>enterprise_purchases($data),
        'purchase'=>warehouse_detail($data),
        'supplier-options'=>['rows'=>sql('SELECT id,code,name FROM store_suppliers WHERE active=1 ORDER BY name,id')->fetchAll()],
        default=>throw new ApiError('Mục không hợp lệ.',404)
    });
}
v11_schema();
respond(match($data['op']??''){
    'supplier-save'=>enterprise_supplier_save((int)$uid,$data),
    'purchase-create'=>enterprise_purchase_create((int)$uid,$data),
    'receive','receive-part'=>warehouse_receive((int)$uid,$data),
    'cancel'=>warehouse_cancel((int)$uid,$data),
    default=>throw new ApiError('Thao tác không hợp lệ.',422)
});
