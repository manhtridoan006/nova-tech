<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// Thêm một dòng vào đúng nhóm bên dưới. Khóa bên trái là tên file, bỏ đuôi .php.
// Ví dụ 'ton-kho' ở nhóm admin sẽ nạp admin/modules/ton-kho.php.
// Các trang có type = js dùng file trong admin/giao-dien/pages/ và API có sẵn của cửa hàng.
return [
    'admin' => [
        'tong-quan' => [
            'label' => 'Tổng quan', 'icon' => 'grid', 'type' => 'js', 'period' => true,
            'title' => 'Tổng quan kinh doanh',
            'description' => 'Theo dõi doanh thu, đơn hàng và tồn kho của cửa hàng.',
        ],
        'don-hang' => [
            'label' => 'Đơn hàng', 'icon' => 'bag', 'type' => 'js',
            'description' => 'Tra cứu, lọc, phân trang và cập nhật trạng thái giao hàng.',
        ],
        'san-pham' => [
            'label' => 'Sản phẩm', 'icon' => 'box', 'type' => 'js',
            'description' => 'Quản lý danh mục, giá bán và tồn kho.',
        ],

        // Mẫu PHP đang hoạt động. Đặt enabled thành false để tắt.
        'bien-the' => ['label'=>'Biến thể sản phẩm','icon'=>'box','type'=>'js','description'=>'Liên kết các SKU màu sắc, dung lượng và kích thước.'],
        'ton-kho' => [
            'label' => 'Tồn kho', 'icon' => 'grid', 'enabled' => true,
            'description' => 'Kiểm tra số lượng còn bán và tìm sản phẩm cần nhập thêm.',
        ],

        'flash-sale' => [
            'label' => 'Flash Sale', 'icon' => 'bolt', 'type' => 'js',
            'description' => 'Chọn sản phẩm và lên lịch chương trình theo giờ Việt Nam.',
        ],
        'thong-bao-trang-chu' => [
            'label' => 'Thông báo trang chủ', 'icon' => 'bell', 'type' => 'js',
            'description' => 'Đăng nội dung nổi bật khi khách truy cập cửa hàng.',
        ],
        'doi-tra' => [
            'label' => 'Đổi trả', 'icon' => 'back', 'post' => true,
            'description' => 'Xem video và phản hồi cho khách. Việc hoàn tiền và nhập lại hàng thực hiện riêng.',
        ],
        'khach-hang' => [
            'label' => 'Khách hàng', 'icon' => 'users', 'type' => 'js',
            'description' => 'Xem danh sách tài khoản khách hàng.',
        ],
        'ho-tro' => [
            'label' => 'Hỗ trợ khách hàng', 'icon' => 'headphones', 'type' => 'js',
            'description' => 'Đọc và phản hồi các yêu cầu hỗ trợ của cửa hàng.',
        ],
        'nhac' => ['label'=>'Nhạc nền','icon'=>'headphones','type'=>'js','description'=>'Quản lý playlist và âm lượng cửa hàng.'],
        'bao-mat-tai-khoan' => ['label'=>'Bảo mật tài khoản','icon'=>'shield','type'=>'js','description'=>'Xác thực 2 lớp và quản lý phiên Admin.'],
        'he-thong' => ['label'=>'Quản lý hệ thống','icon'=>'settings','type'=>'js','description'=>'Sao lưu, kiểm tra dữ liệu và quản lý thư viện tệp.'],
        'hieu-suat' => ['label'=>'Hiệu suất','icon'=>'chart','type'=>'js','description'=>'Theo dõi dung lượng và thời gian tải thực tế.'],
        'mua-su-kien' => ['label'=>'Mùa & sự kiện','icon'=>'calendar','type'=>'js','description'=>'Chọn chủ đề, đặt lịch và quản lý hiệu ứng trên cửa hàng.'],
        'lien-he' => ['label'=>'Liên hệ quản trị', 'icon'=>'headphones', 'post'=>true, 'description'=>'Quản lý đường dẫn Facebook, Zalo và Messenger công khai.'],
        'doanh-nghiep' => ['label'=>'Vận hành doanh nghiệp','icon'=>'chart','type'=>'js','description'=>'Theo dõi vận hành, nhà cung cấp, phiếu nhập và lịch sử nhập hàng.'],
        'thuong-mai' => ['label'=>'Thương mại Pro','icon'=>'chart','type'=>'js','description'=>'Doanh thu theo kỳ, tồn kho và xuất báo cáo CSV.'],
        'bao-cao' => [
            'label' => 'Báo cáo', 'icon' => 'chart', 'type' => 'js', 'period' => true,
            'description' => 'Doanh thu tính theo ngày hoàn tất đơn.',
        ],
        'giao-dien' => [
            'label' => 'Quản lý giao diện', 'icon' => 'image', 'type' => 'js',
            'title' => 'Trung tâm giao diện',
            'description' => 'Chọn chức năng để tùy chỉnh màu sắc, banner, trang đăng nhập hoặc hỗ trợ.',
        ],
        'bao-tri' => ['label'=>'Bảo trì website','icon'=>'settings','type'=>'js','description'=>'Tạm khóa website đối với khách hàng và nhân viên; chỉ Admin truy cập.'],
        'bao-ve' => [
            'label' => 'Chống DDoS', 'icon' => 'shield', 'type' => 'js',
            'title' => 'Bảo vệ lưu lượng API',
            'description' => 'Bật/tắt giới hạn truy cập, theo dõi và giảm tải cho máy chủ.',
        ],
        'tai-khoan' => ['label'=>'Tài khoản & nhân viên','post'=>true,'icon'=>'users','description'=>'Quản lý quyền truy cập và trạng thái tài khoản khách hàng.'],
        'voucher' => ['label'=>'Voucher','post'=>true,'icon'=>'tag','description'=>'Thiết lập mã giảm giá, điều kiện và thời gian sử dụng.'],
        'thanh-toan' => ['label'=>'Thanh toán & hoàn tiền','post'=>true,'icon'=>'bag','description'=>'Theo dõi giao dịch và xử lý đối soát, hoàn tiền.'],
        'nhat-ky' => ['label'=>'Nhật ký quản trị','icon'=>'grid','description'=>'Theo dõi lịch sử thao tác của Admin và nhân viên.'],
        'smtp' => ['label'=>'Email OTP','icon'=>'mail','type'=>'js','description'=>'Kiểm tra cấu hình PHPMailer SMTP và thử gửi email.'],
        'cai-dat' => [
            'label' => 'Cài đặt', 'icon' => 'settings', 'type' => 'js',
            'title' => 'Tài khoản', 'description' => 'Thông tin tài khoản quản trị đang đăng nhập.',
        ],
    ],

    // Nhóm shop dành cho trang công khai. Mở mẫu bằng cách đổi false thành true.
    'khach-hang' => [
        'thuong-hieu' => ['label' => 'Thương hiệu', 'enabled' => false],
    ],
];
