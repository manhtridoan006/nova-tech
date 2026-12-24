# code lỏ store

By 5 coder lỏ cùng hợp tác phát triển

Website bán đồ công nghệ dùng HTML, CSS, JavaScript và PHP với MySQL hoặc MariaDB. Có thể sửa mã trong VS Code. Khi chạy, hãy mở trang qua Apache của XAMPP để trình duyệt gọi được API PHP.

## Bắt đầu nhanh

Bản V5 giữ cấu trúc module V4 và bổ sung cắt ảnh đại diện, bình luận, phân trang, trình sửa/thêm sản phẩm mới. 9 địa chỉ HTML và các API cũ vẫn hoạt động. Đọc [sơ đồ mã nguồn](CAU-TRUC-MA-NGUON.md) để biết cần sửa file nào.

- Vào [cửa hàng](http://localhost/code-lo-store/) và bấm biểu tượng **Tài khoản** để mở [trang cá nhân](http://localhost/code-lo-store/trang-ca-nhan.html). Trên điện thoại, nút nằm ở góc dưới bên phải. Khi chưa đăng nhập, bạn sẽ được đưa về mục đã chọn sau khi đăng nhập hoặc đăng ký.
- Để thêm chức năng mới vào menu Admin, xem [ví dụ hai file](THEM-CHUC-NANG.md). Mở hướng dẫn trong VS Code hoặc trình đọc Markdown.
- Dùng PHP 8 trở lên với `pdo_mysql`, `mbstring` và `file_uploads = On`. Trình duyệt cần hỗ trợ JavaScript module. Bản này chạy trực tiếp trên XAMPP, không có bước cài Node.js.

## Nếu đã chạy được bản trước

Nếu nâng cấp từ V2/V3/V4, giữ database cũ. V4/V5 tự tạo bảng nội dung trang chủ và bình luận ở lần mở chức năng mới. Nếu tài khoản MySQL không có quyền CREATE TABLE, nhập `database/nang_cap_trang_chu.sql` và `database/nang_cap_binh_luan.sql` đúng database. Không nhập lại SQL mẫu. Sao lưu và thay **toàn bộ thư mục mã nguồn** để không còn các folder `app/` và `shop/` cũ. Giữ lại cấu hình MySQL từ bản cũ (trước đây ở `app/config.php`, V3/V4 dùng `config/database.php`).

**Giữ cơ sở dữ liệu hiện tại.** File `database/nova_tech.sql` có lệnh `DROP TABLE` tạo lại 6 bảng. Nhập file này vào cơ sở dữ liệu đang dùng sẽ làm mất dữ liệu của các bảng đó.

1. Sao lưu thư mục website cũ và xuất cơ sở dữ liệu hiện tại bằng chức năng **Export** trong [phpMyAdmin](http://localhost/phpmyadmin/).
2. Giải nén vào `C:\xampp\htdocs\` để có `C:\xampp\htdocs\code-lo-store\index.html`. Nên di chuyển bản cũ ra ngoài thư mục htdocs trước khi giải nén để tránh trộn mã cũ và mới.
3. Đối chiếu `config/database.php` với bản đang chạy và chép các ảnh riêng của cửa hàng vào đúng đường dẫn trong `assets`. Nếu dùng chung database, thao tác sửa sản phẩm và đơn hàng ở hai bản sẽ tác động lên cùng dữ liệu.
4. Bật **Apache** và **MySQL** trong XAMPP. Mở [cửa hàng](http://localhost/code-lo-store/), bấm một sản phẩm rồi thử vào [trang quản lý](http://localhost/code-lo-store/quan-ly.html) bằng tài khoản admin hiện tại.
5. Nhấn **Ctrl + F5** và đăng nhập lại. Khi tải phiên đã đăng nhập, ứng dụng tự tạo bốn bảng mới nếu tài khoản MySQL có quyền tạo bảng. Nếu không có quyền, dùng tài khoản quản trị MySQL trong phpMyAdmin, chọn đúng cơ sở dữ liệu của cửa hàng và nhập riêng `database/nang_cap_ca_nhan.sql`. Script chỉ dùng `CREATE TABLE IF NOT EXISTS`, không xóa hay thêm dữ liệu mẫu.

Các bảng bổ sung gồm `store_profiles` lưu hồ sơ và ảnh, `favorite_events` lưu lịch sử yêu thích, `return_requests` lưu yêu cầu đổi trả và `return_video_parts` lưu video theo từng phần.

Nếu nâng cấp từ bản cũ hơn, chỉ nhập script tương ứng khi thiếu cấu trúc. Kiểm tra tên sau lệnh `USE` trong script trước khi chạy.

| Cấu trúc còn thiếu | Script bổ sung |
|---|---|
| Cột `description` hoặc `specifications` của bảng `products` | `database/nang_cap_chi_tiet_san_pham.sql` |
| Bảng `support_tickets` hoặc `support_messages` | `database/ho_tro_khach_hang.sql` |

## Nếu cài lần đầu trên máy trống

1. Giải nén để có `C:\xampp\htdocs\code-lo-store\index.html`. Bật **Apache** và **MySQL** trong XAMPP. Dùng PHP 8 trở lên với `pdo_mysql` và `mbstring`.
2. Vào [phpMyAdmin](http://localhost/phpmyadmin/) và chọn **Import**. Chọn đúng file `code-lo-store/database/nova_tech.sql` rồi thực hiện nhập. Script tạo cơ sở dữ liệu `nova_tech` với 16 sản phẩm cùng các bảng tài khoản, đơn hàng và hỗ trợ. File `database/ban-goc.sql` là bản sao lưu khác của dự án, không nhập chồng hai file.
3. Kiểm tra `config/database.php`. Cấu hình mặc định cho XAMPP cục bộ dùng máy chủ `127.0.0.1`, cổng `3306`, database `nova_tech`, tài khoản `root`, mật khẩu trống. Nếu đã thay đổi thông tin MySQL thì cập nhật ở file này.
4. Mở [đăng ký](http://localhost/code-lo-store/dang-ky.html) và tạo tài khoản. Muốn cấp quyền quản trị cho tài khoản của bạn, vào database `nova_tech` trong phpMyAdmin, chọn **SQL** và thay địa chỉ email trong câu lệnh sau bằng email vừa tạo.

```sql
UPDATE users SET role = 'admin' WHERE email = 'quantri@example.com';
```

5. Mở [trang cá nhân](http://localhost/code-lo-store/trang-ca-nhan.html) để tạo các bảng bổ sung như hướng dẫn nâng cấp ở trên. Tải lại [trang quản lý](http://localhost/code-lo-store/quan-ly.html). Dùng tài khoản khách hàng riêng để kiểm tra mua hàng. Có thể mở cửa sổ ẩn danh cho vai trò thứ hai.

## Kiểm tra các chức năng

- **Trang chi tiết** — Bấm ảnh hoặc tên sản phẩm, banner hay gợi ý tìm kiếm. Trình duyệt mở địa chỉ riêng, ví dụ [iPhone 16 Pro](http://localhost/code-lo-store/san-pham.html?id=1) với dữ liệu mẫu. Bấm quay lại để trở về danh sách.
- **Tìm kiếm và yêu thích** — Thử tìm theo tên, SKU, hãng, danh mục hoặc từ khóa không dấu. Thử lọc giá, sắp xếp, bấm trái tim và mở [Yêu thích](http://localhost/code-lo-store/index.html?yeu-thich=1). Giỏ hàng và lượt thích khi chưa đăng nhập được lưu trên trình duyệt. Khi đã đăng nhập, lượt thích và bỏ thích được lưu theo tài khoản. Danh sách cục bộ cũ vẫn tách riêng để bảo vệ người dùng chung máy.
- **Flash Sale** — Admin chọn sản phẩm, thời gian bắt đầu/kết thúc (giờ Việt Nam). Chương trình tự chuyển trạng thái và ẩn sản phẩm đã hết hàng. Trước khi Admin lưu lịch riêng, hệ thống tiếp tục lịch mặc định theo ngày. Giá lấy theo giá sản phẩm; xem [quản lý trang chủ](QUAN-LY-TRANG-CHU.md).
- **Đặt hàng** — Thêm hai sản phẩm vào [giỏ hàng](http://localhost/code-lo-store/gio-hang.html), bỏ chọn một sản phẩm rồi bấm **Tiến hành thanh toán**. Sau đăng nhập, kiểm tra giỏ giữ đúng lựa chọn. Phí giao hàng là 30.000 đồng với đơn dưới 1 triệu đồng, miễn phí từ 1 triệu đồng. Khách trả tiền khi nhận hàng (COD).
- **Theo dõi đơn** — Mở **Tài khoản → Lịch sử mua hàng**. Khách được sửa địa chỉ hoặc hủy khi đơn còn chờ xác nhận. Admin quản lý luồng **Chờ xác nhận → Đã xác nhận → Đang giao → Hoàn tất**. Đơn đã hoàn tất được tính vào doanh thu.
- **Quản lý sản phẩm** — Vào [Sản phẩm](http://localhost/code-lo-store/quan-ly.html#san-pham), dùng **Thêm sản phẩm** hoặc **Sửa thông tin**. Nhập mô tả và bấm **Thêm thông số** để thêm từng cặp tên và giá trị. Chép ảnh vào `assets` rồi nhập tên như `ban-phim.webp` (không cần `assets/`), hoặc dùng chức năng tải ảnh trực tiếp từ máy. Hỗ trợ WebP, PNG, JPG, JPEG, JFIF, GIF. Xem [tính năng V5](NANG-CAP-V5.md).
- **Hỗ trợ** — Khách đọc câu hỏi thường gặp ở [Hỗ trợ](http://localhost/code-lo-store/ho-tro.html). Sau đăng nhập, khách có thể đính kèm đơn của mình, gửi yêu cầu và xem phản hồi. Admin trả lời, đóng hoặc mở lại yêu cầu trong mục **Hỗ trợ khách hàng**.

## Trang cá nhân

| Mục | Cách kiểm tra |
|---|---|
| [Hồ sơ cá nhân](http://localhost/code-lo-store/trang-ca-nhan.html#ho-so) | Đổi tên, số điện thoại, địa chỉ mặc định, chọn JPG, PNG hoặc WebP tối đa 12 MB, tối đa 6000 px mỗi chiều và 24 MP; cắt ảnh thành 512×512 trước khi lưu. Chọn Tiếng Việt hoặc English rồi lưu. Ngôn ngữ áp dụng cho khu vực cá nhân. Giao diện cửa hàng và một số thông báo dùng chung vẫn bằng tiếng Việt. |
| [Lịch sử mua hàng](http://localhost/code-lo-store/trang-ca-nhan.html#don-hang) | Xem chi tiết từng đơn. Địa chỉ trong hồ sơ áp dụng cho lần thanh toán tiếp theo, các đơn đã tạo giữ nguyên địa chỉ. Với đơn chờ xác nhận, vào **Chi tiết đơn** để sửa địa chỉ hoặc hủy. |
| [Lịch sử yêu thích](http://localhost/code-lo-store/trang-ca-nhan.html#yeu-thich) | Bấm trái tim khi đã đăng nhập. Xem **Đang thích**, thử bỏ một sản phẩm rồi mở **Lịch sử thay đổi**. |
| [Phiếu hỗ trợ](http://localhost/code-lo-store/trang-ca-nhan.html#ho-tro) | Chọn chủ đề, liên kết đơn nếu cần, nhập tiêu đề và nội dung. Gửi phiếu rồi bấm mã phiếu để đọc phản hồi hoặc bổ sung thông tin. |
| [Đổi mật khẩu](http://localhost/code-lo-store/trang-ca-nhan.html#mat-khau) | Nhập mật khẩu hiện tại, mật khẩu mới (8–35 ký tự Unicode) và xác nhận. Sau khi đổi thành công, các thiết bị khác phải đăng nhập lại ở yêu cầu tiếp theo. |
| [Đổi và trả hàng](http://localhost/code-lo-store/trang-ca-nhan.html#doi-tra) | Chọn đơn đã hoàn tất, điền thông tin và đính kèm video. Kết quả hiển thị bên dưới biểu mẫu. |

Tài khoản Admin có thể chỉnh hồ sơ và đổi mật khẩu. Để thử chức năng mua hàng, tạo phiếu và đổi trả, hãy đăng nhập bằng tài khoản khách hàng.

## Xác nhận nhận hàng và xử lý đổi trả

1. **Trước khi mở hàng**, quay rõ tình trạng kiện còn nguyên, quá trình mở hộp và kiểm tra sản phẩm. Giữ video gốc. Trang thanh toán và đơn đang giao đều có lời nhắc.
2. Khi thực sự đã nhận đủ hàng, chọn **Lịch sử mua hàng → Đã nhận hàng** và xác nhận. Chỉ chủ đơn đang giao mới thao tác được. Đơn chuyển sang **Hoàn tất** và ghi nhận thời điểm hoàn tất.
3. Nếu cần, bấm **Yêu cầu đổi trả** trên đơn đã hoàn tất. Chọn **Đổi hàng** hoặc **Trả hàng**, ghi tên sản phẩm, số lượng, lý do và đính kèm video MP4, MOV hoặc WebM tối đa 100 MB. Nếu có nhiều sản phẩm trong cùng đơn, ghi chung trong một yêu cầu.
4. Giữ trang mở đến khi tải xong. Video được gửi theo phần 1 MB và lưu trong MySQL. Yêu cầu chỉ xuất hiện ở Admin sau khi hệ thống nhận đủ video và nhận diện được luồng hình. Nếu tải gián đoạn, hãy chọn lại file và gửi lại từ đầu. Bản tải dở sẽ được dọn khi gửi lại cùng đơn hoặc khi có lần gửi mới sau 24 giờ.
5. Admin vào [Đổi trả](http://localhost/code-lo-store/quan-ly.html#doi-tra), mở yêu cầu, xem video, chọn kết quả và nhập phản hồi. Chỉ Admin và chủ yêu cầu được xem video qua website. Admin kiểm tra nội dung thực tế. Nếu trình duyệt không phát được video từ điện thoại, thử xuất sang MP4 H.264.
6. Yêu cầu **Chờ duyệt** có thể được **Duyệt** hoặc **Từ chối**. Sau khi duyệt, Admin có thể đánh dấu **Đã xử lý** hoặc từ chối kèm lý do. Khách xem kết quả và phản hồi mới nhất ở **Yêu cầu đã gửi**. Chỉ gửi lại cùng đơn khi bị từ chối. Quy trình này ghi nhận xử lý, việc hoàn tiền, điều chỉnh doanh thu hoặc nhập hàng lại kho do cửa hàng thực hiện riêng.

## Các file chính để nhóm phát triển tiếp

Xem bảng chi tiết trong [CAU-TRUC-MA-NGUON.md](CAU-TRUC-MA-NGUON.md).
- `config/giao-dien.js` nối HTML, CSS, JS và các tab trang cá nhân.
- `config/panel.php` nối menu Admin và các module PHP của cửa hàng.
- `config/api.php` khai báo hành động, file PHP và quyền truy cập.
- `config/database.php` lưu cấu hình MySQL. Các file PHP nội bộ không mở trực tiếp qua trình duyệt.

## Khi gặp lỗi

- Nếu chạy bằng cách bấm đúp file HTML hoặc mở qua Live Server, hãy chuyển sang [địa chỉ Apache](http://localhost/code-lo-store/). Nếu Apache dùng cổng 8080 thì mở [localhost cổng 8080](http://localhost:8080/code-lo-store/).
- Nếu danh sách trống, kiểm tra [API sản phẩm](http://localhost/code-lo-store/api.php?action=products). Khi máy chủ hoạt động bình thường sẽ thấy dữ liệu JSON. Kiểm tra dịch vụ MySQL, cấu hình, database và tên bảng nếu nhận được thông báo lỗi.
- Nếu không tải được ảnh hoặc video, kiểm tra mục **Apache → Config → PHP (php.ini)** trong XAMPP. Để hỗ trợ banner video tối đa 32 MB, dùng `upload_max_filesize = 32M`, `post_max_size = 40M` và bật extension=fileinfo nếu chưa bật và khởi động lại Apache sau khi sửa. MySQL cần đủ dung lượng trống cho video và `max_allowed_packet` từ 4 MB. Việc sao lưu bảng video sẽ làm tăng kích thước bản sao lưu.
- Nếu còn thấy giao diện cũ, bấm **Ctrl + F5**. Nếu lỗi ảnh tự thêm, kiểm tra tên file và đường dẫn trong `assets`.

Bản này dùng để chạy cục bộ và làm bài nhóm. Chức năng quên mật khẩu chưa gửi email. Giữ các bản sao lưu SQL và cấu hình kết nối ở chế độ riêng tư. File `.htaccess` chặn tải trực tiếp bản sao lưu khi Apache 2.4 cho phép áp dụng quy tắc thư mục. Trước khi đưa lên máy chủ công khai, chuyển file sao lưu ra ngoài thư mục web và thiết lập tài khoản cơ sở dữ liệu riêng.
