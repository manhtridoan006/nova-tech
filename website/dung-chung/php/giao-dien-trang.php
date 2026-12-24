<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function appearance_defaults(): array
{
    static $settings;
    return $settings ??= require STORE_ROOT . '/config/giao-dien-trang.php';
}

function appearance_page($page): string
{
    if (!is_string($page) || !isset(appearance_defaults()[$page])) {
        fail('Trang giao diện không hợp lệ.', 404);
    }
    return $page;
}

function appearance_schema(): void
{
    static $ready = false;
    if ($ready) return;
    $exists = sql(
        "SELECT 1 FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='store_page_appearance'"
    )->fetchColumn();
    if (!$exists) {
        try {
            $sql = file_get_contents(STORE_ROOT . '/database/nang_cap_giao_dien.sql');
            if ($sql === false) fail('Thiếu database/nang_cap_giao_dien.sql.', 503);
            db()->exec($sql);
        } catch (PDOException $e) {
            error_log($e->getMessage());
            fail('Hãy nhập database/nang_cap_giao_dien.sql vào database hiện tại.', 503);
        }
    }
    $ready = true;
}

function appearance_default_view(string $page): array
{
    return [
        'page' => $page,
        'settings' => appearance_defaults()[$page],
        'image_url' => $page === 'login' ? 'assets/account-hero.webp' : '',
        'has_image' => false,
    ];
}

function appearance_validate(string $page, array $input): array
{
    $layouts = $page === 'login' ? ['left','right','center'] : ['faq-first','form-first','stacked'];
    $layout = $input['layout'] ?? null;
    if (!is_string($layout) || !in_array($layout, $layouts, true)) fail('Bố cục không hợp lệ.');
    $result = ['layout'=>$layout];
    foreach (['color_start','color_end','accent'] as $key) {
        $value = $input[$key] ?? null;
        if (!is_string($value) || !preg_match('/^#[A-Fa-f0-9]{6}$/D', $value)) fail('Màu sắc phải có dạng #RRGGBB.');
        $result[$key] = strtolower($value);
    }
    $result['title'] = text_field($input, 'title', 'Tiêu đề', 100);
    $result['description'] = text_field($input, 'description', 'Mô tả', 400, true);
    if ($page === 'login') {
        $result['hero_title'] = text_field($input, 'hero_title', 'Tiêu đề giới thiệu', 160);
        $result['benefit_one'] = text_field($input, 'benefit_one', 'Nội dung lợi ích 1', 180, true);
        $result['benefit_two'] = text_field($input, 'benefit_two', 'Nội dung lợi ích 2', 180, true);
    } else {
        $result['faq_title'] = text_field($input, 'faq_title', 'Tiêu đề câu hỏi', 100);
        $result['form_title'] = text_field($input, 'form_title', 'Tiêu đề form hỗ trợ', 100);
        $result['form_description'] = text_field($input, 'form_description', 'Mô tả form', 300, true);
        $faq = $input['faq'] ?? null;
        if (!is_array($faq) || array_values($faq) !== $faq || count($faq) > 15) fail('Tối đa 15 câu hỏi thường gặp.');
        $result['faq'] = [];
        foreach ($faq as $row) {
            if (!is_array($row)) fail('Câu hỏi không hợp lệ.');
            $result['faq'][] = [
                'question' => text_field($row,'question','Câu hỏi',160),
                'answer' => text_field($row,'answer','Câu trả lời',800),
            ];
        }
    }
    return $result;
}

// Khách vãng lai vẫn thấy giao diện mặc định nếu Admin chưa nâng cấp bảng.
function appearance_read(string $page): array
{
    $view = appearance_default_view($page);
    try {
        $row = sql('SELECT settings, image_hash, image_type FROM store_page_appearance WHERE page_key=?', [$page])->fetch();
    } catch (PDOException $e) {
        if ((int)($e->errorInfo[1] ?? 0) === 1146) return $view;
        throw $e;
    }
    if (!$row) return $view;
    try {
        $decoded = json_decode($row['settings'], true, 32, JSON_THROW_ON_ERROR);
        if (is_array($decoded)) {
            $view['settings'] = appearance_validate($page, array_replace($view['settings'], $decoded));
        }
    } catch (JsonException|ApiError) {
        // Dữ liệu lỗi không được đưa vào CSS/HTML; vẫn dùng mặc định.
    }
    if (is_string($row['image_hash']) && preg_match('/^[a-f0-9]{64}$/D',$row['image_hash']) &&
        in_array($row['image_type'], ['image/jpeg','image/png','image/webp','image/gif'], true)) {
        $view['has_image'] = true;
        $view['image_url'] = 'api.php?action=appearance-image&page=' . $page . '&v=' . $row['image_hash'];
    }
    return $view;
}

