# Thêm một mục vào panel

Ví dụ này tạo trang **Số lượng theo hãng** trong trang quản trị. Trang dùng bảng `products` hiện có. Bạn chỉ cần sửa `config/panel.php` và tạo một file PHP mới.

## 1. Khai báo menu

Trong `config/panel.php`, tìm dòng `'admin' => [` rồi thêm phần tử sau vào danh sách, ngang hàng với `'ton-kho'`. Vị trí trong danh sách cũng là vị trí trên thanh menu.

```php
'thong-ke-hang' => ['label' => 'Số lượng theo hãng', 'icon' => 'chart'],
```

Dùng mã bắt đầu bằng chữ cái thường, sau đó có thể dùng chữ thường không dấu, số và dấu gạch ngang. Mỗi mục có một mã riêng.

## 2. Tạo file chức năng

Tạo `admin/modules/thong-ke-hang.php` với nội dung sau.

```php
<?php
declare(strict_types=1);
defined('STORE_MODULE') || exit;

$rows = sql('SELECT brand, COUNT(*) AS total, SUM(stock) AS units
    FROM products WHERE active = 1
    GROUP BY brand ORDER BY total DESC, brand')->fetchAll();
?>
<div class="panel-heading"><h2>Số lượng theo hãng</h2></div>
<div class="table-wrap">
    <table>
        <thead><tr><th>Hãng</th><th>Số mẫu</th><th>Tổng tồn kho</th></tr></thead>
        <tbody>
        <?php foreach ($rows as $row): ?>
            <tr>
                <td><?= e($row['brand']) ?></td>
                <td><?= (int) $row['total'] ?></td>
                <td><?= (int) $row['units'] ?></td>
            </tr>
        <?php endforeach ?>
        </tbody>
    </table>
</div>
```

