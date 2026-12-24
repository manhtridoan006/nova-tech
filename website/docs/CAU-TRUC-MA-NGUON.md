# Cấu trúc mã nguồn V5

**code lỏ store** — By 5 coder lỏ cùng hợp tác phát triển.

Bản này giữ nguyên giao diện và các chức năng V2, phân chia mã theo vai trò và nghiệp vụ. Các địa chỉ HTML, tham số URL, API cũ và cấu trúc MySQL không đổi.

## 1. Thư mục gốc

```text
code-lo-store/
├── index.html
├── san-pham.html
├── gio-hang.html
├── dang-nhap.html
├── dang-ky.html
├── ho-tro.html
├── trang-ca-nhan.html
├── quan-ly.html
├── quan-ly-san-pham.html
├── api.php                # Điểm vào API duy nhất, điều phối và kiểm tra quyền
├── .htaccess              # Bảo vệ file nội bộ khi chạy Apache
├── config/                # Đăng ký giao diện, module, API và MySQL
├── admin/                 # Riêng quản trị
│   ├── giao-dien/         # JS của màn hình quản lý
│   │   └── pages/         # Một file cho từng mục trong menu Admin
│   ├── api/               # PHP nhận yêu cầu của Admin
│   ├── nghiep-vu/         # Truy vấn báo cáo, khách hàng
│   ├── modules/           # Trang PHP được đăng ký trong panel
│   └── css/
├── khach-hang/            # Riêng cửa hàng và tài khoản
│   ├── giao-dien/         # JS khởi tạo từng trang và layout chung
│   ├── ca-nhan/           # Mỗi mục trang cá nhân một file
│   ├── chuc-nang/         # Tìm kiếm, banner, giỏ hàng, thanh toán…
│   ├── api/               # PHP nghiệp vụ khách hàng
│   ├── modules/           # Trang PHP công khai từ panel
│   └── css/
├── dung-chung/            # Phần thực sự dùng ở cả hai khu vực
│   ├── php/               # PDO, phiên, kiểm tra dữ liệu, truy vấn chung
│   ├── api/               # Đăng nhập, chi tiết đơn và trao đổi hỗ trợ dùng chung
│   ├── js/                # Nạp giao diện, API client, form, dialog, tiện ích
│   └── css/
├── assets/                # Ảnh, logo, font với đường dẫn cũ
├── database/              # File SQL và bản sao lưu cũ
└── docs/                  # Hướng dẫn XAMPP và phát triển
```

## 2. Chức năng sửa ở đâu?

| Chức năng | Giao diện hoặc JavaScript | PHP |
|---|---|---|
| Trang chủ | `index.html`, `khach-hang/giao-dien/trang-chu.js` | `khach-hang/api/san-pham.php` |
| Menu, đầu trang, chân trang | `khach-hang/chuc-nang/menu.js`, `khach-hang/giao-dien/layout.js` | `config/panel.php` cho module mở rộng |
| Tìm kiếm gợi ý | `khach-hang/chuc-nang/tim-kiem.js` | API danh sách sản phẩm |
| Lọc, sắp xếp, phân trang danh mục | `khach-hang/chuc-nang/danh-muc.js` | API danh sách sản phẩm |
| Banner, flash sale | `khach-hang/chuc-nang/banner.js` | API danh sách sản phẩm |
| Thẻ sản phẩm | `khach-hang/chuc-nang/the-san-pham.js` | API danh sách sản phẩm |
| Trang sản phẩm riêng | `san-pham.html`, `khach-hang/giao-dien/san-pham.js` | `khach-hang/api/san-pham.php` |
| Giỏ hàng | `gio-hang.html`, `khach-hang/chuc-nang/gio-hang.js`, `luu-gio-hang.js` cùng thư mục | Giỏ lưu trong trình duyệt |
| Thanh toán COD | `khach-hang/chuc-nang/thanh-toan.js` | `khach-hang/api/thanh-toan.php` |
| Đăng nhập, đăng ký | `dang-nhap.html`, `dang-ky.html` và hai file JS cùng tên trong `khach-hang/giao-dien/` | `dung-chung/api/tai-khoan.php` |
| Ảnh đại diện, tên, tiếng Việt/Anh, địa chỉ | `khach-hang/ca-nhan/ho-so.js` | `khach-hang/api/ho-so.php` |
| Đổi mật khẩu | `khach-hang/ca-nhan/mat-khau.js` | `khach-hang/api/mat-khau.php` |
| Lịch sử mua hàng, nhận hàng | `khach-hang/ca-nhan/don-hang.js` | `khach-hang/api/don-hang.php` |
| Lưu và lịch sử yêu thích | `khach-hang/chuc-nang/yeu-thich.js`, `khach-hang/ca-nhan/yeu-thich.js` | `khach-hang/api/yeu-thich.php` |
| Tạo phiếu hỗ trợ | `khach-hang/ca-nhan/ho-tro.js` | `khach-hang/api/ho-tro.php` |
| Yêu cầu đổi trả kèm video | `khach-hang/ca-nhan/doi-tra.js` | `khach-hang/api/doi-tra.php` |
| Admin — tổng quan | `admin/giao-dien/pages/tong-quan.js` | `admin/api/tong-quan.php` |
| Admin — sản phẩm | `admin/giao-dien/pages/san-pham.js`, `admin/giao-dien/sua-san-pham.js` | `admin/api/san-pham.php` |
| Admin — đơn hàng | `admin/giao-dien/pages/don-hang.js` | `admin/api/don-hang.php` |
| Admin — báo cáo | `admin/giao-dien/pages/bao-cao.js`, `admin/giao-dien/bieu-do.js` | `admin/nghiep-vu/bao-cao.php` |
| Admin — khách hàng | `admin/giao-dien/pages/khach-hang.js` | `admin/nghiep-vu/khach-hang.php` |
| Admin — hỗ trợ | `admin/giao-dien/pages/ho-tro.js` | `admin/api/ho-tro.php` |
| Admin — tồn kho | `admin/modules/ton-kho.php` | Cùng file |
| Admin — đổi trả | `admin/modules/doi-tra.php` | Cùng file |

