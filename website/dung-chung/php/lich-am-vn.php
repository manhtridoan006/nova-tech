<?php
declare(strict_types=1);
defined('STORE_API') || exit;
// Lịch âm Việt Nam: tháng bắt đầu ở ngày sóc UTC+7; Đông chí ở tháng 11.
// Tính gần đúng theo các công thức thiên văn Meeus, kiểm thử các mốc 2020–2099.
// Quy tắc tháng nhuận: tháng đầu tiên không có trung khí giữa hai tháng 11.
function vn_jdn(int $day,int $month,int $year): int {
    $a=intdiv(14-$month,12); $y=$year+4800-$a; $m=$month+12*$a-3;
    return $day+intdiv(153*$m+2,5)+365*$y+intdiv($y,4)-intdiv($y,100)+intdiv($y,400)-32045;
}
function vn_sin(float $degree): float {return sin(deg2rad($degree));}
function vn_new_moon(int $k): int {
    $t=$k/1236.85; $t2=$t*$t; $t3=$t2*$t;
    $jd=2415020.75933+29.53058868*$k+0.0001178*$t2-0.000000155*$t3
       +0.00033*vn_sin(166.56+132.87*$t-0.009173*$t2);
    $m=359.2242+29.10535608*$k-0.0000333*$t2-0.00000347*$t3;
    $mp=306.0253+385.81691806*$k+0.0107306*$t2+0.00001236*$t3;
    $f=21.2964+390.67050646*$k-0.0016528*$t2-0.00000239*$t3;
    $correction=(0.1734-0.000393*$t)*vn_sin($m)+0.0021*vn_sin(2*$m)
       -0.4068*vn_sin($mp)+0.0161*vn_sin(2*$mp)-0.0004*vn_sin(3*$mp)
       +0.0104*vn_sin(2*$f)-0.0051*vn_sin($m+$mp)-0.0074*vn_sin($m-$mp)
       +0.0004*vn_sin(2*$f+$m)-0.0004*vn_sin(2*$f-$m)
       -0.0006*vn_sin(2*$f+$mp)+0.0010*vn_sin(2*$f-$mp)+0.0005*vn_sin(2*$mp+$m);
    $delta=$t < -11 ? 0.001+0.000839*$t+0.0002261*$t2-0.00000845*$t3-0.000000081*$t*$t3 : -0.000278+0.000265*$t+0.000262*$t2;
    return (int)floor($jd+$correction-$delta+0.5+7/24);
}
function vn_solar_sector(int $day): int {
    $t=($day-0.5-7/24-2451545.0)/36525; $t2=$t*$t;
    $m=357.52910+35999.05030*$t-0.0001559*$t2-0.00000048*$t*$t2;
    $l=280.46645+36000.76983*$t+0.0003032*$t2;
    $center=(1.914600-0.004817*$t-0.000014*$t2)*vn_sin($m)
       +(0.019993-0.000101*$t)*vn_sin(2*$m)+0.000290*vn_sin(3*$m);
    $angle=fmod($l+$center,360.0);if($angle<0)$angle+=360.0;
    return (int)floor($angle/30);
}
function vn_month11(int $year): array {
    $k=(int)floor((vn_jdn(31,12,$year)-2415021.076998695)/29.530588853);
    $start=vn_new_moon($k);
    if(vn_solar_sector($start)>=9)$start=vn_new_moon(--$k);
    return [$k,$start];
}
// Các ngày lễ tháng 1,3,7,8 đều nằm trong khoảng giữa hai tháng 11 này.
function vn_lunar_solar_date(int $year,int $month,int $day): ?DateTimeImmutable {
    if($year<2020||$year>2099||$month<1||$month>10||$day<1||$day>30)return null;
    static $months=[];
    if(!isset($months[$year])){
        [$first,$firstDay]=vn_month11($year-1);
        [$last,$lastDay]=vn_month11($year);
        $count=$last-$first;
        if(!in_array($count,[12,13],true))return null;
        $number=11; $leapUsed=false; $mapped=[];
        for($i=0;$i<$count;$i++){
            $start=vn_new_moon($first+$i);$end=vn_new_moon($first+$i+1);
            $leap=$i>0&&$count===13&&!$leapUsed&&vn_solar_sector($start)===vn_solar_sector($end);
            if($leap)$leapUsed=true;
            elseif($i>0)$number=$number%12+1;
            if(!$leap&&$number<=10)$mapped[$number]=[$start,$end];
        }
        $months[$year]=$mapped;
    }
    $range=$months[$year][$month]??null;
    if(!$range||$range[0]+$day-1 >= $range[1])return null;
    $epoch=new DateTimeImmutable('1970-01-01',new DateTimeZone('Asia/Ho_Chi_Minh'));
    return $epoch->modify(($range[0]+$day-1-2440588).' days');
}
