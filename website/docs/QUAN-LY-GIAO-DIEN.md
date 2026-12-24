# Quản lý giao diện Đăng nhập và Hỗ trợ

Trong Admin, vào **Quản lý giao diện** (quan-ly.html#giao-dien). Hai tab lưu độc
lập. Chỉnh bản nháp, xem trước trên máy tính/điện thoại, rồi bấm **Lưu giao diện**.
Hoàn tác và khôi phục mặc định chỉ chỉnh bản nháp; muốn áp dụng mặc định cho khách
thì bấm lưu. Thay đổi đã lưu được đọc từ MySQL, áp dụng cho khách mới và cập nhật
lại khi khách làm mới trang (trang đang mở sẽ đồng bộ khi quay lại hoặc trong
khoảng 30 giây ở tab đang hiển thị). Cùng trình duyệt đồng bộ qua sự kiện storage.

- Đăng nhập: đổi bố cục trái/phải/form ở giữa, hai màu nền gradient, màu nút,
  ảnh giới thiệu, tiêu đề, lời chào và nội dung lợi ích. Đăng ký dùng chung ảnh,
  màu, bố cục và nội dung giới thiệu, nhưng vẫn giữ tiêu đề và form đăng ký riêng.
- Hỗ trợ: đổi bố cục, màu, tiêu đề, ảnh minh họa, mô tả form và danh sách FAQ
  (tối đa 15 câu, thêm/xóa/đổi thứ tự). Phiếu hỗ trợ, phản hồi và trạng thái
  vẫn dùng API cũ. Preview có trạng thái khách chưa/đã đăng nhập.
- Ảnh JPG/PNG/WebP/GIF, tối đa 2 MB, 4000 px mỗi chiều, 12 MP. Ảnh lưu trong MySQL;
  URL sử dụng hash nội dung để tránh cache cũ. Không cần chép file thủ công.
- Văn bản thuần, không hỗ trợ HTML/JS. Nhập `{shop}` để tự chèn tên shop hiện tại.
  Giao diện form đăng nhập không thể thêm/xóa trường xác thực từ Admin.

## Nâng cấp dữ liệu

Sao lưu database trước khi cập nhật mã nguồn. Mở mục quản lý giao diện lần đầu,
bảng `store_page_appearance` được tạo tự động. Nếu MySQL thiếu quyền CREATE,
chọn database đang sử dụng rồi import duy nhất
`database/nang_cap_giao_dien.sql`. Script dùng CREATE TABLE IF NOT EXISTS và
không xóa/sửa bảng cũ. Không cần nhập lại SQL, giữ cấu hình và ảnh cũ.

## File chức năng

| File | Vai trò |
|---|---|
| `config/panel.php` | Đăng ký mục trong menu |
| `config/api.php` | Đăng ký quyền API công khai đọc / Admin ghi |
| `config/giao-dien-trang.php` | Nội dung mặc định, tách theo từng trang |
| `admin/giao-dien/pages/giao-dien.js` | Trình chỉnh sửa và xem trước |
| `admin/css/giao-dien.css` | Giao diện Admin |
| `admin/api/giao-dien.php` | Đọc và lưu cấu hình (Admin) |
| `khach-hang/api/giao-dien.php` | Đọc cấu hình và ảnh công khai |
| `dung-chung/php/giao-dien-trang.php` | Kiểm tra dữ liệu, DB, xử lý ảnh |
| `dung-chung/js/giao-dien-trang.js` | Áp dụng màu, bố cục, nội dung (preview + trang thật) |
| `khach-hang/chuc-nang/giao-dien-trang.js` | Đồng bộ cấu hình trên trang khách |
| `dung-chung/css/giao-dien-trang.css` | CSS giới hạn trong các trang được tùy chỉnh |
| `database/nang_cap_giao_dien.sql` | Bảng mới, độc lập |

Sau khi chép mã nguồn, Ctrl + F5. Để thử trang đăng nhập thật trong khi đang đăng
nhập Admin, hãy dùng cửa sổ ẩn danh; hành vi tự chuyển hướng vẫn như bản cũ.
