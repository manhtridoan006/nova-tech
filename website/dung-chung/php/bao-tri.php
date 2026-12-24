<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function maintenance_defaults(): array {
    return ['enabled'=>false,'title'=>'Website đang bảo trì','message'=>'Cửa hàng đang nâng cấp hệ thống để phục vụ bạn tốt hơn. Vui lòng quay lại sau.','updated_at'=>null];
}
function maintenance_read(): array {
    try {
        $row=sql('SELECT enabled,title,message,updated_at FROM store_maintenance WHERE id=1')->fetch();
    } catch(PDOException $e) {
        if((int)($e->errorInfo[1]??0)!==1146)throw $e;
        // Bản cũ tự tạo bảng mới, không sửa các bảng người dùng hoặc đơn hàng.
        db()->exec(file_get_contents(STORE_ROOT.'/database/nang_cap_v18.sql'));
        $row=sql('SELECT enabled,title,message,updated_at FROM store_maintenance WHERE id=1')->fetch();
    }
    if(!$row)return maintenance_defaults();
    $row['enabled']=(bool)$row['enabled'];
    return $row;
}
function maintenance_save(array $data): array {
    if(!is_bool($data['enabled']??null))fail('Trạng thái bảo trì không hợp lệ.');
    $title=text_field($data,'title','Tiêu đề',100);
    $message=text_field($data,'message','Nội dung bảo trì',1000);
    sql('INSERT INTO store_maintenance(id,enabled,title,message) VALUES(1,?,?,?)
         ON DUPLICATE KEY UPDATE enabled=VALUES(enabled),title=VALUES(title),message=VALUES(message)',
         [(int)$data['enabled'],$title,$message]);
    return maintenance_read();
}
function maintenance_admin(?array $user): bool {
    return ($user['role']??null)==='admin';
}
function maintenance_reject(array $settings): void {
    header('Retry-After: 60');
    respond(['error'=>'Website đang bảo trì. Chỉ quản trị viên được truy cập.','maintenance'=>true],503);
}
function maintenance_gate(string $action,string $method,array $settings): void {
    if(!$settings['enabled'])return;
    // Chỉ cho phép bootstrap xác thực, đăng nhập và đăng xuất; endpoint login tự kiểm tra vai trò.
    if(($method==='GET' && in_array($action,['session','maintenance-status'],true)) ||
       ($method==='POST' && in_array($action,['login','logout'],true)))return;
    if(!maintenance_admin(current_user(false)))maintenance_reject($settings);
}
