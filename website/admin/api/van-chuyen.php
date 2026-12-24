<?php
declare(strict_types=1);
defined('STORE_API') || exit;
if(!backoffice($user))fail('Không có quyền vận chuyển.',403);
require_once STORE_ROOT.'/dung-chung/php/fulfillment-v29.php';
fulfillment_schema();
respond(fulfillment_save((int)$uid,$data));
