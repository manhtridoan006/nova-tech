<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once __DIR__.'/trang-chu.php';
require_once __DIR__.'/lich-am-vn.php';

const SEASON_SETTING = 'season_v19';
function season_presets(): array {
    static $presets;
    return $presets ??= json_decode(file_get_contents(STORE_ROOT.'/config/mua-su-kien.json'), true, 512, JSON_THROW_ON_ERROR);
}
function season_defaults(): array {
    return ['enabled'=>true,'theme'=>'default','mode'=>'annual','start'=>'','end'=>'','particles'=>true,'density'=>24,'speed'=>1,'message'=>'','annual_disabled'=>[]];
}
function season_validate(array $input): array {
    $theme = $input['theme'] ?? '';
    if (!is_string($theme) || !isset(season_presets()[$theme])) fail('Chủ đề không hợp lệ.');
    $mode = $input['mode'] ?? '';
    if (!in_array($mode,['annual','manual','scheduled'],true)) fail('Chế độ không hợp lệ.');
    $start = ''; $end = '';
    if ($mode === 'scheduled') {
        $start = home_time($input,'start','Bắt đầu');
        $end = home_time($input,'end','Kết thúc');
        if ($end <= $start) fail('Thời gian kết thúc phải sau thời gian bắt đầu.');
        $start = str_replace(' ','T',substr($start,0,16));
        $end = str_replace(' ','T',substr($end,0,16));
    }
    $speed = $input['speed'] ?? null;
    if (!is_numeric($speed) || !is_finite((float)$speed) || (float)$speed < .5 || (float)$speed > 2) fail('Tốc độ phải từ 0,5 đến 2.');
    $disabled=$input['annual_disabled']??[];
    if(!is_array($disabled)||!array_is_list($disabled)||count($disabled)>count(season_holidays()))fail('Danh sách sự kiện tự động không hợp lệ.');
    $validIds=array_column(season_holidays(),'id');
    foreach($disabled as $id)if(!is_string($id)||!in_array($id,$validIds,true))fail('Sự kiện tự động không hợp lệ.');
    return [
        'annual_disabled'=>array_values(array_unique($disabled)),
        'enabled'=>home_flag($input['enabled']??false), 'theme'=>$theme, 'mode'=>$mode,
        'start'=>$start,'end'=>$end,'particles'=>home_flag($input['particles']??false),
        'density'=>int_field($input['density']??null, 8, 40, 'Mật độ'), 'speed'=>(float)$speed,
        'message'=>text_field($input,'message','Thông báo',180,true),
    ];
}
function season_holidays(): array {
    static $items;
    return $items ??= json_decode(file_get_contents(STORE_ROOT.'/config/lich-su-kien.json'),true,512,JSON_THROW_ON_ERROR);
}
// One date in the Gregorian year, including non-leap lunar months only.
function season_holiday_date(array $event,int $year): ?DateTimeImmutable {
    if($event['calendar']==='lunar')return vn_lunar_solar_date($year,$event['month'],$event['day']);
    return new DateTimeImmutable(sprintf('%04d-%02d-%02d 00:00:00',$year,$event['month'],$event['day']),new DateTimeZone('Asia/Ho_Chi_Minh'));
}
function season_calendar(array $settings,?int $now=null): array {
    $now??=time();
    $today=(new DateTimeImmutable('@'.$now))->setTimezone(new DateTimeZone('Asia/Ho_Chi_Minh'))->setTime(0,0);
    $year=(int)$today->format('Y');
    $records=[];
    foreach(season_holidays() as $event){
        $date=season_holiday_date($event,$year);
        if(!$date||$date<$today)$date=season_holiday_date($event,$year+1);
        $records[]=$event+[
            'label'=>season_presets()[$event['id']]['label'],
            'emoji'=>season_presets()[$event['id']]['emoji'],
            'icon'=>season_presets()[$event['id']]['icon']??null,
            'enabled'=>!in_array($event['id'],$settings['annual_disabled'],true),
            'next_date'=>$date?$date->format('Y-m-d'):null,
            'start_timestamp'=>$date?$date->getTimestamp():null,
            'end_timestamp'=>$date?$date->modify('+1 day')->getTimestamp():null,
        ];
    }
    usort($records,fn($a,$b)=>($a['start_timestamp']??PHP_INT_MAX)<=>($b['start_timestamp']??PHP_INT_MAX));
    return $records;
}
function season_read(): array {
    try {
        $saved=home_get(SEASON_SETTING,[]);
        if($saved)return season_validate($saved);
        // Giữ override đang bật từ V15–V18; cấu hình cũ tắt/chưa lưu chuyển sang tự động V19.
        $old=home_get('season_v15',[]);
        if($old){
            $legacy=season_validate($old);
            if($legacy['enabled']&&$legacy['theme']!=='default'&&($legacy['mode']!=='scheduled'||(new DateTimeImmutable($legacy['end'],new DateTimeZone('Asia/Ho_Chi_Minh')))->getTimestamp()>time()))return $legacy;
            return array_replace(season_defaults(),array_intersect_key($legacy,array_flip(['particles','density','speed'])));
        }
        return season_defaults();
    } catch (ApiError $e) { return season_defaults(); }
}
function season_public(array $settings, ?int $now = null): array {
    $now ??= time();
    $active = $settings['enabled'] && $settings['theme'] !== 'default';
    $theme=$settings['theme'];
    $boundary = null;
    $next=null;
    if($settings['enabled']&&$settings['mode']==='annual'){
        $active=false;
        foreach(season_calendar($settings,$now) as $event){
            if(!$event['enabled']||$event['start_timestamp']===null)continue;
            if($event['start_timestamp']<=$now&&$now<$event['end_timestamp']&&!$active){
                $active=true;$theme=$event['id'];$boundary=$event['end_timestamp'];
            }elseif($event['start_timestamp']>$now&&$next===null){
                $next=['id'=>$event['id'],'label'=>$event['label'],'date'=>$event['next_date']];
                if($boundary===null)$boundary=$event['start_timestamp'];
            }
        }
    } elseif ($active && $settings['mode'] === 'scheduled') {
        $tz = new DateTimeZone('Asia/Ho_Chi_Minh');
        $start = (new DateTimeImmutable($settings['start'], $tz))->getTimestamp();
        $end = (new DateTimeImmutable($settings['end'], $tz))->getTimestamp();
        $active = $now >= $start && $now < $end;
        $boundary = $now < $start ? $start : ($now < $end ? $end : null);
    }
    return [
        'active'=>$active,
        'mode'=>$settings['mode'],
        'theme'=>$active ? season_presets()[$theme] : null,
        'particles'=>$active && $settings['particles'], 'density'=>$settings['density'], 'speed'=>$settings['speed'],
        'message'=>$active && $settings['mode']!=='annual' ? $settings['message'] : '',
        'next_event'=>$next,
        'next_change_seconds'=>$boundary===null?null:max(1,$boundary-$now),
    ];
}
