<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT.'/dung-chung/php/thuong-hieu.php';

switch ($action) {
    case 'branding':
        respond(['branding' => branding_info()]);
        break;

    case 'shop-logo':
        branding_schema();
        $photo = sql('SELECT logo, logo_type FROM store_branding WHERE id = 1')->fetch();
        if (!$photo || !$photo['logo'] || !in_array($photo['logo_type'],['image/jpeg','image/png','image/webp','image/svg+xml'],true)) {
            fail('Chưa đặt logo shop.', 404);
        }
        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        header('Content-Type: ' . $photo['logo_type']);
        header('X-Content-Type-Options: nosniff');
        header('Cross-Origin-Resource-Policy: same-origin');
        header('Cache-Control: no-store, max-age=0, must-revalidate');
        if ($photo['logo_type'] === 'image/svg+xml') {
            header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox; frame-ancestors 'none'; base-uri 'none'");
        }
        header('Content-Length: ' . strlen($photo['logo']));
        echo $photo['logo'];
        exit;

    case 'admin-branding':
        branding_schema();
        $name = text_field($data, 'shop_name', 'Tên shop', 100);
        $tagline = text_field($data, 'shop_tagline', 'Mô tả ngắn', 150, true);
        $nameColor = color_field($data, 'name_color', 'Màu chữ nền sáng');
        $nameColorDark = color_field($data, 'name_color_dark', 'Màu chữ nền tối');
        $accentColor = color_field($data, 'accent_color', 'Màu từ cuối in đậm');

        $upload = $_FILES['logo'] ?? null;
        $logo = null;
        $logoType = null;

        if ($upload && $upload['error'] !== UPLOAD_ERR_NO_FILE) {
            if ($upload['error'] !== UPLOAD_ERR_OK || $upload['size'] > 2 * 1024 * 1024 || !is_uploaded_file($upload['tmp_name'])) {
                fail('Logo không hợp lệ hoặc quá 2 MB.');
            }
            $info = @getimagesize($upload['tmp_name']);
            if ($info && in_array($info['mime'], ['image/jpeg', 'image/png', 'image/webp'], true)) {
                if ($info[0] > 4000 || $info[1] > 4000 || (new finfo(FILEINFO_MIME_TYPE))->file($upload['tmp_name'])!==$info['mime']) {
                    fail('Ảnh logo tối đa 4000 px mỗi chiều.');
                }
                $logo = file_get_contents($upload['tmp_name']);
                $logoType = $info['mime'];
            } else {
                fail('V17 chỉ hỗ trợ logo JPG, PNG hoặc WebP. SVG cũ vẫn được hiển thị.');
            }
            if ($logo === false) {
                fail('Không đọc được dữ liệu file logo.');
            }
        }

        sql(
            'INSERT INTO store_branding (id, shop_name, shop_tagline, name_color, name_color_dark, accent_color)
             VALUES (1, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               shop_name = VALUES(shop_name),
               shop_tagline = VALUES(shop_tagline),
               name_color = VALUES(name_color),
               name_color_dark = VALUES(name_color_dark),
               accent_color = VALUES(accent_color)',
            [$name, $tagline, $nameColor, $nameColorDark, $accentColor]
        );

        $removeLogo = in_array((string)($data['remove_logo'] ?? ''), ['1', 'true', 'on'], true);
        if ($logo !== null) {
            sql('UPDATE store_branding SET logo = ?, logo_type = ? WHERE id = 1', [$logo, $logoType]);
        } elseif ($removeLogo) {
            sql('UPDATE store_branding SET logo = NULL, logo_type = NULL WHERE id = 1');
        }

        respond(['branding' => branding_info()]);
        break;
}

fail('Không tìm thấy chức năng.', 404);