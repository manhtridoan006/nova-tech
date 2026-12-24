<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function production_mode(): bool { return getenv('STORE_MODE') === 'production'; }
function secure_transport(): bool {
    // Không tin X-Forwarded-Proto từ Internet. Proxy tin cậy phải cấu hình HTTPS trong FastCGI.
    return !empty($_SERVER['HTTPS']) &&strtolower((string)$_SERVER['HTTPS']) !== 'off';
}
function security_headers(bool $html=false): void {
    ini_set('display_errors','0');
    ini_set('log_errors','1');
    header_remove('X-Powered-By');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    header('Cross-Origin-Resource-Policy: same-origin');
    header($html
        ? "Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
        : "Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'; sandbox");
    header('Cache-Control: no-store, private');
    if(production_mode() && secure_transport()) header('Strict-Transport-Security: max-age=31536000');
    if(production_mode() && !secure_transport()){
        http_response_code(400);
        header('Content-Type: application/json; charset=UTF-8');
        echo '{"error":"Máy chủ production yêu cầu HTTPS."}';
        exit;
    }
}
function auth_clear(): void {
    $_SESSION=[];
    session_regenerate_id(true);
    $_SESSION['csrf']=bin2hex(random_bytes(32));
}
function auth_clock(): void {
    $_SESSION['auth_started_at']=$_SESSION['auth_last_seen']=time();
}
function auth_rate_schema(): void {
    static $ready=false;
    if($ready)return;
    if(!sql("SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='store_auth_limits'")->fetchColumn()){
        db()->exec(file_get_contents(STORE_ROOT.'/database/nang_cap_v17.sql'));
    }
    $ready=true;
}
// Dùng MySQL chung giữa các PHP worker/máy chủ. Không phụ thuộc nút chống DDoS.
// Chỉ lưu hash định danh; thời hạn cố định, không kéo dài vì request bị từ chối.
function auth_rate(string $purpose,string $email,int $accountLimit,int $ipLimit,int $seconds=600): void {
    auth_rate_schema();
    $keys=[
        hash('sha256',$purpose.':account:'.strtolower($email))=>$accountLimit,
        hash('sha256',$purpose.':ip:'.($_SERVER['REMOTE_ADDR']??'unknown'))=>$ipLimit,
    ];
    ksort($keys);
    // Giới hạn tăng trưởng bảng, dọn các hàng hết hạn theo index.
    sql('DELETE FROM store_auth_limits WHERE expires_at <= NOW() LIMIT 200');
    $pdo=db();
    $pdo->beginTransaction();
    try {
        foreach($keys as $key=>$limit){
            sql('INSERT IGNORE INTO store_auth_limits(key_hash,attempts,expires_at) VALUES (?,0,DATE_ADD(NOW(),INTERVAL ? SECOND))',[$key,$seconds]);
            $row=sql('SELECT attempts,UNIX_TIMESTAMP(expires_at)-UNIX_TIMESTAMP(NOW()) AS remaining FROM store_auth_limits WHERE key_hash=? FOR UPDATE',[$key])->fetch();
            if(!$row)throw new RuntimeException('Authentication rate row missing');
            if((int)$row['remaining']<=0){
                sql('UPDATE store_auth_limits SET attempts=1,expires_at=DATE_ADD(NOW(),INTERVAL ? SECOND) WHERE key_hash=?',[$seconds,$key]);
            }else{
                if((int)$row['attempts'] >= $limit){
                    $pdo->rollBack();
                    header('Retry-After: '.max(1,(int)$row['remaining']));
                    error_log('[store-security] rate_limit action='.$purpose);
                    fail('Quá nhiều lần thử. Vui lòng thử lại sau.',429);
                }
                sql('UPDATE store_auth_limits SET attempts=attempts+1 WHERE key_hash=?',[$key]);
            }
        }
        $pdo->commit();
    }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
}
function auth_rate_success(string $purpose,string $email): void {
    sql('DELETE FROM store_auth_limits WHERE key_hash=?',[hash('sha256',$purpose.':account:'.strtolower($email))]);
}
