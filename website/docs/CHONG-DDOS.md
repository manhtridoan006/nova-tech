# Bảo vệ lưu lượng API (V10 / XAMPP)

## Bật/tắt

Mở Admin → **Chống DDoS** (quan-ly.html#bao-ve).
Bật công tắc, chọn **Chặn yêu cầu vượt ngưỡng** hoặc **Chỉ theo dõi**, rồi lưu.
Các cài đặt áp dụng cho toàn bộ API ở mọi trang, không cần import SQL.
Chế độ tắt ngừng đếm/chặn; chế độ theo dõi đếm nhưng không chặn.

Mặc định: 240 API/phút/IP, 12 đăng nhập/đăng ký/phút/IP, 90 POST thông thường/phút/IP.
Tải từng phần video đổi trả tính vào ngưỡng tổng; không tính vào ngưỡng POST
thông thường. Ngưỡng toàn máy chủ mặc định 0 (tắt); có thể bật sau khi đo tải
thực tế. Nếu nhiều khách chia sẻ IP/NAT, cần tăng ngưỡng phù hợp.
Cửa sổ cố định theo từng phút, reset ở đầu phút, không khóa IP vĩnh viễn.
Trường hợp vượt ngưỡng trả HTTP 429, Retry-After; kho bận có thể trả 503.
Video đổi trả thử lại có giới hạn nếu chính bộ đếm đã từ chối trước khi xử lý.

## Kho lưu trữ

Cài đặt và bộ đếm lưu ngoài DocumentRoot: mặc định tại thư mục
store-guard-data bên cạnh htdocs (ví dụ C:/xampp/store-guard-data),
trong thư mục con nhận dạng theo đường dẫn source. Không lưu raw IP, chỉ lưu
khóa hash địa chỉ IPv4 / tiền tố IPv6 /64 trong bộ đếm phút gần nhất của từng shard.
Hash không đồng nghĩa ẩn danh. Bộ đếm có số file cố định, tối đa 64 shard
với 128 nhóm địa chỉ mỗi shard; dữ liệu phút cũ bị thay thế khi shard được dùng lại.
Có thể chỉ định thư mục tuyệt đối khác, nằm ngoài web root, trong config/bao-ve.php.
PHP phải có quyền ghi; giới hạn quyền đọc/ghi thư mục này bằng ACL hệ điều hành.
Sao lưu settings.json nếu chuyển máy/đổi vị trí source. Không đưa kho này lên
thư mục công khai hoặc commit cùng source.

Khi kho gặp lỗi thật (không đọc/ghi được), bộ bảo vệ ưu tiên giữ cửa hàng hoạt động
(fail-open); mục Admin hiển thị cảnh báo. Số liệu thống kê có thể thiếu nếu
file đang bận hoặc lỗi. Chế độ chặn có thể từ chối tạm thời khi tranh khóa.
Không lưu log từng request, không ghi credentials, request body hoặc IP thô.
Nếu một file bộ đếm bị hỏng, dừng Apache rồi xóa riêng ip-*.json/global.json trong
kho dữ liệu đã xác định (giữ settings.json), khởi động lại. Bộ đếm được tạo lại
tự động. Nếu settings.json hỏng, vào Admin và lưu lại cấu hình.

## Cứu hộ / proxy

- Nếu Admin cũng bị giới hạn, đợi sang phút mới. Nếu không thể vào Admin,
  tại máy chủ sửa config/bao-ve.php, đặt force_off => true, rồi đăng nhập,
  điều chỉnh/lưu cấu hình phù hợp. Sau đó đổi lại false.
- Bộ đếm chỉ tin REMOTE_ADDR do web server cung cấp, không tin header
  X-Forwarded-For/CF-Connecting-IP do client tự gửi. Nếu có reverse proxy,
  thiết lập IP khách thật tại tầng web server, chỉ tin proxy đã xác thực.
  Không sửa PHP để tin header tùy ý. Nếu chưa cấu hình, nhiều khách qua proxy
  có thể chung một hạn mức.
- Không cần thay database và không ghi dữ liệu bảo vệ vào MySQL.

## Giới hạn thực tế

Đây là lớp giới hạn ứng dụng PHP: ngăn một phần yêu cầu bất thường trước
session/SQL. Không lọc gói tin, không bảo vệ HTML/JS/CSS/ảnh tĩnh, không ngăn
nghẽn đường truyền, không chặn việc PHP/Apache đã nhận request hoặc upload.
Traffic phân tán nhiều IP có thể vượt qua giới hạn mỗi IP. Trần tổng có thể
chặn cả khách hợp lệ khi cạn, nên mặc định tắt.
Nếu đưa web ra Internet, dùng thêm CDN/WAF có chống DDoS tầng mạng/HTTP,
hạn chế truy cập trực tiếp origin và cấu hình timeout/kích thước request ở Apache.
Kiểm tra dựa trên lưu lượng của chính website, không chạy kiểm thử tải vào
hệ thống không được phép. Tài liệu tham khảo:
- OWASP Denial of Service Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Denial_of_Service_Cheat_Sheet.html
- Cloudflare Protect your origin server: https://developers.cloudflare.com/fundamentals/security/protect-your-origin-server/
