<?php
declare(strict_types=1);
defined('STORE_MODULE') || exit;
require_user(true);
require_once STORE_ROOT . '/dung-chung/php/lien-he.php';
$channels = contact_channels();
$settings = $isPost ? contact_save($input) : contact_read();
if ($isPost) echo '<p class="module-notice" role="status">Đã lưu cài đặt liên hệ. Khách hàng sẽ nhận đường dẫn mới khi tải trang.</p>';
?>
<section class="panel module-panel contact-admin">
  <header class="module-head">
    <h2>Kênh liên hệ quản trị viên</h2>
    <p>Chọn những kênh khách hàng có thể dùng để liên hệ. Bật hoặc tắt từng kênh mà không cần sửa mã nguồn.</p>
  </header>
  <div class="module-body">
    <form method="post" class="module-form">
      <div class="contact-admin-grid">
        <?php foreach ($channels as $id => $channel): $item=$settings[$id]; ?>
          <fieldset class="contact-admin-card" data-channel="<?=e($id)?>">
            <legend><?=e($channel['label'])?></legend>
            <div class="contact-admin-top">
              <span class="contact-mark" aria-hidden="true"><?=$id==='facebook'?'f':($id==='zalo'?'Z':'M')?></span>
              <span class="module-tag <?=$item['enabled']?'ok':'warn'?>"><?=$item['enabled']?'Đang hiển thị':'Đang ẩn'?></span>
            </div>
            <label>Đường dẫn liên hệ
              <input type="url" name="<?=e($id)?>_url" value="<?=e($item['url'])?>" maxlength="2048" placeholder="<?=e($channel['hint'])?>" autocomplete="off">
            </label>
            <label>Hiển thị cho khách hàng
              <select name="<?=e($id)?>_enabled">
                <option value="0" <?=$item['enabled']?'':'selected'?>>Tắt</option>
                <option value="1" <?=$item['enabled']?'selected':''?>>Bật</option>
              </select>
            </label>
            <?php if ($item['url'] !== ''): ?>
              <a class="button button-outline contact-test" href="<?=e($item['url'])?>" target="_blank" rel="noopener noreferrer">Mở link đã lưu <i data-icon="external"></i></a>
            <?php else: ?>
              <p class="module-hint">Chưa có link. Nhập đường dẫn của cửa hàng trước khi bật.</p>
            <?php endif ?>
          </fieldset>
        <?php endforeach ?>
      </div>
      <div class="contact-admin-note"><i data-icon="shield"></i><p>Chỉ sử dụng đường dẫn HTTPS của đúng nền tảng. Khách sẽ được chuyển sang ứng dụng hoặc website tương ứng; website không đọc nội dung tin nhắn.</p></div>
      <div class="module-actions">
        <button class="button button-outline" type="reset">Hoàn tác thay đổi</button>
        <button class="button button-purple" type="submit">Lưu cài đặt</button>
      </div>
    </form>
  </div>
</section>
<section class="panel module-panel">
  <header class="module-head"><h2>Đang hiển thị cho khách hàng</h2><p>Đường dẫn công khai hiện tại ở trang chủ, hỗ trợ và cuối các trang khách.</p></header>
  <div class="module-body">
    <div class="contact-admin-preview">
      <?php $active=false; foreach ($settings as $id=>$item): if (!$item['enabled']) continue; $active=true; ?>
        <a class="button button-outline" data-channel="<?=e($id)?>" href="<?=e($item['url'])?>" target="_blank" rel="noopener noreferrer"><?=e($channels[$id]['label'])?> <i data-icon="external"></i></a>
      <?php endforeach; if (!$active): ?>
        <p class="module-hint">Chưa có kênh nào được bật. Các nút liên hệ sẽ không xuất hiện.</p>
      <?php endif ?>
    </div>
  </div>
</section>
