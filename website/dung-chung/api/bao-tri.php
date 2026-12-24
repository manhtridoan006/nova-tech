<?php
declare(strict_types=1);
defined('STORE_API') || exit;
// Không công khai thông tin tài khoản, cấu hình riêng hoặc token qua polling.
respond(['enabled'=>$maintenance['enabled'],'allowed'=>!$maintenance['enabled']||maintenance_admin(current_user(false))]);
