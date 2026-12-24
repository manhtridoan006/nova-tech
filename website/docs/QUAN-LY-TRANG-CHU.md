# Quản lý trang chủ — V10

## Cập nhật từ V3

1. Sao lưu toàn bộ thư mục web và database hiện có. Giải nén source mới ra một thư mục sạch, giữ thông tin kết nối MySQL cũ trong config/database.php.
2. V4 bổ sung bảng store_home_settings, không thay đổi dữ liệu sản phẩm, khách hàng, đơn hàng.
3. Mở cửa hàng. Bảng được tạo tự động nếu tài khoản MySQL có quyền tạo bảng. Nếu không, chọn database đang sử dụng trong phpMyAdmin và nhập database/nang_cap_trang_chu.sql.
4. Đăng nhập Admin. Ba mục mới có sẵn ở thanh điều hướng: Banner, Flash Sale, Thông báo trang chủ.
5. Khi chuyển máy hoặc sao lưu phiên bản V4, nhớ sao lưu **cả** database và thư mục assets/banner-media (ảnh/video tải lên). Không xóa thư mục này khi thay source ở các lần cập nhật sau.

## Banner

- Mở quan-ly.html#banner. Chọn **Banner chính** (khung lớn), **Banner phụ trên**
  hoặc **Banner phụ dưới** (hai ô bên phải). Mỗi vị trí có danh sách, công tắc
  bật/tắt và thời gian tự chuyển riêng từ 2–120 giây.
- Khi chưa cấu hình hai banner phụ, trang chủ ưu tiên Zenbook 14 và Galaxy Watch7,
  hoặc sản phẩm còn hàng có ảnh nếu các sản phẩm mặc định không khả dụng.
  Lần lưu đầu tiên của một vị trí sẽ ghi danh sách riêng của vị trí đó.
  Tắt/xóa hết nội dung ở một vị trí không ảnh hưởng vị trí còn lại.
- Mỗi vị trí tối đa 20 nội dung. Banner phụ hỗ trợ cùng các thao tác với banner
  chính. Tỷ lệ ảnh đề xuất: banner chính 1600 × 630, banner phụ 1000 × 400 px.
- Nếu ẩn cả hai ô phụ, banner chính mở rộng. Nếu ẩn một ô phụ, ô còn lại chiếm
  khung bên phải. Nếu chỉ còn banner phụ, hai ô hiển thị độc lập dưới header.
  Trên điện thoại, ô phụ nằm dưới banner chính. Nút tạm dừng dùng chung cho
  cả ba vị trí; từng vị trí vẫn có chấm chuyển slide riêng khi có nhiều nội dung.
- Cấu hình cũ của banner chính tiếp tục nằm trong khóa `banner` của bảng
  `store_home_settings`. Hai khóa mới `banner-side-top` và `banner-side-bottom`
  được lưu vào cùng bảng khi admin bấm lưu; không cần ALTER hoặc import lại
  database. Nếu thiếu bảng, dùng `database/nang_cap_trang_chu.sql`.
- Code chuyên biệt: `dung-chung/php/banner-phu.php` (cấu hình mặc định và vị trí),
  `khach-hang/chuc-nang/banner-phu.js` (hiển thị và lịch chuyển độc lập).
  Admin dùng chung `admin/giao-dien/pages/banner.js` và `admin/api/banner.php`.
- Thêm banner từ sản phẩm hoặc tải ảnh JPEG/PNG/WebP/GIF lên (tối đa 8 MB), video MP4/WebM (tối đa 32 MB). Video tự phát không tiếng, lặp trong slide đang hiển thị. Khuyến nghị MP4 H.264, tỷ lệ 16:7 hoặc gần 2:1 đối với nội dung hình ảnh.
- Chọn sản phẩm liên kết (không bắt buộc với ảnh/video). Khách bấm banner sẽ đến trang chi tiết sản phẩm nếu sản phẩm còn được bán.
- Mỗi banner có thể dùng số giây chung hoặc đặt riêng. 0 nghĩa là sử dụng mặc định. Có thể sửa, bật/tắt, xóa và đổi vị trí bằng mũi tên. Tối đa 20 banner/vị trí.
- Khách có thể chọn chấm hoặc vuốt để chuyển slide. Nút tạm dừng và tùy chọn giảm chuyển động của thiết bị dừng tự chuyển/video; GIF là tệp ảnh động nên có thể vẫn chạy.
- Tệp tải lên được đổi tên ngẫu nhiên và nằm tại assets/banner-media, không nhận mã HTML/PHP/SVG. Xóa/thay media sẽ dọn tệp cũ. Trên Apache phải cho phép .htaccess; không cho phép thực thi script trong thư mục upload.
- Nếu upload video bị lỗi, mở Apache → Config → PHP (php.ini), đặt upload_max_filesize = 32M, post_max_size = 40M và khởi động lại Apache. Chỉ tải media do nhóm sở hữu hoặc được phép dùng.

## Flash Sale

- Mở quan-ly.html#flash-sale. Chọn tên chương trình, thời điểm bắt đầu, kết thúc theo giờ Việt Nam (UTC+7), bật/tắt và chọn tối đa 100 sản phẩm.
- Ban đầu vẫn dùng chương trình hằng ngày như V3; khi lưu lịch riêng, lịch đó thay thế lịch mặc định.
- Trước giờ bắt đầu, hiển thị thời gian đếm tới lúc bắt đầu. Khi diễn ra, đếm tới giờ kết thúc. Khi hết giờ, khối Flash Sale tự ẩn. Sản phẩm ngừng bán hoặc hết hàng không xuất hiện trong danh sách Flash Sale, nhưng vẫn được giữ trong cấu hình quản trị.
- Trang Xem tất cả của Flash Sale chỉ lọc sản phẩm của chương trình. Mục Khuyến mãi chung vẫn hiển thị sản phẩm có giá cũ cao hơn giá bán.
- Chức năng này quản lý chiến dịch và danh sách hiển thị; **không tự đổi giá** hoặc đặt giá bán riêng trong thời gian Flash Sale. Giá hiển thị, đặt hàng và thanh toán tiếp tục lấy từ quản lý sản phẩm.

## Thông báo trang chủ

- Mở quan-ly.html#thong-bao-trang-chu. Nhập tiêu đề, nội dung, thêm tối đa 12 thẻ thông tin (mỗi thẻ có tiêu đề và các dòng văn bản riêng).
- Xem trước khi lưu. Có thể dùng cho chương trình ưu đãi, thời gian nghỉ, thông tin sản phẩm.
- Bật để khách thấy popup khi vào trang chủ; tắt để ẩn. **Đóng** ẩn cho phiên tab hiện tại. **Tạm ẩn** lưu số phút trên trình duyệt, mặc định 10 phút; sau khoảng thời gian này khách có thể thấy lại. Khách vẫn có thể chủ động mở thông báo từ nút trên trang chủ. Bản thông báo mới có mã riêng để có thể hiện lại.
- Chỉ văn bản thuần được phép, không chèn HTML hoặc JavaScript. Giao diện màu tím Code lỏ Store, thẻ tự chuyển cột trên điện thoại, có thể cuộn.
- Trang chủ lấy cấu hình hiện tại khi mở và làm mới mỗi khoảng 30 giây nếu đang hiển thị; bật/tắt tab cũng làm mới. Thay đổi từ Admin không yêu cầu khách xóa cache. Đồng hồ dựa trên giờ máy chủ.
