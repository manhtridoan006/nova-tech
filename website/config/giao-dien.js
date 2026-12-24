// Khai báo tất cả trang HTML và các tab cá nhân tại đây.
// file, styles và html tính từ thư mục gốc website.
// Có thể đặt enabled: false để tạm tắt; menu: "Tên mục" để đưa trang khách lên thanh danh mục.
// start là tên hàm export trong file, mặc định "default".
const commonStyles = ["dung-chung/css/base.css", "dung-chung/css/ho-tro.css", "dung-chung/css/thong-bao-trang-chu.css", "dung-chung/css/phan-trang.css", "dung-chung/css/hieu-ung-chuot.css", "dung-chung/css/giao-dien-trang.css", "dung-chung/css/bang-mau.css","dung-chung/css/fulfillment-v29.css"];
const shopBase = [...commonStyles, "khach-hang/css/layout.css"];
export const customerStyles = [...shopBase, "khach-hang/css/cua-hang.css"];
const adminBase = [...commonStyles, "admin/css/layout.css", "admin/css/don-hang.css", "admin/css/ho-tro.css"];
export const adminStyles = [...adminBase, "admin/css/quan-ly.css", "admin/css/marketing.css", "admin/css/giao-dien.css", "admin/css/bao-ve.css", "admin/css/trung-tam-giao-dien.css", "admin/css/he-thong.css","admin/css/nhac.css","admin/css/enterprise.css"];

export const pages = {
  "payment-return": {"html":"payment-return.html","area":"khach-hang","styles":customerStyles},
  "store": {"html": "index.html", "area": "khach-hang", "file": "khach-hang/giao-dien/trang-chu.js", "start": "default", "styles": customerStyles, "error": "store-status"},
  "product": {"html": "san-pham.html", "area": "khach-hang", "file": "khach-hang/giao-dien/san-pham.js", "start": "default", "styles": [...shopBase, "khach-hang/css/san-pham.css", "khach-hang/css/binh-luan.css", "khach-hang/css/cua-hang.css"], "error": "product-state"},
  "cart": {"html": "gio-hang.html", "area": "khach-hang", "file": "khach-hang/giao-dien/gio-hang.js", "start": "default", "styles": [...shopBase, "khach-hang/css/gio-hang.css", "khach-hang/css/cua-hang.css"], "error": "cart-error"},
  "login": {"html": "dang-nhap.html", "area": "khach-hang", "file": "khach-hang/giao-dien/dang-nhap.js", "start": "default", "styles": [...shopBase, "khach-hang/css/tai-khoan.css", "khach-hang/css/cua-hang.css"], "error": "auth-message"},
  "register": {"html": "dang-ky.html", "area": "khach-hang", "file": "khach-hang/giao-dien/dang-ky.js", "start": "default", "styles": [...shopBase, "khach-hang/css/tai-khoan.css", "khach-hang/css/cua-hang.css"], "error": "auth-message"},
  "support": {"html": "ho-tro.html", "area": "khach-hang", "file": "khach-hang/giao-dien/ho-tro.js", "start": "setupSupport", "styles": [...shopBase, "khach-hang/css/ho-tro.css", "khach-hang/css/cua-hang.css"], "error": "support-auth-state"},
  "profile": {"html": "trang-ca-nhan.html", "area": "khach-hang", "file": "khach-hang/ca-nhan/trang-ca-nhan.js", "start": "setupProfile", "styles": [...customerStyles, "khach-hang/css/trang-ca-nhan.css", "khach-hang/css/cat-anh.css"], "error": "profile-state"},
  "admin": {"html": "quan-ly.html", "area": "admin", "file": "admin/giao-dien/quan-ly.js", "start": "setupAdmin", "styles": adminStyles, "error": "admin-gate"},
  "admin-product": {"html": "quan-ly-san-pham.html", "area": "admin", "file": "admin/giao-dien/sua-san-pham.js", "start": "setupProductEditor", "styles": [...adminBase, "admin/css/san-pham.css", "admin/css/quan-ly.css"], "error": "editor-state"},
};

export const profileTabs = {
  "ho-so": {"icon": "user", "title": ["Hồ sơ cá nhân", "My profile"], "description": ["Cập nhật tên, ảnh và địa chỉ mặc định cho đơn hàng mới.", "Update your name, photo and delivery details for future orders."], "file": "khach-hang/ca-nhan/ho-so.js", "start": "settings", "customer": false},
  "don-hang": {"icon": "bag", "title": ["Lịch sử mua hàng", "My orders"], "description": ["Theo dõi đơn và xác nhận khi đã nhận hàng.", "Track your orders and confirm delivery."], "file": "khach-hang/ca-nhan/don-hang.js", "start": "purchases", "customer": true},
  "yeu-thich": {"icon": "heart", "title": ["Lịch sử yêu thích", "Favorites"], "description": ["Sản phẩm đã lưu và các lần thay đổi trong tài khoản.", "Your saved products and recent changes."], "file": "khach-hang/ca-nhan/yeu-thich.js", "start": "favorites", "customer": false},
  "doi-tra": {"icon": "back", "title": ["Đổi và trả hàng", "Exchanges & returns"], "description": ["Gửi yêu cầu và xem phản hồi của cửa hàng.", "Send a request and track the store’s response."], "file": "khach-hang/ca-nhan/doi-tra.js", "start": "returns", "customer": true},
  "ho-tro": {"icon": "headphones", "title": ["Phiếu hỗ trợ", "Support tickets"], "description": ["Liên hệ cửa hàng và xem các cuộc trao đổi.", "Contact the store and review your conversations."], "file": "khach-hang/ca-nhan/ho-tro.js", "start": "support", "customer": true},
  "thanh-vien": {"icon":"star","title":["Điểm thành viên","Membership points"],"description":["Xem điểm và hạng thành viên hiện tại.","View your points and membership tier."],"file":"khach-hang/ca-nhan/thanh-vien.js","start":"default","customer":true},
  "mat-khau": {"icon": "lock", "title": ["Đổi mật khẩu", "Change password"], "description": ["Xác nhận mật khẩu hiện tại để đặt mật khẩu mới.", "Enter your current password to set a new one."], "file": "khach-hang/ca-nhan/mat-khau.js", "start": "password", "customer": false},
};

export function siteUrl(path) {
  return new URL("../" + path, import.meta.url).href;
}

export async function loadHandler(entry) {
  if (!entry.file) return async () => {};
  const module = await import(siteUrl(entry.file) + "?v=29");
  const start = module[entry.start || "default"];
  if (typeof start !== "function") throw new Error("File giao diện thiếu hàm khởi tạo.");
  return start;
}
