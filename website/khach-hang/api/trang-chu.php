<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/banner-phu.php';
require_once STORE_ROOT.'/dung-chung/php/flash-sale.php';
require_once STORE_ROOT.'/dung-chung/php/thong-bao-trang-chu.php';
$main=banner_config();
$banner=banner_public_config($main);
$sideBanners=array_map('banner_public_config', banner_side_configs());
$notice=notice_config();
if (!$notice['enabled']) $notice=null;
else {require_once STORE_ROOT.'/dung-chung/php/giao-dien-thong-bao.php';$notice['appearance']=notice_appearance_read();}
respond(['banner'=>$banner,'side_banners'=>$sideBanners,'flash'=>flash_config(),'notice'=>$notice,'now'=>time()]);
