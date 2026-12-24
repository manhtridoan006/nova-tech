<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT.'/dung-chung/php/mua-su-kien.php';
if ($action === 'season') respond(['season'=>season_public(season_read())]);
$user = require_user();
if (!backoffice($user)) fail('Bạn không có quyền quản lý sự kiện.',403);
if ($method === 'POST') {
    $settings = season_validate($data);
    home_save(SEASON_SETTING,$settings);
} else $settings=season_read();
respond(['settings'=>$settings,'presets'=>array_values(season_presets()),'season'=>season_public($settings),'calendar'=>season_calendar($settings)]);