Các file CSS thuộc vai trò nào được đặt trong thư mục CSS của vai trò đó. Riêng form, dialog, bảng và trao đổi hỗ trợ có CSS chung. CSS cửa hàng chứa theme và các quy tắc dùng cho nhiều trang khách hàng; CSS chi tiết sản phẩm và form chỉnh sửa của Admin tách riêng.

## 3. Bốn file cấu hình

| File | Công dụng |
|---|---|
| `config/giao-dien.js` | Liên kết 9 file HTML với JS, CSS, layout và các tab trang cá nhân. Đây là file sửa khi tạo giao diện HTML mới. |
| `config/panel.php` | Menu Admin, module PHP của Admin và cửa hàng. Dùng khi thêm một mục vào khung trang đang có. |
| `config/api.php` | Danh sách API được phép gọi, phương thức và quyền. |
| `config/database.php` | Host, cổng, tên database, tài khoản và mật khẩu MySQL. |

Hay xem ví dụ hai file để mở rộng tại [THEM-CHUC-NANG.md](THEM-CHUC-NANG.md).

Mã PHP bên trong các thư mục chỉ chạy qua bộ điều phối `api.php` và cờ `STORE_API`. Không xây dựng trang riêng để gọi thẳng file xử lý. Khi mở rộng API, quyền `admin` được kiểm tra trên máy chủ, kể cả khi người dùng gõ URL trực tiếp. Quyền đối với đơn hoặc phiếu cụ thể vẫn phải kiểm tra trong hàm nghiệp vụ. Đăng ký trang vào JS chỉ điều chỉnh giao diện.

## 4. Nâng cấp dữ liệu

V4 bổ sung bảng store_home_settings; xem hướng dẫn nâng cấp. Giữ database cũ. Nếu chưa từng nâng cấp V2, xem hướng dẫn XAMPP để tạo bốn bảng cá nhân. Không nhập lại `database/nova_tech.sql` vào database đang sử dụng. Thư mục `assets/` giữ nguyên vị trí ảnh trong SQL để không phải sửa dữ liệu.


## V4 — Các module marketing trang chủ

| Chức năng | Giao diện quản trị | API quản trị | Xử lý khách hàng |
|---|---|---|---|
| Banner | `admin/giao-dien/pages/banner.js` | `admin/api/banner.php` | `khach-hang/chuc-nang/banner.js` |
| Flash Sale | `admin/giao-dien/pages/flash-sale.js` | `admin/api/flash-sale.php` | `khach-hang/chuc-nang/flash-sale.js` |
| Thông báo | `admin/giao-dien/pages/thong-bao-trang-chu.js` | `admin/api/thong-bao-trang-chu.php` | `khach-hang/chuc-nang/thong-bao-trang-chu.js` |

Các cấu hình được lưu ở bảng `store_home_settings`; logic lưu/đọc trong `dung-chung/php/trang-chu.php` và các file PHP theo từng chức năng. API công khai chỉ đọc `home-content`. Đăng ký menu/API theo `config/panel.php` và `config/api.php`.

## V5 — Tài khoản và sản phẩm
- `dung-chung/php/mat-khau.php`, `dung-chung/js/mat-khau.js`: quy tắc độ dài và tương thích hash mật khẩu cũ.
- `khach-hang/ca-nhan/cat-anh.js`, `khach-hang/css/cat-anh.css`: cắt ảnh trước khi lưu hồ sơ.
- `admin/nghiep-vu/anh-san-pham.php`, `admin/api/anh-san-pham.php`: tìm tên ảnh, kiểm tra và tải media sản phẩm.
- `dung-chung/js/phan-trang.js`, `dung-chung/css/phan-trang.css`: phân trang 10 sản phẩm cho cửa hàng, Admin và bộ chọn Flash Sale.
- `khach-hang/api/binh-luan.php`, `khach-hang/chuc-nang/binh-luan.js`, `dung-chung/php/binh-luan.php`: bình luận; SQL `database/nang_cap_binh_luan.sql`.
- Trình thêm/sửa sản phẩm vẫn nằm tại `admin/giao-dien/sua-san-pham.js`, `admin/css/san-pham.css`, `quan-ly-san-pham.html`.
