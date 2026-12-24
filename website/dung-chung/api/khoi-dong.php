<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/bang-mau.php';
require_once STORE_ROOT.'/dung-chung/php/thuong-hieu.php';
require_once STORE_ROOT.'/dung-chung/php/mua-su-kien.php';
require_once STORE_ROOT.'/dung-chung/php/lien-he.php';
require_once STORE_ROOT.'/dung-chung/php/nhac.php';
// Chỉ dữ liệu công khai; maintenance gate và rate limit đã chạy trước route.
$result=[];
foreach([
 'theme'=>fn()=>['theme'=>theme_read(),'defaults'=>theme_defaults()],
 'branding'=>fn()=>['branding'=>branding_info()],
 'season'=>fn()=>['season'=>season_public(season_read())],
 'contact-channels'=>fn()=>['channels'=>contact_public()],
 'music'=>fn()=>['music'=>music_public()]
] as $key=>$read){
    try{$result[$key]=$read();}catch(Throwable $e){error_log('[bootstrap] '.$key.' '.get_class($e));}
}
respond(['initial'=>$result]);
