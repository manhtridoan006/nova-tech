<?php
declare(strict_types=1);
defined('STORE_API') || exit;
if(!maintenance_admin($user))fail('Chỉ Admin được phép quản lý bảo trì.',403);
respond(['maintenance'=>$method==='POST'?maintenance_save($data):maintenance_read()]);
