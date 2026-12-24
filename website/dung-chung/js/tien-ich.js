const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" });
const formatMoney = value => money.format(value);
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short"
});
const showDate = value => dateFormat.format(new Date(value.replace(" ", "T") + "+07:00"));
const normalize = value => value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/đ/g, "d").trim();
const escapeText = value => String(value ?? "").replace(/[&<>"']/g, letter => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[letter]);
const orderCode = id => "NVT-" + String(id).padStart(4, "0");
const byId = id => document.getElementById(id);

const states = {
  pending: ["Chờ xác nhận", "amber", ["confirmed", "cancelled"]],
  confirmed: ["Đã xác nhận", "purple", ["shipping", "cancelled"]],
  shipping: ["Đang giao", "purple", ["completed", "cancelled"]],
  completed: ["Hoàn tất", "green", []],
  cancelled: ["Đã hủy", "amber", []]
};
const categories = ["Điện thoại", "Laptop", "Âm thanh", "Đồng hồ", "Phụ kiện"];
export {categories, states, normalize, byId, escapeText, orderCode, formatMoney, showDate};
