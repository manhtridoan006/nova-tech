<?php
if(PHP_SAPI!=='cli-server') {http_response_code(404);exit;}
if(getenv('STORE_MODE')==='production'){http_response_code(503);exit('Use a production server.');}
$root=dirname(__DIR__);
$path=rawurldecode(parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH)??'');
if($path==='/')$path='/index.html';
if(preg_match('~^/([a-zA-Z0-9-]+\.html)$~D',$path,$m)){
    $_GET['_store_page']=$m[1];
    require $root.'/page.php';return true;
}
if(in_array($path,['/api.php','/payment-notify.php','/page.php'],true)){require $root.$path;return true;}
$allowed=!preg_match('~(^|/)\.|\\\\~',$path) && (
 preg_match('~^/assets/music/[a-zA-Z0-9_-]{1,80}\.(mp3|ogg)$~D',$path) ||
 preg_match('~^/(admin|khach-hang|dung-chung|config)/.+\.(js|css)$~iD',$path) ||
 (preg_match('~^/assets/.+\.(jpg|jpeg|jfif|png|webp|gif|svg|mp4|mov|webm|woff2)$~iD',$path) &&
 !preg_match('~\.(php[0-9]*|phtml|phar|cgi|pl|py|asp[x]?|jsp|shtml|html?|js|mjs|css)(\.|$)~i',$path))
);
$real=realpath($root.$path);
if(!$allowed||!$real||!is_file($real)||!str_starts_with($real,$root.DIRECTORY_SEPARATOR)){http_response_code(404);exit;}
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: strict-origin-when-cross-origin');
header("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
$types=['html'=>'text/html; charset=UTF-8','js'=>'text/javascript; charset=UTF-8','css'=>'text/css; charset=UTF-8','jpg'=>'image/jpeg','jpeg'=>'image/jpeg','jfif'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp','gif'=>'image/gif','svg'=>'image/svg+xml','mp4'=>'video/mp4','mov'=>'video/quicktime','webm'=>'video/webm','woff2'=>'font/woff2','mp3'=>'audio/mpeg','ogg'=>'audio/ogg'];
header('Content-Type: '.$types[strtolower(pathinfo($real,PATHINFO_EXTENSION))]);
header('Cache-Control: public, max-age=3600, must-revalidate');
$mtime=filemtime($real);$etag='"'.dechex($mtime).'-'.dechex(filesize($real)).'"';
header('ETag: '.$etag);header('Last-Modified: '.gmdate('D, d M Y H:i:s',$mtime).' GMT');
if(($_SERVER['HTTP_IF_NONE_MATCH']??'')===$etag){http_response_code(304);return true;}
// Local development: support single audio byte range for restoring position.
// Apache/Nginx/Caddy/IIS already serve static audio ranges natively.
$size=filesize($real);
if(preg_match('~\.(mp3|ogg)$~iD',$real)){
    header('Accept-Ranges: bytes');
    $range=$_SERVER['HTTP_RANGE']??'';
    if($range!==''&&(!isset($_SERVER['HTTP_IF_RANGE'])||$_SERVER['HTTP_IF_RANGE']===$etag)){
        $ok=preg_match('/^bytes=(\d*)-(\d*)$/D',$range,$m)&&($m[1]!==''||$m[2]!=='')&&$size>0;
        if($ok){
            if($m[1]===''){$start=max(0,$size-(int)$m[2]);$end=$size-1;}
            else{$start=(int)$m[1];$end=$m[2]===''?$size-1:min($size-1,(int)$m[2]);}
            $ok=$start<$size&&$end>=$start;
        }
        if(!$ok){http_response_code(416);header('Content-Range: bytes */'.$size);return true;}
        http_response_code(206);
        header('Content-Range: bytes '.$start.'-'.$end.'/'.$size);
        $remaining=$end-$start+1;
        header('Content-Length: '.$remaining);
        if($_SERVER['REQUEST_METHOD']!=='HEAD'){
            $stream=fopen($real,'rb');fseek($stream,$start);
            while($remaining>0&&!feof($stream)){
                $chunk=fread($stream,min(65536,$remaining));if($chunk===false||$chunk==='')break;
                echo $chunk;$remaining-=strlen($chunk);
            }
            fclose($stream);
        }
        return true;
    }
}
header('Content-Length: '.$size);
if($_SERVER['REQUEST_METHOD']!=='HEAD')readfile($real);
return true;
