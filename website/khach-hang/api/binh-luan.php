<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT . '/dung-chung/php/binh-luan.php';
$viewer=$method==='GET'?current_user():$user;
if($action==='product-comments'){
    $id=int_field($data['product_id']??null,1,2147483647,'Sản phẩm');
    $page=int_field($data['page']??1,1,1000000,'Trang');
    respond(product_comments($id,$page,$viewer));
}
comments_schema();
if($action==='comment-create'){
    $id=int_field($data['product_id']??null,1,2147483647,'Sản phẩm');
    $content=text_field($data,'content','Bình luận',1000);
    comment_product($id,$viewer['role']==='admin');
    sql('INSERT INTO product_comments(product_id,user_id,content) VALUES(?,?,?)',[$id,$uid,$content]);
    respond(['id'=>(int)db()->lastInsertId()],201);
}
if($action==='comment-delete'){
    $id=int_field($data['id']??null,1,PHP_INT_MAX,'Bình luận');
    $row=sql('SELECT user_id FROM product_comments WHERE id=?',[$id])->fetch();
    if(!$row)fail('Không tìm thấy bình luận.',404);
    if((int)$row['user_id']!==$uid && $viewer['role']!=='admin')fail('Bạn không có quyền xóa bình luận này.',403);
    sql('DELETE FROM product_comments WHERE id=?',[$id]);
    respond(['ok'=>true]);
}
fail('Không tìm thấy chức năng.',404);
