<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// Giới hạn API trước session_start() và trước SQL. Không phụ thuộc cơ sở dữ liệu.
const GUARD_SHARDS = 64;
const GUARD_IPS_PER_SHARD = 128;
const GUARD_MAX_BYTES = 131072;
final class GuardStorageError extends RuntimeException {
    public bool $busy;
    public function __construct(bool $busy = false) {
        parent::__construct($busy ? 'Bộ đếm đang bận.' : 'Không đọc/ghi được kho bảo vệ.');
        $this->busy = $busy;
    }
}
function guard_config(): array {
    static $config;
    return $config ??= require STORE_ROOT . '/config/bao-ve.php';
}
function guard_normal_path(string $path): string {
    $path = rtrim(str_replace('\\','/',$path),'/');
    return DIRECTORY_SEPARATOR==='\\' ? strtolower($path) : $path;
}
function guard_within(string $candidate,string $root): bool {
    $p=guard_normal_path($candidate);$r=guard_normal_path($root);
    return $p===$r || str_starts_with($p,$r.'/');
}
function guard_directory(): string {
    static $directory;
    if ($directory!==null) return $directory;
    $root=realpath(STORE_ROOT);
    $document=realpath($_SERVER['DOCUMENT_ROOT'] ?? STORE_ROOT) ?: $root;
    if (!$root || !$document) throw new GuardStorageError();
    $dir=guard_config()['storage_directory'];
    if ($dir===null) $dir=dirname($document).'/store-guard-data/'.substr(hash('sha256',guard_normal_path($root)),0,24);
    if (!is_string($dir) || $dir==='') throw new GuardStorageError();
    $normalized=guard_normal_path($dir);
    if ((!str_starts_with($normalized,'/')&&!preg_match('~^[a-z]:/~i',$normalized)) ||
        guard_within($dir,$document) || guard_within($dir,$root)) throw new GuardStorageError();
    if (!is_dir($dir) && !@mkdir($dir,0700,true) && !is_dir($dir)) throw new GuardStorageError();
    $path=realpath($dir);
    if (!$path || guard_within($path,$document) || guard_within($path,$root) || !is_writable($path)) throw new GuardStorageError();
    return $directory=$path;
}
// Cố định số file; khóa ngắn, không chờ vô hạn khi nhiều request đồng thời.
function guard_lock(string $name,bool $write,callable $task) {
    $path=guard_directory().DIRECTORY_SEPARATOR.$name;
    if (is_link($path)) throw new GuardStorageError();
    $handle=@fopen($path,$write?'c+b':'rb');
    if (!$handle) throw new GuardStorageError();
    $locked=false;
    try {
        for ($i=0;$i<5;$i++) {
            if (@flock($handle,($write?LOCK_EX:LOCK_SH)|LOCK_NB)) {$locked=true;break;}
            if ($i<4) usleep(1000);
        }
        if (!$locked) throw new GuardStorageError(true);
        return $task($handle);
    } finally {
        if ($locked) flock($handle,LOCK_UN);
        fclose($handle);
    }
}
function guard_read($handle): array {
    rewind($handle);
    $raw=stream_get_contents($handle,GUARD_MAX_BYTES+1);
    if ($raw===false || strlen($raw)>GUARD_MAX_BYTES) throw new GuardStorageError();
    if ($raw==='') return [];
    try { $data=json_decode($raw,true,32,JSON_THROW_ON_ERROR); }
    catch (JsonException $e) { throw new GuardStorageError(); }
    if (!is_array($data)) throw new GuardStorageError();
    return $data;
}
function guard_write($handle,array $data): void {
    $raw=json_encode($data,JSON_THROW_ON_ERROR);
    if (strlen($raw)>GUARD_MAX_BYTES || !rewind($handle) || !ftruncate($handle,0) ||
        fwrite($handle,$raw)!==strlen($raw) || !fflush($handle)) throw new GuardStorageError();
}
function guard_valid_settings(array $data): bool {
    return in_array($data['mode']??null,['enforce','monitor','off'],true)
        && is_int($data['per_ip']??null) && $data['per_ip']>=60 && $data['per_ip']<=10000
        && is_int($data['auth']??null) && $data['auth']>=3 && $data['auth']<=120
        && is_int($data['write']??null) && $data['write']>=15 && $data['write']<=5000
        && is_int($data['global']??null) && ($data['global']===0 || ($data['global']>=120 && $data['global']<=100000));
}
function guard_settings(): array {
    $defaults=guard_config()['defaults'];
    $path=guard_directory().'/settings.json';
    if (!file_exists($path)) return $defaults;
    $saved=guard_lock('settings.json',false,fn($handle)=>guard_read($handle));
    if (!guard_valid_settings($saved)) throw new GuardStorageError();
    return $saved;
}
function guard_save_settings(array $settings): void {
    if (!guard_valid_settings($settings)) throw new InvalidArgumentException('Cấu hình giới hạn không hợp lệ.');
    guard_lock('settings.json',true,function($handle) use($settings) {guard_write($handle,$settings);});
}
function guard_ip_key(string $address): string {
    // Chỉ tin REMOTE_ADDR từ web server. Không tin X-Forwarded-For, CF-Connecting-IP do client gửi.
    $packed=@inet_pton($address);
    if ($packed===false) return hash('sha256','unknown');
    if (strlen($packed)===16 && substr($packed,0,12)==="\0\0\0\0\0\0\0\0\0\0\xff\xff") $packed=substr($packed,12);
    elseif (strlen($packed)===16) $packed=substr($packed,0,8); // nhóm IPv6 /64
    return hash('sha256',$packed);
}
function guard_shard(string $key): string {
    return sprintf('ip-%02d.json',hexdec(substr($key,0,2))%GUARD_SHARDS);
}
function guard_category(string $method,$action): string {
    if ($method!=='POST') return 'read';
    if (in_array($action,['login','register','reset-request','reset-verify'],true)) return 'auth';
    // Video đổi trả theo khối thích ứng, vẫn tính vào giới hạn tổng/IP.
    if ($action==='return-part') return 'upload';
    return 'write';
}
function guard_minute(): int {return intdiv(time(),60);}
function guard_retry_after(int $minute): int {return max(1,min(60,($minute+1)*60-time()));}
function guard_fresh(int $minute): array {
    return ['minute'=>$minute,'requests'=>0,'blocked'=>0,'observed'=>0,'capacity'=>0,'ips'=>[]];
}
function guard_inc(array &$data,string $key): void {$data[$key]=min(1000000000,(int)($data[$key]??0)+1);}

