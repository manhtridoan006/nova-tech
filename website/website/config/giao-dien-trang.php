<?php
declare(strict_types=1);
defined('STORE_API') || exit;

// Cấu hình mặc định khi chưa có bản tùy chỉnh. Chỉ dữ liệu hiển thị,
// không thay đổi các trường đăng nhập hay logic mua hàng/hỗ trợ.
return [
    'login' => [
        'layout' => 'left',
        'color_start' => '#250c49',
        'color_end' => '#5532aa',
        'accent' => '#6833eb',
        'hero_title' => 'Mua sắm dễ dàng hơn với tài khoản của bạn.',
        'benefit_one' => 'Theo dõi tiến độ giao hàng',
        'benefit_two' => 'Lưu thông tin cho lần mua tiếp theo',
        'title' => 'Đăng nhập',
        'description' => 'Chào mừng bạn quay lại {shop}.',
    ],
    'support' => [
        'layout' => 'faq-first',
        'color_start' => '#250c49',
        'color_end' => '#5532aa',
        'accent' => '#6833eb',
        'title' => 'Hỗ trợ khách hàng',
        'description' => 'Tìm câu trả lời về đơn hàng, giao hàng và tài khoản, hoặc gửi yêu cầu trực tiếp cho cửa hàng.',
        'faq_title' => 'Câu hỏi thường gặp',
        'form_title' => 'Gửi yêu cầu',
        'form_description' => 'Bạn có thể xem phản hồi ngay trên trang này.',
        'faq' => [
            ['question' => 'Tôi xem tiến độ đơn hàng ở đâu?', 'answer' => 'Mở biểu tượng tài khoản rồi chọn Đơn hàng của tôi để xem chi tiết và trạng thái giao hàng.'],
            ['question' => 'Khi nào tôi được miễn phí giao hàng?', 'answer' => 'Đơn từ 1.000.000 đ được miễn phí giao hàng. Đơn dưới mức này có phí 30.000 đ, hiển thị trong giỏ trước khi đặt hàng.'],
            ['question' => 'Cửa hàng nhận thanh toán thế nào?', 'answer' => 'Bạn thanh toán khi nhận hàng. Tổng tiền gồm tiền sản phẩm và phí giao hàng nếu có.'],
            ['question' => 'Tôi muốn đổi địa chỉ hoặc hủy đơn thì sao?', 'answer' => 'Vào Đơn hàng của tôi, chọn mã đơn đang chờ xác nhận để đổi địa chỉ hoặc hủy đơn. Nếu đơn đã được xác nhận, hãy gửi yêu cầu hỗ trợ kèm mã đơn.'],
            ['question' => 'Tôi gặp sự cố với tài khoản thì làm thế nào?', 'answer' => 'Nếu vẫn đăng nhập được, hãy gửi yêu cầu với chủ đề Tài khoản. Nếu đã quên mật khẩu, bạn cần liên hệ người quản trị cửa hàng để được hỗ trợ.'],
        ],
    ],
];
