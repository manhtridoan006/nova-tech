# Blue Double Helix V10 dành cho website

Cả khách hàng (kể cả chưa đăng nhập) và Admin có công tắc **Hiệu ứng chuột**
ở góc dưới bên phải. Mặc định tắt. Bấm để bật/tắt ngay; trạng thái được lưu trong
trình duyệt theo đường dẫn cài đặt web, áp dụng cho cả 9 trang và các tab đã mở
cùng website. Không phải cài tiện ích Chrome/Cốc Cốc và không phải nhập thêm SQL.

Đây là lựa chọn hiển thị riêng trên máy/trình duyệt, không phải công tắc Admin
ép hiệu ứng cho tất cả khách hàng. Nếu bật chế độ giảm chuyển động hoặc thiết bị
không có chuột, hiệu ứng tự dừng; trên thiết bị chỉ cảm ứng công tắc được ẩn.
Tab nền không vẽ. Tắt hoặc hết vệt sẽ hủy khung hình và giải phóng canvas.
Tọa độ chỉ xử lý tạm thời để vẽ, không gửi tới máy chủ.

Mã hiệu ứng được chuyển từ file Blue Double Helix V10 đã cung cấp. Nếu đã cài
extension cùng tên, bản extension nhận diện web tích hợp qua ID tương thích
và nhường cho hiệu ứng website. Nếu extension cũ hoặc tiện ích khác vẫn vẽ,
hãy tắt nó cho website để tránh vẽ trùng.

## Chỉnh sửa sau này

| File | Nội dung |
|---|---|
| `config/hieu-ung-chuot.js` | Trạng thái mặc định, độ rộng, chiều dài, khoảng cách, DPI và FPS |
| `dung-chung/js/hieu-ung-chuot.js` | Công tắc, lưu trạng thái, điều phối canvas và dừng/tái khởi động |
| `dung-chung/js/hieu-ung-chuot/duong-xoan.js` | Thuật toán vẽ hai sợi xanh V10 |
| `dung-chung/css/hieu-ung-chuot.css` | Vị trí, hình dáng công tắc và lớp canvas |
| `config/giao-dien.js` | Liên kết CSS chung với mọi trang |
| `dung-chung/js/ket-noi-giao-dien.js` | Khởi tạo tiện ích trong bộ nạp giao diện |

Chỉ cần cập nhật mã nguồn và Ctrl + F5; giữ nguyên database, tài khoản và ảnh của
bản WebFix V10 đang sử dụng.
