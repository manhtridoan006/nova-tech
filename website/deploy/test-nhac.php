<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
define('STORE_ROOT',dirname(__DIR__));
define('STORE_API',true);
require STORE_ROOT.'/dung-chung/php/phan-hoi.php';
require STORE_ROOT.'/dung-chung/php/du-lieu.php';
require STORE_ROOT.'/dung-chung/php/nhac.php';
function checkMusic($ok,$message){if(!$ok)throw new RuntimeException($message);}
$settings=music_defaults();
checkMusic(music_file('demo-minh-thong.mp3'),'demo missing');
checkMusic(!music_file('../config/database.php'),'traversal');
checkMusic(!music_file('evil.php.mp3'),'double extension');
checkMusic(music_validate($settings)===$settings,'valid defaults');
$bad=[array_replace($settings,['volume'=>101]),array_replace($settings,['tracks'=>[$settings['tracks'][0],$settings['tracks'][0]]]),array_replace($settings,['enabled'=>true,'tracks'=>[]]),array_replace($settings,['tracks'=>[['title'=>'x','file'=>'../config/database.php']]])];
foreach($bad as $v){try{music_validate($v);throw new RuntimeException('Invalid accepted');}catch(ApiError $e){}}
echo "PASS: music file allowlist, playlist, volume, duplicates, enable validation\n";
