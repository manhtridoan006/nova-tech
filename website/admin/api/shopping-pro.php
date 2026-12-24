<?php
declare(strict_types=1);
defined('STORE_API') || exit;
if(($user['role']??null)!=='admin')fail('Chỉ Admin được phép.',403);
require_once STORE_ROOT.'/dung-chung/php/shopping-pro.php';
respond(['groups'=>$method==='POST'?shopping_group_save($data):shopping_groups()]);
