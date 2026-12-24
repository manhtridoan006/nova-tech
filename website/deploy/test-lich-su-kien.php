<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli') {http_response_code(404);exit;}
define('STORE_ROOT',dirname(__DIR__));
define('STORE_API',true);
require STORE_ROOT.'/dung-chung/php/phan-hoi.php';
require STORE_ROOT.'/dung-chung/php/du-lieu.php';
require STORE_ROOT.'/dung-chung/php/mua-su-kien.php';
function check($condition,$message){if(!$condition)throw new RuntimeException($message);}
function at(string $date): int {return (new DateTimeImmutable($date,new DateTimeZone('Asia/Ho_Chi_Minh')))->getTimestamp();}
$reference=[
 2027=>['2027-02-06','2027-04-16','2027-08-16','2027-09-15'],
 2028=>['2028-01-26','2028-04-04','2028-09-03','2028-10-03'],
 2029=>['2029-02-13','2029-04-23','2029-08-24','2029-09-22'],
 2030=>['2030-02-02','2030-04-12','2030-08-13','2030-09-12'],
 2031=>['2031-01-23','2031-04-01','2031-09-01','2031-10-01'],
];
foreach($reference as $year=>$dates){
 foreach([[1,1],[3,10],[7,15],[8,15]] as $i=>[$month,$day])
 check(vn_lunar_solar_date($year,$month,$day)?->format('Y-m-d')===$dates[$i],"lunar mismatch $year/$month/$day");
}
check(vn_lunar_solar_date(2025,7,15)->format('Y-m-d')==='2025-09-06','leap month case');
check(count(season_presets())===24,'24 presets');
check(count(season_holidays())===18,'18 holidays');
$settings=season_validate(season_defaults());
foreach(range(2020,2099) as $year){
 foreach(season_holidays() as $event){
  $day=season_holiday_date($event,$year);
  check($day!==null,'missing date '.$year.' '.$event['id']);
  $t=$day->getTimestamp();
  $state=season_public($settings,$t);
  check($state['active'],'not active at midnight '.$year.' '.$event['id']);
  check($state['next_change_seconds']===86400,'incorrect duration');
  $end=season_public($settings,$t+86400);
  check(!$end['active']||$end['theme']['id']!==$state['theme']['id'],'not expired');
 }
}
check(season_public($settings,at('2027-02-06 00:00:00'))['theme']['id']==='tet','tet');
check(season_public($settings,at('2027-04-16 12:00:00'))['theme']['id']==='hung-kings','hung kings');
check(!season_public($settings,at('2027-02-05 23:59:59'))['active'],'before event');
check(!season_public($settings,at('2027-02-07 00:00:00'))['active'],'after tet');
$disabled=$settings;$disabled['annual_disabled']=['tet'];check(!season_public($disabled,at('2027-02-06'))['active'],'disable individual');
$disabled['annual_disabled']=array_column(season_holidays(),'id');check(!season_public($disabled,at('2027-02-06'))['active'],'disable all');
$off=$settings;$off['enabled']=false;check(!season_public($off,at('2027-02-06'))['active'],'master off');
$manual=$settings;$manual['mode']='manual';$manual['theme']='noel';$manual['message']='Test';check(season_public($manual,at('2027-02-06'))['theme']['id']==='noel','manual override');
$scheduled=$manual;$scheduled['mode']='scheduled';$scheduled['start']='2027-02-06T10:00';$scheduled['end']='2027-02-06T12:00';
check(!season_public($scheduled,at('2027-02-06 09:59:59'))['active'],'scheduled before');
check(season_public($scheduled,at('2027-02-06 10:00:00'))['active'],'scheduled in');
check(!season_public($scheduled,at('2027-02-06 12:00:00'))['active'],'scheduled after');
try{season_validate(array_replace($settings,['annual_disabled'=>['invalid']]));throw new RuntimeException('invalid input accepted');}catch(ApiError $e){}
echo "PASS: 20 reference lunar dates, leap month, 18 holidays x 80 years, midnight/end, manual, schedule, disable, input validation\n";
$flagIds=['party','reunification','august-revolution','national-day','army-day'];
$flagPath='assets/brand/co-viet-nam.png';
check(is_file(STORE_ROOT.'/'.$flagPath),'missing flag asset');
foreach(season_calendar($settings,at('2027-01-01')) as $event){
 if(in_array($event['id'],$flagIds,true)){
  check($event['icon']===$flagPath,'calendar flag '.$event['id']);
  $public=season_public($settings,$event['start_timestamp']);
  check($public['theme']['icon']===$flagPath,'public flag '.$event['id']);
  check(in_array('🇻🇳',$public['theme']['particles']['symbols'],true),'flag particle '.$event['id']);
 }
}
echo "PASS: five patriotic events expose national flag asset in calendar and public theme\n";
