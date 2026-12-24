<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/panel.php';
panel_response('admin', $method === 'POST' ? $data : null);
