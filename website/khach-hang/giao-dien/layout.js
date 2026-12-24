// Sửa một lần để cập nhật đầu trang và chân trang của tất cả các trang khách hàng.
const header = `<header>
  <div class="wrap top">
    <a href="index.html" class="logo" aria-label="code lỏ store, trang chủ"><span class="brand-name"><img src="assets/brand/code-lo.svg" alt="" data-shop-logo><span data-shop-name data-brand-split>code lỏ <b>store</b></span></span><small data-shop-tagline>By 5 coder lỏ cùng hợp tác phát triển</small></a>
    <form id="search" action="index.html" method="get" role="search" autocomplete="off">
      <input type="search" placeholder="Bạn muốn tìm sản phẩm gì?" data-i18n-placeholder="search.placeholder" id="q" name="q" aria-label="Tìm theo tên, thương hiệu, danh mục" data-i18n-aria="search.aria" maxlength="80" aria-controls="suggest" aria-expanded="false">
      <button type="submit" aria-label="Tìm kiếm" data-i18n-aria="search.button"><i data-i="search"></i></button>
      <div id="suggest" hidden></div>
    </form>
    <div class="tools">
      <a href="index.html?yeu-thich=1" aria-label="Yêu thích" data-i18n-aria="header.wishlist"><span class="counter"><i data-i="heart"></i><b class="likes" hidden></b></span><span data-i18n="header.wishlist">Yêu thích</span></a>
      <a id="account-link" href="trang-ca-nhan.html" aria-label="Tài khoản" data-i18n-aria="header.account"><i data-i="user"></i><span data-i18n="header.account">Tài khoản</span></a>
      <a href="gio-hang.html" class="topcart cart-button" aria-label="Giỏ hàng" data-i18n-aria="header.cart"><i data-i="cart"></i><span data-i18n="header.cart">Giỏ hàng</span><b id="cart-count" class="count">0</b></a>
    </div>
  </div>
  <nav aria-label="Danh mục chính" data-i18n-aria="nav.aria" class="wrap" id="nav"></nav>
</header>`;

const footer = `<footer>
  <section class="contact-block wrap" data-contact-slot hidden aria-label="Liên hệ quản trị viên" data-i18n-aria="footer.contactTitle">
    <div class="contact-block-inner">
      <div class="contact-block-heading">
        <h2 data-i18n="footer.contactTitle">Liên hệ quản trị viên</h2>
        <p data-i18n="footer.contactDesc">Chọn kênh thuận tiện để được cửa hàng hỗ trợ.</p>
      </div>
      <div class="contact-links" data-contact-links></div>
    </div>
  </section>
  <div class="wrap">
    <div><a href="index.html" class="logo" aria-label="code lỏ store, trang chủ"><span class="brand-name"><img src="assets/brand/code-lo.svg" alt="" data-shop-logo><span data-shop-name data-brand-split>code lỏ <b>store</b></span></span><small data-shop-tagline>By 5 coder lỏ cùng hợp tác phát triển</small></a><p>© 2026 <span data-shop-name>code lỏ store</span></p></div>
    <a href="trang-ca-nhan.html#don-hang"><i data-i="box"></i><span data-i18n="footer.orders">Đơn hàng của tôi</span></a>
    <a href="ho-tro.html"><i data-i="help"></i><span data-i18n="footer.support">Hỗ trợ mua hàng</span></a>
    <a href="quan-ly.html"><i data-i="grid"></i><span data-i18n="footer.admin">Quản lý</span></a>
  </div>
</footer>
<nav id="mobile" aria-label="Điều hướng nhanh" data-i18n-aria="mobile.aria">
  <a href="index.html" data-page-link="home"><i data-i="home"></i><span data-i18n="mobile.home">Trang chủ</span></a>
  <a href="index.html?danh-muc=all#san-pham" data-page-link="catalog"><i data-i="grid"></i><span data-i18n="mobile.catalog">Danh mục</span></a>
  <a href="index.html?yeu-thich=1" data-page-link="favorites"><i data-i="heart"></i><span data-i18n="mobile.favorites">Yêu thích</span></a>
  <a href="trang-ca-nhan.html" id="mobile-account" data-page-link="profile"><i data-i="user"></i><span data-i18n="mobile.account">Tài khoản</span></a>
</nav>
<div id="toast" role="status"></div>
<dialog id="store-dialog" aria-labelledby="dialog-title">
  <div class="dialog-heading"><h2 id="dialog-title"></h2><button class="icon-button" type="button" data-close aria-label="Đóng" data-i18n-aria="dialog.close"><i data-icon="close"></i></button></div>
  <div id="dialog-content"></div>
</dialog>`;

export function mountLayout() {
  document.body.insertAdjacentHTML("afterbegin", header);
  document.body.insertAdjacentHTML("beforeend", footer);
}