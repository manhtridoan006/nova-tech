<?php defined('STORE_API') || exit; ?>
<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Website đang bảo trì</title>
<link rel="icon" href="assets/brand/code-lo.svg">
<link rel="stylesheet" href="dung-chung/css/bao-tri.css?v=29">
<script type="module" src="dung-chung/js/trang-bao-tri.js?v=29"></script>
</head>
<body class="maintenance-body">
<main class="maintenance-shell">
  <div class="maintenance-brand"><img src="assets/brand/code-lo.svg" alt="" width="36" height="36"><span>Cửa hàng trực tuyến</span></div>
  <section class="maintenance-card" aria-labelledby="maintenance-title">
    <div class="maintenance-symbol" aria-hidden="true"><span>⚙</span></div>
    <span class="maintenance-status"><span></span> Đang bảo trì hệ thống</span>
    <h1 id="maintenance-title"><?= htmlspecialchars($settings['title'],ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8') ?></h1>
    <p class="maintenance-message" data-no-i18n><?= nl2br(htmlspecialchars($settings['message'],ENT_QUOTES|ENT_SUBSTITUTE,'UTF-8')) ?></p>
    <button type="button" id="maintenance-refresh" class="maintenance-primary">Kiểm tra lại</button>
    <p id="maintenance-check" role="status" class="maintenance-check">Trang sẽ tự động kiểm tra khi website hoạt động trở lại.</p>
  </section>
  <details class="maintenance-admin">
    <summary>Đăng nhập dành cho quản trị viên</summary>
    <form id="maintenance-login" method="post" action="page.php">
      <label>Email<input name="email" type="email" autocomplete="username" maxlength="190" required></label>
      <label>Mật khẩu<input name="password" type="password" autocomplete="current-password" maxlength="140" required></label>
      <button class="maintenance-primary" type="submit">Đăng nhập Admin</button>
      <p id="maintenance-login-feedback" role="status" class="maintenance-check"></p>
    </form>
  </details>
</main>
</body>
</html>