function guard_check_ip(array $settings,string $key,string $category,int $minute): string {
    return guard_lock(guard_shard($key),true,function($handle)use($settings,$key,$category,$minute) {
        $data=guard_read($handle);
        if (($data['minute']??null)!==$minute) $data=guard_fresh($minute);
        if (!is_array($data['ips']??null) || count($data['ips'])>GUARD_IPS_PER_SHARD) throw new GuardStorageError();
        guard_inc($data,'requests');
        $reason='';
        if (!isset($data['ips'][$key]) && count($data['ips'])>=GUARD_IPS_PER_SHARD) {
            guard_inc($data,'capacity');$reason='capacity';
        } else {
            $count=$data['ips'][$key]??['total'=>0,'auth'=>0,'write'=>0];
            if (!is_array($count)) throw new GuardStorageError();
            guard_inc($count,'total');
            if ($category==='auth'||$category==='write') guard_inc($count,$category);
            if ($count['total']>$settings['per_ip']) $reason='per_ip';
            elseif ($category==='auth' && $count['auth']>$settings['auth']) $reason='auth';
            elseif ($category==='write' && $count['write']>$settings['write']) $reason='write';
            $data['ips'][$key]=$count;
        }
        if ($reason!=='') guard_inc($data,$settings['mode']==='enforce'?'blocked':'observed');
        guard_write($handle,$data);
        return $reason;
    });
}
// Tùy chọn trần toàn máy chủ, chỉ tính các yêu cầu chưa vượt ngưỡng IP.
function guard_check_global(array $settings,int $minute): bool {
    return guard_lock('global.json',true,function($handle)use($settings,$minute) {
        $data=guard_read($handle);
        if (($data['minute']??null)!==$minute) $data=guard_fresh($minute);
        guard_inc($data,'requests');
        $over=$data['requests']>$settings['global'];
        if ($over) guard_inc($data,$settings['mode']==='enforce'?'blocked':'observed');
        guard_write($handle,$data);return $over;
    });
}
function guard_reject(string $reason,int $retry,int $status=429): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=UTF-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    header('Retry-After: '.max(1,$retry));
    echo json_encode(['error'=>'Lưu lượng truy cập đang vượt giới hạn. Vui lòng thử lại sau '.$retry.' giây.',
        'guard_limited'=>true,'retry_after'=>$retry],JSON_UNESCAPED_UNICODE);
    exit;
}
function guard_enter(): void {
    try {
        if (guard_config()['force_off']) return;
        $settings=guard_settings();
    }
    catch (Throwable $e) {return;} // lỗi kho: ưu tiên giữ web hoạt động; Admin hiển thị lỗi.
    if ($settings['mode']==='off') return;
    try {
        $minute=guard_minute();
        $key=guard_ip_key((string)($_SERVER['REMOTE_ADDR']??''));
        $category=guard_category((string)($_SERVER['REQUEST_METHOD']??'GET'),$_GET['action']??null);
        $reason=guard_check_ip($settings,$key,$category,$minute);
        if ($reason==='' && $settings['global']>0 && guard_check_global($settings,$minute)) $reason='global';
        if ($reason!=='' && $settings['mode']==='enforce') guard_reject($reason,guard_retry_after($minute),$reason==='capacity'?503:429);
    } catch (GuardStorageError $e) {
        // Khi quá nhiều yêu cầu tranh khóa, không để tiếp tục vào DB. Lỗi đĩa thực sự
        // thì giữ web chạy; báo tình trạng tại màn hình Admin.
        if ($e->busy && $settings['mode']==='enforce') guard_reject('busy',1,503);
    } catch (Throwable $e) { /* Fail-open khi dữ liệu/kho lỗi bất thường. */ }
}
function guard_statistics(): array {
    $summary=['minute'=>guard_minute(),'requests'=>0,'blocked'=>0,'observed'=>0,'capacity'=>0,'clients'=>0,'partial'=>false,'error'=>false];
    for ($i=0;$i<=GUARD_SHARDS;$i++) {
        $global=$i===GUARD_SHARDS;
        $name=$global?'global.json':sprintf('ip-%02d.json',$i);
        try {
            if (!file_exists(guard_directory().'/'.$name)) continue;
            $row=guard_lock($name,false,fn($handle)=>guard_read($handle));
            if (($row['minute']??null)!==$summary['minute']) continue;
            foreach (['requests','blocked','observed','capacity'] as $field) {
                if ($global && in_array($field,['requests','capacity'],true)) continue;
                $summary[$field]+=(int)($row[$field]??0);
            }
            if (!$global && is_array($row['ips']??null)) $summary['clients']+=count($row['ips']);
        } catch (GuardStorageError $e) {
            $summary['partial']=true;
            if (!$e->busy) $summary['error']=true;
        }
    }
    return $summary;
}