function appearance_upload($file): array
{
    if (!is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK ||
        !is_string($file['tmp_name'] ?? null) || !is_uploaded_file($file['tmp_name'])) {
        fail('Không nhận được ảnh. Kiểm tra upload_max_filesize của PHP.');
    }
    $path = $file['tmp_name'];
    $size = filesize($path);
    if (!$size || $size > 2 * 1024 * 1024) fail('Ảnh giao diện tối đa 2 MB.',413);
    $info = @getimagesize($path);
    $mime = $info['mime'] ?? '';
    if (!$info || !in_array($mime, ['image/jpeg','image/png','image/webp','image/gif'],true) ||
        $info[0] < 1 || $info[1] < 1 || $info[0] > 4000 || $info[1] > 4000 ||
        $info[0]*$info[1] > 12000000 || (new finfo(FILEINFO_MIME_TYPE))->file($path)!==$mime) {
        fail('Chỉ nhận JPG, PNG, WebP, GIF hợp lệ; tối đa 4000 px mỗi chiều và 12 MP.');
    }
    $bytes = file_get_contents($path);
    if ($bytes === false || strlen($bytes) !== $size) fail('Không đọc được ảnh.');
    return [$bytes,$mime,hash('sha256',$bytes)];
}

function appearance_save(string $page, array $data): array
{
    $raw = $data['config'] ?? null;
    if (!is_string($raw) || strlen($raw) > 64000) fail('Cấu hình giao diện không hợp lệ hoặc quá dài.');
    try { $input = json_decode($raw,true,32,JSON_THROW_ON_ERROR); }
    catch (JsonException) { fail('Cấu hình giao diện không hợp lệ.'); }
    if (!is_array($input)) fail('Cấu hình giao diện không hợp lệ.');
    $settings = appearance_validate($page,$input);
    $json = json_encode($settings,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    $mode = $data['image_action'] ?? 'keep';
    if (!in_array($mode,['keep','remove','upload'],true)) fail('Thao tác ảnh không hợp lệ.');
    $file = $_FILES['image'] ?? null;
    if ($mode === 'upload') {
        [$bytes,$mime,$hash] = appearance_upload($file);
    } else {
        if ($file !== null && ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_NO_FILE) fail('Thao tác ảnh không khớp.');
        $bytes = $mime = $hash = null;
    }
    if ($mode === 'keep') {
        sql('INSERT INTO store_page_appearance (page_key,settings) VALUES (?,?)
             ON DUPLICATE KEY UPDATE settings=VALUES(settings)',[$page,$json]);
    } else {
        sql('INSERT INTO store_page_appearance (page_key,settings,image,image_type,image_hash) VALUES (?,?,?,?,?)
             ON DUPLICATE KEY UPDATE settings=VALUES(settings),image=VALUES(image),image_type=VALUES(image_type),image_hash=VALUES(image_hash)',
            [$page,$json,$bytes,$mime,$hash]);
    }
    return appearance_read($page);
}

function appearance_send_image(string $page): void
{
    try {
        $row = sql('SELECT image,image_type FROM store_page_appearance WHERE page_key=?',[$page])->fetch();
    } catch (PDOException $e) {
        if ((int)($e->errorInfo[1] ?? 0) === 1146) fail('Chưa có ảnh giao diện.',404);
        throw $e;
    }
    if (!$row || !$row['image'] || !in_array($row['image_type'],['image/jpeg','image/png','image/webp','image/gif'],true)) fail('Chưa có ảnh giao diện.',404);
    session_write_close();
    while (ob_get_level() > 0) ob_end_clean();
    header('Content-Type: '.$row['image_type']);
    header('X-Content-Type-Options: nosniff');
    header('Cross-Origin-Resource-Policy: same-origin');
    header('Cache-Control: no-store, max-age=0, must-revalidate');
    header('Content-Length: '.strlen($row['image']));
    echo $row['image'];
    exit;
}
