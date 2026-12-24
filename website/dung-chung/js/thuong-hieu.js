// Nguồn thương hiệu chung cho mọi trang. HTML chỉ đánh dấu các vị trí
// thuộc shop, không tìm/thay tên trong dữ liệu sản phẩm hay nội dung khách hàng.
import { translateUI } from "./ngon-ngu.js?v=29";
import { api } from "./api.js?v=29";

const DEFAULT_NAME = "code lỏ store";
const DEFAULT_LOGO = "assets/brand/code-lo.svg";
const DEFAULT_TAGLINE = "By 5 coder lỏ cùng hợp tác phát triển";
const HEX_RE = /^#[0-9a-f]{6}$/i;
const selector = "[data-shop-name], [data-shop-tagline], [data-shop-logo], [data-shop-label-prefix], a.logo[aria-label], a.admin-logo[aria-label], link[rel~='icon']";
const syncKey = "code-lo:branding:" + new URL(".", location.href).pathname;
const BRAND_CACHE=syncKey+":public";
const logoSources = new WeakMap();
let current = {
  name: DEFAULT_NAME, tagline: DEFAULT_TAGLINE, nameColor: "",
  nameColorDark: "", accentColor: "", logo: DEFAULT_LOGO
};
let titleParts = document.title.split(/code\s*l[ỏò]\s*store/gi);
if (titleParts.length === 1) titleParts = [document.title + " · ", ""];
let started = false, request = 0, inFlight = null;
let titleIsData=false;

function safeHex(value) {
  const clean = String(value || "").trim();
  return HEX_RE.test(clean) ? clean.toLowerCase() : "";
}

function normalize(branding) {
  return {
    name: String(branding.shop_name || DEFAULT_NAME).trim() || DEFAULT_NAME,
    tagline: String(branding.shop_tagline ?? ""),
    nameColor: safeHex(branding.name_color),
    nameColorDark: safeHex(branding.name_color_dark),
    accentColor: safeHex(branding.accent_color),
    logo: branding.logo_url || DEFAULT_LOGO
  };
}

function renderTitle() {
  const title = titleParts.map(part=>titleIsData?part:part.split(" · ").map(x=>translateUI(x)).join(" · ")).join(current.name);
  if (document.title !== title) document.title = title;
}

// Sử dụng hàm này thay vì ghi document.title khi đổi tab/hiển thị sản phẩm.
export function setBrandTitle(title, isData=false) {
  titleIsData=isData;
  titleParts = [String(title) + " · ", ""];
  renderTitle();
}

function renderShopName(el) {
  const isLogo = Boolean(el.closest(".logo, .admin-logo"));
  const main = isLogo ? (el.closest(".admin-logo") ? current.nameColorDark : current.nameColor) : "";
  const color = isLogo ? (current.accentColor || main) : "";
  if (el.style.color !== main) el.style.color = main;
  const words = current.name.split(/\s+/);
  if (!el.hasAttribute("data-brand-split") || words.length <= 1) {
    if (el.textContent !== current.name || el.childElementCount) el.textContent = current.name;
    return;
  }
  const last = words.pop();
  const prefix = words.join(" ") + " ";
  let bold = el.querySelector(":scope > b");
  if (!bold || el.textContent !== prefix + last) {
    bold = document.createElement("b");
    bold.textContent = last;
    el.replaceChildren(prefix, bold);
  }
  if (color !== bold.style.color) bold.style.color = color;
}

function renderLogo(img) {
  if (!img.dataset.defaultSrc) img.dataset.defaultSrc = img.getAttribute("src") || DEFAULT_LOGO;
  const desired = current.logo === DEFAULT_LOGO ? img.dataset.defaultSrc : current.logo;
  if (img.alt !== current.name) img.alt = current.name;
  if (logoSources.get(img) === desired) return;
  logoSources.set(img, desired);
  const fallback = img.dataset.defaultSrc;
  img.onerror = () => {
    img.onerror = null;
    if (img.getAttribute("src") !== fallback) img.src = fallback;
  };
  if (img.getAttribute("src") !== desired) img.src = desired;
}

function renderElement(el) {
  if (el.hasAttribute("data-shop-name")) renderShopName(el);
  if (el.hasAttribute("data-shop-tagline") && el.textContent !== current.tagline) el.textContent = current.tagline;
  if (el.hasAttribute("data-shop-logo")) renderLogo(el);
  if (el.hasAttribute("data-shop-label-prefix")) el.setAttribute("aria-label", el.dataset.shopLabelPrefix + current.name);
  if (el.matches("a.logo[aria-label], a.admin-logo[aria-label]")) {
    el.setAttribute("aria-label", current.name + (el.classList.contains("admin-logo") ? ", quản trị" : ", trang chủ"));
  }
  if (el.matches("link[rel~='icon']")) {
    if (!el.dataset.defaultHref) el.dataset.defaultHref = el.getAttribute("href") || DEFAULT_LOGO;
    const href = current.logo === DEFAULT_LOGO ? el.dataset.defaultHref : current.logo;
    if (el.getAttribute("href") !== href) el.setAttribute("href", href);
  }
}

function renderBranding(root = document) {
  if (root.nodeType === 1 && root.matches(selector)) renderElement(root);
  root.querySelectorAll(selector).forEach(renderElement);
}

function acceptBranding(branding) {
  if (!branding) return;
  current = normalize(branding);
  try{localStorage.setItem(BRAND_CACHE,JSON.stringify(branding));}catch{}
  renderBranding();
  renderTitle();
}

// Lỗi mạng không làm mất thương hiệu đã tải thành công.
export function applyBranding(force = false) {
  if (inFlight && !force) return inFlight;
  const sequence = ++request;
  const pending = api("branding").then(({ branding }) => {
    if (sequence === request) acceptBranding(branding);
  }).catch(() => {}).finally(() => {
    if (inFlight === pending) inFlight = null;
  });
  inFlight = pending;
  return pending;
}

// Dùng chính phản hồi vừa lưu, không chờ GET khác và không để GET cũ ghi đè.
export function publishBranding(branding) {
  if (!branding) return;
  ++request;
  inFlight = null;
  acceptBranding(branding);
  try {
    // Tín hiệu không chứa dữ liệu cá nhân; phân biệt các shop trên cùng localhost.
    localStorage.setItem(syncKey, Date.now() + ":" + Math.random());
  } catch {}
}

export function initBranding() {
  if (started) return applyBranding();
  started = true;
  window.addEventListener("site:language-changed",renderTitle);
  try{const saved=JSON.parse(localStorage.getItem(BRAND_CACHE)||"null");if(saved)acceptBranding(saved);}catch{}

  // Các tab, module và hộp thoại có thể được tạo sau khi đã tải thương hiệu.
  // Chỉ quét các phần tử mới; không đụng vào nội dung sản phẩm/người dùng.
  const observer = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType === 1 && node.isConnected) renderBranding(node);
      }
    }
  });
  observer.observe(document.documentElement, {childList: true, subtree: true});

  window.addEventListener("storage", event => {
    if (event.key === syncKey) applyBranding(true);
  });
  window.addEventListener("focus", () => applyBranding());
  window.addEventListener("pageshow", event => { if (event.persisted) applyBranding(true); });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) applyBranding();
  });
  // Cập nhật cả trang đang mở trên thiết bị khác; ngừng làm mới khi tab ẩn.
  setInterval(() => { if (!document.hidden) applyBranding(); }, 30000);
  return applyBranding();
}
