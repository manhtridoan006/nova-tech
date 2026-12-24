<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function admin_guard_status(): array {
    $forced=(bool)guard_config()['force_off'];
    $storage=true;
    $settings=guard_config()['defaults'];
    $stats=['minute'=>guard_minute(),'requests'=>0,'blocked'=>0,'observed'=>0,'capacity'=>0,'clients'=>0,'partial'=>true,'error'=>true];
    try {$settings=guard_settings();}
    catch (Throwable $e) {$storage=false;}
    try {guard_directory();$stats=guard_statistics();}
    catch (Throwable $e) {$storage=false;}
    return [
        'settings'=>$settings,'defaults'=>guard_config()['defaults'],'stats'=>$stats,
        'forced_off'=>$forced,'storage_ok'=>$storage,
        'effective_mode'=>$forced?'off':($storage?$settings['mode']:'unavailable'),
        'counter_warning'=>$stats['error']||$stats['partial'],
    ];
}
if ($method==='POST') {
    $mode=$data['mode']??null;
    if (!is_string($mode)||!in_array($mode,['off','monitor','enforce'],true)) fail('Chế độ bảo vệ không hợp lệ.');
    $settings=[
        'mode'=>$mode,
        'per_ip'=>int_field($data['per_ip']??null,60,10000,'Giới hạn tổng mỗi IP'),
        'auth'=>int_field($data['auth']??null,3,120,'Giới hạn đăng nhập'),
        'write'=>int_field($data['write']??null,15,5000,'Giới hạn thao tác ghi'),
        'global'=>int_field($data['global']??null,0,100000,'Giới hạn toàn máy chủ'),
    ];
    if ($settings['global']>0&&$settings['global']<120) fail('Giới hạn toàn máy chủ phải là 0 hoặc ít nhất 120/phút.');
    try {guard_save_settings($settings);}
    catch (GuardStorageError $e) {fail('Không lưu được cấu hình bảo vệ. Kiểm tra quyền ghi và kho dữ liệu riêng tại máy chủ.',503);}
}
respond(admin_guard_status());
