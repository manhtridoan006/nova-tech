<?php
declare(strict_types=1);
defined('STORE_API') || exit;
require_once STORE_ROOT . '/dung-chung/php/trang-chu.php';

const CONTACT_SETTING = 'contact_channels_v1';
function contact_channels(): array {
    static $channels;
    return $channels ??= require STORE_ROOT . '/config/lien-he.php';
}
function contact_valid_url(string $url, array $channel): bool {
    if ($url === '' || strlen($url) > 2048 || preg_match('/[\x00-\x20\x7f\\\\]/', $url)) return false;
    if (!filter_var($url, FILTER_VALIDATE_URL)) return false;
    $parts = parse_url($url);
    return is_array($parts)
        && strtolower($parts['scheme'] ?? '') === 'https'
        && in_array(strtolower($parts['host'] ?? ''), $channel['hosts'], true)
        && !isset($parts['user']) && !isset($parts['pass'])
        && (!isset($parts['port']) || $parts['port'] === 443)
        && (trim($parts['path'] ?? '', '/') !== '');
}
function contact_read(): array {
    $saved = home_get(CONTACT_SETTING, []);
    $result = [];
    foreach (contact_channels() as $id => $channel) {
        $record = $saved[$id] ?? [];
        $url = is_array($record) && is_string($record['url'] ?? null) ? $record['url'] : '';
        if (!contact_valid_url($url, $channel)) $url = '';
        $result[$id] = ['url'=>$url, 'enabled'=>$url !== '' && ($record['enabled'] ?? false) === true];
    }
    return $result;
}
function contact_save(array $input): array {
    $result = [];
    foreach (contact_channels() as $id => $channel) {
        $label = $channel['label'];
        $url = text_field($input, $id.'_url', 'Đường dẫn '.$label, 2048, true);
        $enabled = home_flag($input[$id.'_enabled'] ?? '0');
        if ($url !== '' && !contact_valid_url($url, $channel)) {
            fail('Đường dẫn '.$label.' phải là URL HTTPS của đúng nền tảng, dẫn đến tài khoản hoặc trang liên hệ.');
        }
        if ($enabled && $url === '') fail('Nhập đường dẫn '.$label.' trước khi bật hiển thị.');
        $result[$id] = ['url'=>$url, 'enabled'=>$enabled];
    }
    home_save(CONTACT_SETTING, $result);
    return $result;
}
function contact_public(): array {
    $result = [];
    foreach (contact_read() as $id => $record) {
        if ($record['enabled']) $result[] = ['id'=>$id, 'url'=>$record['url']];
    }
    return $result;
}
