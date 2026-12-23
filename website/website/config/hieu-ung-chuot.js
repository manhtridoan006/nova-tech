// Cấu hình chung cho Admin và khách hàng. Cài đặt của người dùng vẫn được lưu
// riêng theo trình duyệt và theo đường dẫn cài đặt của website.
export const cursorConfig = Object.freeze({
  defaultEnabled: false,
  width: 12,       // độ rộng thân xoắn (px)
  length: 550,     // chiều dài tối đa (px)
  gap: 5,          // khoảng cách hai đầu (px)
  maxDpr: 1.5,     // giới hạn độ phân giải canvas để giảm bộ nhớ
  maxFps: 60       // không vẽ nhanh hơn 60 hình/giây trên màn hình tần số cao
});