Đăng nhập bằng Admin, nhấn **Ctrl + F5** và vào [Số lượng theo hãng](http://localhost/code-lo-store/quan-ly.html#thong-ke-hang). Nếu thư mục dự án có tên khác, thay `code-lo-store` trong đường dẫn. Khi muốn tạm ẩn, thêm `'enabled' => false` vào cấu hình của mục đó. Bộ nạp cũng chặn yêu cầu gọi trực tiếp tới module PHP đã tắt.

## Các mẫu có sẵn

| Bạn muốn làm gì? | Xem file nào? |
|---|---|
| Thống kê, lọc theo nút và mở trang sửa sản phẩm | `admin/modules/ton-kho.php` |
| Xem dữ liệu và gửi phản hồi bằng biểu mẫu | `admin/modules/doi-tra.php` |
| Đưa thêm một mục vào thanh danh mục của cửa hàng | `khach-hang/modules/thuong-hieu.php`. Đổi `enabled` trong nhóm `khach-hang` thành `true` và vào [Thương hiệu](http://localhost/code-lo-store/index.html?trang=thuong-hieu). |
| Chỉnh một tab quản trị có sẵn, ví dụ báo cáo | `admin/giao-dien/pages/bao-cao.js`. Các mục có `'type' => 'js'` đã dùng mã giao diện và API riêng. |
| Chỉnh trang cá nhân | `config/giao-dien.js` định nghĩa menu, nhóm `profileTabs`, các file trong `khach-hang/ca-nhan/` xử lý từng mục. |

## Khi module cần nhận dữ liệu

- `$user` là tài khoản đang đăng nhập. Bộ nạp kiểm tra quyền Admin trước khi chạy file trong `admin/modules/`. Các mục trong `khach-hang/modules/` công khai và chỉ đọc. Tài khoản có thể là `null` khi khách chưa đăng nhập.
- `$input` chứa các trường từ biểu mẫu. `<form method="get">` dùng cho tìm kiếm và bộ lọc. Xem cách `ton-kho.php` đọc bộ lọc `loc`.
- Để ghi dữ liệu từ Admin, thêm `'post' => true` trong cấu hình mục, sử dụng `<form method="post">` và đặt phần thay đổi dữ liệu trong `if ($isPost) { ... }`. Có thể thêm `data-confirm="Lưu thay đổi?"` vào form. Bộ nạp xử lý gửi biểu mẫu, kiểm tra mã CSRF và thay phần nội dung khi có phản hồi.
- Kiểm tra dữ liệu bằng `text_field()`, `int_field()` và kiểm tra quyền trên bản ghi. Dùng `sql('SELECT name FROM products WHERE id = ?', [$id])` để truyền tham số. Dùng `e()` cho chuỗi khi in HTML. Dùng `fail('Thông báo', 422)` khi dữ liệu không hợp lệ.
- Module PHP in phần HTML bên trong trang. Thanh điều hướng, khung trang, kết nối MySQL và kiểm tra quyền đã có sẵn. Chỉ thêm file do nhóm tin cậy viết. Nếu chức năng mới cần bảng dữ liệu riêng, thêm script nâng cấp tương ứng vào `database/` và sao lưu trước khi chạy.

## Kiểm tra sau khi thêm mục

1. Mở mục bằng menu và tải lại trang với đường dẫn trực tiếp.
2. Đăng nhập bằng khách trong cửa sổ ẩn danh và kiểm tra khách không vào được mục Admin.
3. Thử dữ liệu trống và sai định dạng. Nếu có thao tác ghi, thử bấm hai lần rồi kiểm tra kết quả trong MySQL.
4. Tắt bằng `enabled`, tải lại trang và kiểm tra menu. Với mục JavaScript có sẵn, tắt menu không thay thế kiểm tra quyền ở API.


## Thêm một giao diện HTML riêng chỉ bằng hai file

Ví dụ trang giới thiệu đơn giản, dùng chung header, footer, menu và CSS cửa hàng.

1. Trong thư mục gốc, tạo `gioi-thieu.html`.

```html
<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Giới thiệu · code lỏ store</title>
  <script type="module" src="dung-chung/js/ket-noi-giao-dien.js"></script>
</head>
<body data-page="gioi-thieu">
  <main class="wrap inner-page">
    <h1>Giới thiệu</h1>
    <p>By 5 coder lỏ cùng hợp tác phát triển</p>
  </main>
</body>
</html>
```

2. Trong `config/giao-dien.js`, tìm `export const pages = {` rồi thêm mục sau. Mã phải trùng `data-page`.

```javascript
  "gioi-thieu": {
    html: "gioi-thieu.html",
    area: "khach-hang",
    menu: "Giới thiệu"
  },
```

Mở lại cửa hàng. Menu **Giới thiệu** tự xuất hiện, mở [trang giới thiệu](http://localhost/code-lo-store/gioi-thieu.html). Đặt `enabled: false` để bỏ khỏi menu và tắt giao diện. Không cần sửa layout hoặc bộ nạp.

Nếu trang có JavaScript riêng, tạo `khach-hang/giao-dien/gioi-thieu.js` và khai báo thêm `file: "khach-hang/giao-dien/gioi-thieu.js"`. Hàm khởi tạo là `export default async function start() { ... }`. Nếu dùng tên hàm khác, khai báo trường `start`. Một trang chỉ có HTML có thể bỏ cả `file` lẫn `start`. Nếu có CSS riêng, thêm `styles: [...customerStyles, "khach-hang/css/gioi-thieu.css"]`. Trong hàm JS gọi `await api("session")` nếu cần dữ liệu phiên.

## Thêm mục trang cá nhân bằng hai file

1. Tạo `khach-hang/ca-nhan/thong-bao.js`.

```javascript
export default function render({ root, t }) {
  root.textContent = t("Chưa có thông báo.", "No notifications.");
}
```

2. Thêm mục sau vào `export const profileTabs = {` trong `config/giao-dien.js`.

```javascript
  "thong-bao": {
    icon: "bell",
    title: ["Thông báo", "Notifications"],
    description: ["Thông báo cửa hàng.", "Store notifications."],
    file: "khach-hang/ca-nhan/thong-bao.js",
    customer: true
  },
```

Mở `trang-ca-nhan.html#thong-bao` khi đăng nhập bằng khách hàng. Với `customer: true`, mục chỉ xuất hiện cho khách hàng. Đặt `enabled: false` để tắt. Mẫu trên chỉ là giao diện hiển thị thông báo trống, chưa tạo dữ liệu thông báo.

## Thêm một API mới

Tạo file `admin/api/dem-khach-hang.php` với nội dung.

```php
<?php
declare(strict_types=1);
defined('STORE_API') || exit;

$total = (int) sql("SELECT COUNT(*) FROM users WHERE role='customer'")->fetchColumn();
respond(['total' => $total]);
```

Trong nhóm `GET` ở `config/api.php`, thêm mục.

```php
'count-customers' => ['admin/api/dem-khach-hang.php', 'admin'],
```

Khi đăng nhập Admin, gọi `api.php?action=count-customers` hoặc trong JS dùng `await api("count-customers")`. Khách hàng sẽ bị từ chối. Nếu ghi dữ liệu, đăng ký trong nhóm `POST`, dùng biến `$data` đã qua kiểm tra CSRF. Router cung cấp `$action`, `$method`, `$user` và `$uid`. File PHP phải gọi `respond()` hoặc `fail()` khi kết thúc. Để dùng dữ liệu cá nhân cần bốn bảng nâng cấp, thêm phần tử thứ ba `'account'` vào cấu hình API.

