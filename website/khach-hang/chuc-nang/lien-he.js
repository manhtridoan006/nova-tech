import { api } from "../../dung-chung/js/core.js?v=29";

const channels = {
  facebook: {label: "Facebook", description: "Trang cửa hàng", mark: "f"},
  zalo: {label: "Zalo", description: "Trao đổi qua Zalo", mark: "Z"},
  messenger: {label: "Messenger", description: "Nhắn tin trực tiếp", mark: "M"},
};

// Không dùng innerHTML với đường dẫn từ DB. Kiểm tra HTTPS thêm một lớp phía trình duyệt.
function contactLink(record) {
  if (!Object.prototype.hasOwnProperty.call(channels, record?.id) || typeof record.url !== "string") return null;
  let url;
  try { url = new URL(record.url); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const meta = channels[record.id];
  const link = document.createElement("a");
  link.className = "contact-channel";
  link.dataset.channel = record.id;
  link.href = url.href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", "Liên hệ qua " + meta.label + " (mở tab mới)");
  const icon = document.createElement("span");
  icon.className = "contact-channel-mark";
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = meta.mark;
  const copy = document.createElement("span");
  copy.className = "contact-channel-copy";
  const title = document.createElement("strong");
  title.textContent = meta.label;
  const description = document.createElement("small");
  description.textContent = meta.description;
  copy.append(title, description);
  const arrow = document.createElement("span");
  arrow.className = "contact-channel-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  link.append(icon, copy, arrow);
  return link;
}

export async function initContact() {
  const slots = document.querySelectorAll("[data-contact-slot]");
  if (!slots.length) return;
  // Liên hệ là tính năng tùy chọn, không làm ảnh hưởng đăng nhập, giỏ hàng hoặc hỗ trợ.
  try {
    const { channels: active } = await api("contact-channels");
    if (!Array.isArray(active)) return;
    const valid = active.map(contactLink).filter(Boolean);
    for (const slot of slots) {
      slot.hidden = true;
      const list = slot.querySelector("[data-contact-links]");
      if (!list) continue;
      list.replaceChildren(...valid.map(link => link.cloneNode(true)));
      if (valid.length) slot.hidden = false;
    }
  } catch (error) {
    console.warn("Không tải được kênh liên hệ:", error.message);
  }
}
