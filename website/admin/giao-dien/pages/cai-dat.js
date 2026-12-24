import { api, escapeText } from "../../../dung-chung/js/core.js?v=29";
import { publishBranding } from "../../../dung-chung/js/thuong-hieu.js?v=29";

const DEFAULT_LOGO = "assets/brand/code-lo.svg";
const DEFAULT_NAME = "code lỏ store";
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_EXTS = /\.(jpe?g|png|webp|svg)$/i;
const HEX_RE = /^#[0-9a-f]{6}$/i;
const STYLE_ID = "brand-settings-styles";

const COLOR_FIELDS = [
  {
    key: "name_color",
    label: "Nền sáng (trang khách)",
    hint: "Header & footer cửa hàng",
    fallback: "#241952",
    presets: ["#241952", "#632df0", "#e11d48", "#ea580c", "#059669", "#0284c7", "#111827"],
  },
  {
    key: "name_color_dark",
    label: "Nền tối (sidebar quản trị)",
    hint: "Thanh menu bên trái",
    fallback: "#ffffff",
    presets: ["#ffffff", "#fde047", "#fb923c", "#f472b6", "#67e8f9", "#86efac", "#c4b5fd"],
  },
  {
    key: "accent_color",
    label: "Từ cuối in đậm (tùy chọn)",
    hint: "Tô riêng từ cuối của tên shop",
    fallback: "#f59e0b",
    presets: ["#f59e0b", "#ef4444", "#632df0", "#ec4899", "#10b981", "#06b6d4", "#eab308"],
  },
];

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    .bc-root {
      --bc-primary: #632df0;
      --bc-primary-hover: #5221d6;
      --bc-primary-soft: #f2edff;
      --bc-border: #e5e0f4;
      --bc-text: #1b1633;
      --bc-muted: #696380;
      --bc-surface: #ffffff;
      --bc-subtle: #faf9fe;
      --bc-success-bg: #ecfdf3;
      --bc-success-text: #15803d;
      --bc-success-border: #bbf7d0;
      --bc-error-bg: #fef2f2;
      --bc-error-text: #b91c1c;
      --bc-error-border: #fecaca;
      --bc-warn-bg: #fff8eb;
      --bc-warn-text: #b45309;
      display: grid;
      gap: 24px;
      color: var(--bc-text);
    }
    .bc-root [hidden] { display: none !important; }
    .bc-card {
      background: var(--bc-surface);
      border: 1px solid var(--bc-border);
      border-radius: 16px;
      padding: 22px;
    }
    .bc-account-card {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .bc-account-main {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }
    .bc-admin-avatar {
      width: 48px;
      height: 48px;
      border-radius: 14px;
      background: linear-gradient(135deg, #632df0, #8a5cf6);
      color: #fff;
      font-weight: 700;
      font-size: 18px;
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .bc-account-info h3 {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: var(--bc-text);
    }
    .bc-account-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 3px;
      font-size: 13.5px;
      color: var(--bc-muted);
    }
    .bc-role-pill {
      display: inline-flex;
      align-items: center;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--bc-primary-soft);
      color: var(--bc-primary);
      font-size: 11.5px;
      font-weight: 600;
    }
    .bc-card-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 20px;
      padding-bottom: 14px;
      border-bottom: 1px solid #efecf8;
    }
    .bc-card-head h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 700;
      color: var(--bc-text);
    }
    .bc-card-head p {
      margin: 4px 0 0;
      font-size: 13.5px;
      color: var(--bc-muted);
    }
    .bc-dirty-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 10px;
      border-radius: 999px;
      background: var(--bc-warn-bg);
      color: var(--bc-warn-text);
      border: 1px solid #fde68a;
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
    }
    .bc-dirty-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #f59e0b;
    }
    .bc-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
      gap: 24px;
      align-items: start;
    }
    .bc-form {
      display: grid;
      gap: 16px;
    }
    .bc-field {
      display: grid;
      gap: 6px;
    }
    .bc-label-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13.5px;
      font-weight: 600;
      color: var(--bc-text);
    }
    .bc-counter {
      font-size: 12px;
      font-weight: 500;
      color: var(--bc-muted);
      font-variant-numeric: tabular-nums;
    }
    .bc-counter.is-near { color: #d97706; font-weight: 600; }
    .bc-input {
      box-sizing: border-box;
      width: 100%;
      height: 44px;
      padding: 0 14px;
      border: 1px solid var(--bc-border);
      border-radius: 10px;
      background: #fff;
      color: var(--bc-text);
      font: inherit;
      font-size: 14px;
      transition: border-color 0.15s ease, box-shadow 0.15s ease;
    }
    .bc-input::placeholder { color: #9c96b2; }
    .bc-input:focus {
      outline: none;
      border-color: var(--bc-primary);
      box-shadow: 0 0 0 3px rgba(99, 45, 240, 0.14);
    }

    /* Color picker section */
    .bc-color-box {
      display: grid;
      gap: 12px;
      padding: 14px;
      border-radius: 12px;
      background: var(--bc-subtle);
      border: 1px solid #eae6f6;
    }
    .bc-link-btn {
      border: 0;
      background: transparent;
      padding: 2px 6px;
      border-radius: 6px;
      color: var(--bc-primary);
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    .bc-link-btn:hover:not(:disabled) { background: var(--bc-primary-soft); }
    .bc-link-btn:disabled { color: #a7a0bc; cursor: not-allowed; }
    .bc-color-item {
      display: grid;
      gap: 8px;
      padding: 10px 12px;
      border-radius: 10px;
      background: #fff;
      border: 1px solid #ece8f7;
    }
    .bc-color-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }
    .bc-color-meta {
      min-width: 140px;
      flex: 1;
    }
    .bc-color-meta strong {
      display: block;
      font-size: 13px;
      color: var(--bc-text);
    }
    .bc-color-meta small {
      display: block;
      font-size: 11.5px;
      color: var(--bc-muted);
      margin-top: 1px;
    }
    .bc-color-controls {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .bc-color-picker {
      width: 38px;
      height: 36px;
      padding: 2px;
      border: 1px solid var(--bc-border);
      border-radius: 9px;
      background: #fff;
      cursor: pointer;
      flex-shrink: 0;
    }
    .bc-color-picker::-webkit-color-swatch-wrapper { padding: 0; }
    .bc-color-picker::-webkit-color-swatch { border: 0; border-radius: 6px; }
    .bc-hex-input {
      box-sizing: border-box;
      width: 96px;
      height: 36px;
      padding: 0 10px;
      border: 1px solid var(--bc-border);
      border-radius: 9px;
      font: inherit;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 12.5px;
      color: var(--bc-text);
      background: #fff;
    }
    .bc-hex-input:focus {
      outline: none;
      border-color: var(--bc-primary);
      box-shadow: 0 0 0 3px rgba(99, 45, 240, 0.14);
    }
    .bc-hex-input.is-invalid {
      border-color: #dc2626;
      box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.12);
    }
    .bc-swatches {
      display: flex;
      align-items: center;
      gap: 7px;
      flex-wrap: wrap;
    }
    .bc-swatch {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      border: 1px solid rgba(27, 22, 51, 0.18);
      padding: 0;
      cursor: pointer;
      transition: transform 0.12s ease, box-shadow 0.12s ease;
    }
    .bc-swatch:hover { transform: scale(1.12); }
    .bc-swatch.is-active {
      box-shadow: 0 0 0 2px #fff, 0 0 0 4px var(--bc-primary);
    }
    .bc-color-note {
      margin: 0;
      padding: 8px 10px;
      border-radius: 8px;
      font-size: 12.5px;
      line-height: 1.4;
      border: 1px solid transparent;
    }
    .bc-color-note.is-warn {
      background: var(--bc-warn-bg);
      color: var(--bc-warn-text);
      border-color: #fde68a;
    }
    .bc-color-note.is-error {
      background: var(--bc-error-bg);
      color: var(--bc-error-text);
      border-color: var(--bc-error-border);
    }

    .bc-dropzone {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 16px;
      border: 1.5px dashed #c8bce9;
      border-radius: 12px;
      background: var(--bc-subtle);
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
    }
    .bc-dropzone:hover,
    .bc-dropzone:focus-visible,
    .bc-dropzone.is-dragging {
      outline: none;
      border-color: var(--bc-primary);
      background: var(--bc-primary-soft);
    }
    .bc-dropzone.is-dragging { transform: scale(1.005); }
    .bc-upload-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      background: #fff;
      border: 1px solid var(--bc-border);
      color: var(--bc-primary);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .bc-drop-copy strong {
      display: block;
      font-size: 13.5px;
      color: var(--bc-text);
    }
    .bc-drop-copy span {
      display: block;
      margin-top: 2px;
      font-size: 12.5px;
      color: var(--bc-muted);
    }
    .bc-file-chip {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: 10px;
      background: #f5f2ff;
      border: 1px solid #dfd6fb;
    }
    .bc-file-chip img {
      width: 38px;
      height: 38px;
      border-radius: 8px;
      object-fit: contain;
      background: #fff;
      border: 1px solid var(--bc-border);
      flex-shrink: 0;
    }
    .bc-file-meta { min-width: 0; flex: 1; }
    .bc-file-meta strong {
      display: block;
      font-size: 13px;
      color: var(--bc-text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .bc-file-meta small {
      display: block;
      font-size: 12px;
      color: var(--bc-muted);
      margin-top: 1px;
    }
    .bc-chip-clear {
      border: 0;
      background: transparent;
      color: #b91c1c;
      font: inherit;
      font-size: 12.5px;
      font-weight: 600;
      padding: 6px 10px;
      border-radius: 8px;
      cursor: pointer;
    }
    .bc-chip-clear:hover { background: rgba(185, 28, 28, 0.08); }
    .bc-toggle-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid #ece8f7;
      background: #fff;
      font-size: 13px;
      color: var(--bc-text);
      cursor: pointer;
      user-select: none;
    }
    .bc-toggle-row input {
      width: 16px;
      height: 16px;
      margin: 0;
      accent-color: var(--bc-primary);
      cursor: pointer;
    }
    .bc-toggle-row.is-disabled { opacity: 0.55; cursor: not-allowed; }
    .bc-toggle-row.is-disabled input { cursor: not-allowed; }
    .bc-status {
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 13.5px;
      font-weight: 500;
      border: 1px solid transparent;
    }
    .bc-status.is-info {
      background: var(--bc-primary-soft);
      color: var(--bc-primary);
      border-color: #dfd6fb;
    }
    .bc-status.is-success {
      background: var(--bc-success-bg);
      color: var(--bc-success-text);
      border-color: var(--bc-success-border);
    }
    .bc-status.is-error {
      background: var(--bc-error-bg);
      color: var(--bc-error-text);
      border-color: var(--bc-error-border);
    }
    .bc-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      padding-top: 4px;
    }
    .bc-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      height: 42px;
      padding: 0 18px;
      border-radius: 10px;
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s ease;
    }
    .bc-btn-primary {
      border: 0;
      background: var(--bc-primary);
      color: #fff;
    }
    .bc-btn-primary:hover:not(:disabled) { background: var(--bc-primary-hover); }
    .bc-btn-ghost {
      border: 1px solid var(--bc-border);
      background: #fff;
      color: var(--bc-text);
    }
    .bc-btn-ghost:hover:not(:disabled) { background: var(--bc-subtle); border-color: #cfc6ee; }
    .bc-btn:disabled { opacity: 0.55; cursor: not-allowed; }
    .bc-spinner {
      width: 15px;
      height: 15px;
      border: 2px solid rgba(255, 255, 255, 0.35);
      border-top-color: #fff;
      border-radius: 50%;
      animation: bc-spin 0.7s linear infinite;
    }
    @keyframes bc-spin { to { transform: rotate(360deg); } }

    .bc-preview-panel {
      position: sticky;
      top: 16px;
      display: grid;
      gap: 14px;
      padding: 16px;
      border-radius: 14px;
      background: var(--bc-subtle);
      border: 1px solid #eae6f6;
    }
    .bc-preview-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .bc-preview-top h3 {
      margin: 0;
      font-size: 14px;
      font-weight: 700;
      color: var(--bc-text);
    }
    .bc-mode-badge {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11.5px;
      font-weight: 600;
    }
    .bc-mode-badge[data-tone="default"] { background: #eef0f5; color: #4b5563; }
    .bc-mode-badge[data-tone="custom"] { background: #ecfdf3; color: #15803d; }
    .bc-mode-badge[data-tone="pending"] { background: #f2edff; color: #632df0; }
    .bc-mode-badge[data-tone="warn"] { background: #fff8eb; color: #b45309; }

    .bc-mock-label {
      display: block;
      margin-bottom: 6px;
      font-size: 11.5px;
      font-weight: 600;
      letter-spacing: 0.03em;
      text-transform: uppercase;
      color: var(--bc-muted);
    }
    .bc-mock-admin {
      padding: 14px 16px;
      border-radius: 12px;
      background: linear-gradient(155deg, #251952 0%, #342173 100%);
      display: flex;
      align-items: center;
      gap: 11px;
      min-width: 0;
    }
    .bc-mock-admin img,
    .bc-mock-shop img {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      object-fit: contain;
      flex-shrink: 0;
      background: rgba(255, 255, 255, 0.08);
    }
    .bc-mock-shop img { background: #f5f3fb; }
    .bc-mock-text { min-width: 0; }
    .bc-mock-text strong {
      display: block;
      font-size: 15px;
      font-weight: 600;
      line-height: 1.25;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .bc-mock-text strong b { font-weight: 800; }
    .bc-mock-text small {
      display: block;
      margin-top: 2px;
      font-size: 11.5px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .bc-mock-admin .bc-mock-text strong { color: #fff; }
    .bc-mock-admin .bc-mock-text small { color: rgba(255, 255, 255, 0.72); }

    .bc-mock-shop {
      padding: 12px 14px;
      border-radius: 12px;
      background: #fff;
      border: 1px solid var(--bc-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .bc-mock-shop-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex: 1;
    }
    .bc-mock-shop .bc-mock-text strong { color: #241952; }
    .bc-mock-shop .bc-mock-text small { color: var(--bc-muted); }
    .bc-mock-search {
      width: 82px;
      height: 28px;
      border-radius: 999px;
      background: #f3f1fa;
      border: 1px solid #e7e2f4;
      flex-shrink: 0;
      display: grid;
      place-items: center end;
      padding: 0 3px;
    }
    .bc-mock-search::after {
      content: "";
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: var(--bc-primary);
    }

    .bc-mock-tab-bar {
      padding: 8px 10px 0;
      border-radius: 10px;
      background: #e9e6f3;
    }
    .bc-mock-tab {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      max-width: 100%;
      padding: 7px 12px;
      border-radius: 8px 8px 0 0;
      background: #fff;
      font-size: 12px;
      font-weight: 500;
      color: var(--bc-text);
      box-shadow: 0 -1px 0 rgba(0, 0, 0, 0.04);
    }
    .bc-mock-tab img {
      width: 16px;
      height: 16px;
      border-radius: 4px;
      object-fit: contain;
      flex-shrink: 0;
    }
    .bc-mock-tab span {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .bc-tip {
      margin: 0;
      padding: 10px 12px;
      border-radius: 10px;
      background: #fff;
      border: 1px solid #ece8f7;
      font-size: 12.5px;
      line-height: 1.45;
      color: var(--bc-muted);
    }
    .bc-tip strong { color: var(--bc-text); }

    @media (max-width: 960px) {
      .bc-grid { grid-template-columns: 1fr; }
      .bc-preview-panel { position: static; }
    }
    @media (max-width: 520px) {
      .bc-card { padding: 16px; }
      .bc-mock-search { display: none; }
      .bc-actions .bc-btn { flex: 1; }
    }
  `;
  document.head.append(style);
}

function safeHex(val) {
  const clean = String(val || "").trim();
  return HEX_RE.test(clean) ? clean.toLowerCase() : "";
}

function hexLuminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const toLin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function contrastRatio(hexA, hexB) {
  const a = hexLuminance(hexA);
  const b = hexLuminance(hexB);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function renderSplitName(el, rawName, mainColor = "", accentColor = "") {
  const clean = (rawName || DEFAULT_NAME).trim();
  el.style.color = mainColor || "";
  const parts = clean.split(/\s+/);
  if (parts.length <= 1) {
    el.textContent = clean;
    return;
  }
  const last = parts.pop();
  const bold = document.createElement("b");
  bold.textContent = last;
  bold.style.color = accentColor || mainColor || "";
  el.replaceChildren(parts.join(" ") + " ", bold);
}

function getInitial(name) {
  const trimmed = String(name || "?").trim();
  return (Array.from(trimmed)[0] || "?").toUpperCase();
}

function renderColorField(field) {
  const swatches = field.presets
    .map(
      (hex) =>
        `<button type="button" class="bc-swatch" data-color-key="${field.key}" data-color="${hex}" style="background:${hex};" title="${hex}" aria-label="Chọn màu ${hex}"></button>`
    )
    .join("");
  return `
    <div class="bc-color-item" data-color-box="${field.key}">
      <div class="bc-color-top">
        <div class="bc-color-meta">
          <strong>${field.label}</strong>
          <small>${field.hint}</small>
        </div>
        <div class="bc-color-controls">
          <input type="color" class="bc-color-picker" data-picker="${field.key}" value="${field.fallback}" aria-label="Chọn ${field.label}">
          <input type="text" class="bc-hex-input" data-hex="${field.key}" maxlength="7" placeholder="Mặc định" spellcheck="false" autocomplete="off" aria-label="Mã HEX ${field.label}">
          <button type="button" class="bc-link-btn" data-reset-color="${field.key}" disabled>Đặt lại</button>
        </div>
      </div>
      <div class="bc-swatches">${swatches}</div>
    </div>
  `;
}

export default function render({ user, detail }) {
  ensureStyles();

  const initial = escapeText(getInitial(user.name));
  const colorFieldsHtml = COLOR_FIELDS.map(renderColorField).join("");

  detail.innerHTML = `
    <div class="bc-root">
      <section class="bc-card bc-account-card" aria-label="Thông tin quản trị viên">
        <div class="bc-account-main">
          <div class="bc-admin-avatar" aria-hidden="true">${initial}</div>
          <div class="bc-account-info">
            <h3>${escapeText(user.name)}</h3>
            <div class="bc-account-meta">
              <span>${escapeText(user.email)}</span>
              <span class="bc-role-pill">Quản trị viên</span>
            </div>
          </div>
        </div>
        <a class="bc-btn bc-btn-ghost" href="trang-ca-nhan.html">Cập nhật hồ sơ & mật khẩu</a>
      </section>

      <section class="bc-card" aria-labelledby="bc-heading">
        <div class="bc-card-head">
          <div>
            <h2 id="bc-heading">Thương hiệu cửa hàng</h2>
            <p>Tùy chỉnh tên shop, màu chữ, tagline và logo. Tự động đồng bộ trên trang khách, quản trị và tab trình duyệt.</p>
          </div>
          <span class="bc-dirty-badge" id="bc-dirty-badge" hidden>
            <span class="bc-dirty-dot" aria-hidden="true"></span>
            Chưa lưu thay đổi
          </span>
        </div>

        <div class="bc-grid">
          <form id="branding-form" class="bc-form" novalidate>
            <div class="bc-field">
              <label class="bc-label-row" for="bc-shop-name">
                <span>Tên shop</span>
                <span class="bc-counter" id="bc-name-count">0 / 100</span>
              </label>
              <input class="bc-input" id="bc-shop-name" type="text" name="shop_name" maxlength="100" required placeholder="Ví dụ: code lỏ store">
            </div>

            <div class="bc-field">
              <label class="bc-label-row" for="bc-shop-tagline">
                <span>Mô tả ngắn (tagline)</span>
                <span class="bc-counter" id="bc-tagline-count">0 / 150</span>
              </label>
              <input class="bc-input" id="bc-shop-tagline" type="text" name="shop_tagline" maxlength="150" placeholder="Hiển thị ngay dưới tên shop">
            </div>

            <div class="bc-field">
              <div class="bc-label-row">
                <span>Màu chữ tên shop</span>
                <button type="button" class="bc-link-btn" id="bc-colors-reset-all" disabled>Mặc định tất cả</button>
              </div>
              <div class="bc-color-box">
                ${colorFieldsHtml}
                <p class="bc-color-note" id="bc-color-note" role="status" hidden></p>
              </div>
            </div>

            <div class="bc-field">
              <span class="bc-label-row">
                <span>Logo shop</span>
                <span class="bc-counter">JPG · PNG · WebP</span>
              </span>
              <input id="bc-logo-input" type="file" name="logo" accept="image/jpeg,image/png,image/webp" hidden>
              <div class="bc-dropzone" id="bc-dropzone" role="button" tabindex="0" aria-label="Chọn hoặc kéo thả file logo">
                <div class="bc-upload-icon" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="17 8 12 3 7 8"/>
                    <line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                </div>
                <div class="bc-drop-copy">
                  <strong>Kéo thả logo vào đây hoặc bấm để chọn tệp</strong>
                  <span>Dung lượng tối đa 2 MB · Tự động thu phóng sắc nét</span>
                </div>
              </div>

              <div class="bc-file-chip" id="bc-file-chip" hidden>
                <img id="bc-chip-thumb" alt="Ảnh đã chọn">
                <div class="bc-file-meta">
                  <strong id="bc-chip-name"></strong>
                  <small id="bc-chip-info"></small>
                </div>
                <button type="button" class="bc-chip-clear" id="bc-chip-clear">Bỏ chọn</button>
              </div>

              <label class="bc-toggle-row is-disabled" id="bc-remove-row">
                <input type="checkbox" name="remove_logo" value="1" disabled>
                <span>Gỡ logo hiện tại (quay về logo mặc định)</span>
              </label>
            </div>

            <div class="bc-status" id="branding-status" role="status" aria-live="polite" hidden></div>

            <div class="bc-actions">
              <button type="submit" class="bc-btn bc-btn-primary" id="bc-save-btn" disabled>
                <span class="bc-spinner" id="bc-spinner" hidden></span>
                <span id="bc-save-label">Lưu thương hiệu</span>
              </button>
              <button type="button" class="bc-btn bc-btn-ghost" id="bc-reset-btn" disabled>Hoàn tác</button>
            </div>
          </form>

          <aside class="bc-preview-panel" aria-label="Xem trước thương hiệu trực tiếp">
            <div class="bc-preview-top">
              <h3>Xem trước trực tiếp</h3>
              <span class="bc-mode-badge" id="bc-mode-badge" data-tone="default">Logo mặc định</span>
            </div>

            <div>
              <span class="bc-mock-label">Sidebar Quản trị</span>
              <div class="bc-mock-admin">
                <img id="bc-prev-admin-logo" src="${DEFAULT_LOGO}" alt="">
                <div class="bc-mock-text">
                  <strong id="bc-prev-admin-name"></strong>
                  <small id="bc-prev-admin-tag"></small>
                </div>
              </div>
            </div>

            <div>
              <span class="bc-mock-label">Header Cửa hàng</span>
              <div class="bc-mock-shop">
                <div class="bc-mock-shop-brand">
                  <img id="bc-prev-shop-logo" src="${DEFAULT_LOGO}" alt="">
                  <div class="bc-mock-text">
                    <strong id="bc-prev-shop-name"></strong>
                    <small id="bc-prev-shop-tag"></small>
                  </div>
                </div>
                <div class="bc-mock-search" aria-hidden="true"></div>
              </div>
            </div>

            <div>
              <span class="bc-mock-label">Tab trình duyệt</span>
              <div class="bc-mock-tab-bar">
                <div class="bc-mock-tab">
                  <img id="bc-prev-tab-icon" src="${DEFAULT_LOGO}" alt="">
                  <span id="bc-prev-tab-title"></span>
                </div>
              </div>
            </div>

            <p class="bc-tip">
              <strong>Mẹo:</strong> Dùng logo vuông (gợi ý <strong>512 × 512 px</strong>) nền trong suốt định dạng <strong>PNG</strong> để hiển thị cân đối trên cả nền tối lẫn nền sáng.
            </p>
          </aside>
        </div>
      </section>
    </div>
  `;

  const form = detail.querySelector("#branding-form");
  const nameInput = form.elements.shop_name;
  const taglineInput = form.elements.shop_tagline;
  const fileInput = detail.querySelector("#bc-logo-input");
  const removeCheckbox = form.elements.remove_logo;
  const removeRow = detail.querySelector("#bc-remove-row");
  const dropzone = detail.querySelector("#bc-dropzone");
  const fileChip = detail.querySelector("#bc-file-chip");
  const chipThumb = detail.querySelector("#bc-chip-thumb");
  const chipName = detail.querySelector("#bc-chip-name");
  const chipInfo = detail.querySelector("#bc-chip-info");
  const chipClear = detail.querySelector("#bc-chip-clear");
  const statusEl = detail.querySelector("#branding-status");
  const colorNoteEl = detail.querySelector("#bc-color-note");
  const resetAllColorsBtn = detail.querySelector("#bc-colors-reset-all");
  const dirtyBadge = detail.querySelector("#bc-dirty-badge");
  const saveBtn = detail.querySelector("#bc-save-btn");
  const saveLabel = detail.querySelector("#bc-save-label");
  const spinner = detail.querySelector("#bc-spinner");
  const resetBtn = detail.querySelector("#bc-reset-btn");
  const nameCount = detail.querySelector("#bc-name-count");
  const taglineCount = detail.querySelector("#bc-tagline-count");
  const modeBadge = detail.querySelector("#bc-mode-badge");

  const prevAdminLogo = detail.querySelector("#bc-prev-admin-logo");
  const prevShopLogo = detail.querySelector("#bc-prev-shop-logo");
  const prevTabIcon = detail.querySelector("#bc-prev-tab-icon");
  const prevAdminName = detail.querySelector("#bc-prev-admin-name");
  const prevShopName = detail.querySelector("#bc-prev-shop-name");
  const prevAdminTag = detail.querySelector("#bc-prev-admin-tag");
  const prevShopTag = detail.querySelector("#bc-prev-shop-tag");
  const prevTabTitle = detail.querySelector("#bc-prev-tab-title");

  const colorEls = Object.fromEntries(
    COLOR_FIELDS.map((field) => [
      field.key,
      {
        field,
        picker: form.querySelector(`[data-picker="${field.key}"]`),
        hex: form.querySelector(`[data-hex="${field.key}"]`),
        reset: form.querySelector(`[data-reset-color="${field.key}"]`),
        swatches: Array.from(form.querySelectorAll(`[data-color-key="${field.key}"]`)),
      },
    ])
  );

  const saved = {
    shop_name: DEFAULT_NAME,
    shop_tagline: "",
    name_color: "",
    name_color_dark: "",
    accent_color: "",
    logo_url: "",
    has_logo: false,
  };

  const draftColors = {
    name_color: "",
    name_color_dark: "",
    accent_color: "",
  };
  const invalidColors = new Set();

  let selectedFile = null;
  let objectUrl = null;
  let saving = false;
  let dragDepth = 0;

  const setStatus = (text, tone = "info") => {
    if (!text) {
      statusEl.hidden = true;
      statusEl.textContent = "";
      return;
    }
    statusEl.hidden = false;
    statusEl.className = `bc-status is-${tone}`;
    statusEl.textContent = text;
  };

  const revokePreview = () => {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
  };

  const applyImgSafe = (img, src) => {
    img.dataset.fallbackApplied = "";
    img.src = src || DEFAULT_LOGO;
  };

  for (const img of [prevAdminLogo, prevShopLogo, prevTabIcon]) {
    img.addEventListener("error", () => {
      if (img.dataset.fallbackApplied === "1") return;
      img.dataset.fallbackApplied = "1";
      img.src = DEFAULT_LOGO;
    });
  }

  const syncColorInputs = () => {
    for (const { field, picker, hex } of Object.values(colorEls)) {
      const value = draftColors[field.key];
      picker.value = value || field.fallback;
      hex.value = value;
      hex.classList.remove("is-invalid");
    }
  };

  const isDirty = () => {
    const n = nameInput.value.trim();
    const t = taglineInput.value.trim();
    return (
      n !== saved.shop_name ||
      t !== saved.shop_tagline ||
      draftColors.name_color !== saved.name_color ||
      draftColors.name_color_dark !== saved.name_color_dark ||
      draftColors.accent_color !== saved.accent_color ||
      Boolean(selectedFile) ||
      (removeCheckbox.checked && saved.has_logo)
    );
  };

  const syncColorNote = () => {
    if (invalidColors.size > 0) {
      colorNoteEl.hidden = false;
      colorNoteEl.className = "bc-color-note is-error";
      colorNoteEl.textContent = "Mã màu chưa đúng định dạng #RRGGBB (ví dụ #632df0).";
      return;
    }
    const warnings = [];
    if (draftColors.name_color && contrastRatio(draftColors.name_color, "#ffffff") < 3) {
      warnings.push("màu nền sáng hơi nhạt so với nền trắng");
    }
    if (draftColors.name_color_dark && contrastRatio(draftColors.name_color_dark, "#2c1e62") < 3) {
      warnings.push("màu nền tối hơi chìm trên sidebar tím");
    }
    if (warnings.length > 0) {
      colorNoteEl.hidden = false;
      colorNoteEl.className = "bc-color-note is-warn";
      colorNoteEl.textContent = `Lưu ý độ tương phản: ${warnings.join("; ")}.`;
      return;
    }
    colorNoteEl.hidden = true;
    colorNoteEl.textContent = "";
  };

  const syncUI = () => {
    const nameLen = Array.from(nameInput.value).length;
    const tagLen = Array.from(taglineInput.value).length;
    nameCount.textContent = `${nameLen} / 100`;
    nameCount.classList.toggle("is-near", nameLen >= 90);
    taglineCount.textContent = `${tagLen} / 150`;
    taglineCount.classList.toggle("is-near", tagLen >= 135);

    let anyCustomColor = false;
    for (const { field, reset, swatches, hex } of Object.values(colorEls)) {
      const value = draftColors[field.key];
      if (value) anyCustomColor = true;
      reset.disabled = !value && !invalidColors.has(field.key);
      hex.classList.toggle("is-invalid", invalidColors.has(field.key));
      for (const sw of swatches) {
        sw.classList.toggle("is-active", sw.dataset.color === value);
      }
    }
    resetAllColorsBtn.disabled = !anyCustomColor && invalidColors.size === 0;
    syncColorNote();

    const previewName = nameInput.value.trim() || DEFAULT_NAME;
    const previewTag = taglineInput.value.trim();
    renderSplitName(prevAdminName, previewName, draftColors.name_color_dark, draftColors.accent_color);
    renderSplitName(prevShopName, previewName, draftColors.name_color, draftColors.accent_color);
    prevAdminTag.textContent = previewTag;
    prevAdminTag.hidden = !previewTag;
    prevShopTag.textContent = previewTag;
    prevShopTag.hidden = !previewTag;
    prevTabTitle.textContent = `${previewName} · Trang chủ`;

    let logoSrc = DEFAULT_LOGO;
    let badgeText = "Logo mặc định";
    let badgeTone = "default";

    if (selectedFile && objectUrl) {
      logoSrc = objectUrl;
      badgeText = "Logo mới (chưa lưu)";
      badgeTone = "pending";
    } else if (removeCheckbox.checked && saved.has_logo) {
      logoSrc = DEFAULT_LOGO;
      badgeText = "Sẽ về mặc định";
      badgeTone = "warn";
    } else if (saved.has_logo && saved.logo_url) {
      logoSrc = saved.logo_url;
      badgeText = "Logo tùy chỉnh";
      badgeTone = "custom";
    }

    modeBadge.textContent = badgeText;
    modeBadge.dataset.tone = badgeTone;
    applyImgSafe(prevAdminLogo, logoSrc);
    applyImgSafe(prevShopLogo, logoSrc);
    applyImgSafe(prevTabIcon, logoSrc);

    const disableRemove = !saved.has_logo || Boolean(selectedFile);
    removeCheckbox.disabled = disableRemove;
    removeRow.classList.toggle("is-disabled", disableRemove);

    const dirty = isDirty();
    const hasInvalid = invalidColors.size > 0;
    dirtyBadge.hidden = (!dirty && !hasInvalid) || saving;
    saveBtn.disabled = saving || !dirty || hasInvalid;
    resetBtn.disabled = saving || (!dirty && !hasInvalid);
    spinner.hidden = !saving;
    saveLabel.textContent = saving ? "Đang lưu…" : "Lưu thương hiệu";
  };

  const clearSelectedFile = () => {
    revokePreview();
    selectedFile = null;
    fileInput.value = "";
    fileChip.hidden = true;
    chipThumb.removeAttribute("src");
  };

  const handlePickedFile = (file) => {
    if (!file) return;
    const validType = ALLOWED_TYPES.has(file.type) || ALLOWED_EXTS.test(file.name || "");
    if (!validType) {
      setStatus("Chỉ hỗ trợ file ảnh JPG, PNG, hoặc WebP.", "error");
      fileInput.value = "";
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setStatus("File logo quá lớn (tối đa 2 MB). Hãy chọn ảnh nhẹ hơn.", "error");
      fileInput.value = "";
      return;
    }

    clearSelectedFile();
    selectedFile = file;
    removeCheckbox.checked = false;
    objectUrl = URL.createObjectURL(file);

    const activeUrl = objectUrl;
    chipThumb.onload = () => {
      if (objectUrl !== activeUrl) return;
      const w = chipThumb.naturalWidth;
      const h = chipThumb.naturalHeight;
      chipInfo.textContent =
        w > 0 && h > 0 ? `${w} × ${h} px · ${formatBytes(file.size)}` : formatBytes(file.size);
    };
    chipThumb.src = activeUrl;
    chipName.textContent = file.name;
    chipInfo.textContent = formatBytes(file.size);
    fileChip.hidden = false;

    setStatus("");
    syncUI();
  };

  const applyServerBranding = (branding) => {
    saved.shop_name = (branding?.shop_name || DEFAULT_NAME).trim();
    saved.shop_tagline = branding?.shop_tagline ?? "";
    saved.name_color = safeHex(branding?.name_color);
    saved.name_color_dark = safeHex(branding?.name_color_dark);
    saved.accent_color = safeHex(branding?.accent_color);
    saved.logo_url = branding?.logo_url || "";
    saved.has_logo = Boolean(branding?.has_logo && branding?.logo_url);

    nameInput.value = saved.shop_name;
    taglineInput.value = saved.shop_tagline;
    draftColors.name_color = saved.name_color;
    draftColors.name_color_dark = saved.name_color_dark;
    draftColors.accent_color = saved.accent_color;
    invalidColors.clear();
    syncColorInputs();

    removeCheckbox.checked = false;
    clearSelectedFile();
    syncUI();
  };

  syncUI();

  api("branding")
    .then(({ branding }) => {
      if (!form.isConnected || !branding) return;
      applyServerBranding(branding);
    })
    .catch((err) => {
      if (form.isConnected) {
        setStatus(err.message || "Chưa tải được thông tin thương hiệu.", "error");
      }
    });

  nameInput.addEventListener("input", () => {
    setStatus("");
    syncUI();
  });

  taglineInput.addEventListener("input", () => {
    setStatus("");
    syncUI();
  });

  for (const { field, picker, hex, reset, swatches } of Object.values(colorEls)) {
    picker.addEventListener("input", () => {
      const value = picker.value.toLowerCase();
      draftColors[field.key] = value;
      hex.value = value;
      invalidColors.delete(field.key);
      setStatus("");
      syncUI();
    });

    hex.addEventListener("input", () => {
      const raw = hex.value.trim();
      if (raw === "") {
        draftColors[field.key] = "";
        picker.value = field.fallback;
        invalidColors.delete(field.key);
      } else if (/^#?[0-9a-f]{6}$/i.test(raw)) {
        const norm = (raw.startsWith("#") ? raw : `#${raw}`).toLowerCase();
        draftColors[field.key] = norm;
        picker.value = norm;
        invalidColors.delete(field.key);
      } else {
        invalidColors.add(field.key);
      }
      setStatus("");
      syncUI();
    });

    hex.addEventListener("blur", () => {
      if (!invalidColors.has(field.key)) {
        hex.value = draftColors[field.key];
      }
    });

    reset.addEventListener("click", () => {
      draftColors[field.key] = "";
      picker.value = field.fallback;
      hex.value = "";
      invalidColors.delete(field.key);
      setStatus("");
      syncUI();
    });

    for (const sw of swatches) {
      sw.addEventListener("click", () => {
        const value = sw.dataset.color;
        draftColors[field.key] = value;
        picker.value = value;
        hex.value = value;
        invalidColors.delete(field.key);
        setStatus("");
        syncUI();
      });
    }
  }

  resetAllColorsBtn.addEventListener("click", () => {
    draftColors.name_color = "";
    draftColors.name_color_dark = "";
    draftColors.accent_color = "";
    invalidColors.clear();
    syncColorInputs();
    setStatus("");
    syncUI();
  });

  dropzone.addEventListener("click", () => fileInput.click());
  dropzone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });

  dropzone.addEventListener("dragenter", (e) => {
    e.preventDefault();
    dragDepth++;
    dropzone.classList.add("is-dragging");
  });
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
  });
  dropzone.addEventListener("dragleave", () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropzone.classList.remove("is-dragging");
  });
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropzone.classList.remove("is-dragging");
    const file = e.dataTransfer?.files?.[0];
    if (file) handlePickedFile(file);
  });

  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (file) handlePickedFile(file);
  });

  chipClear.addEventListener("click", () => {
    clearSelectedFile();
    setStatus("");
    syncUI();
  });

  removeCheckbox.addEventListener("change", () => {
    if (removeCheckbox.checked) clearSelectedFile();
    setStatus("");
    syncUI();
  });

  resetBtn.addEventListener("click", () => {
    nameInput.value = saved.shop_name;
    taglineInput.value = saved.shop_tagline;
    draftColors.name_color = saved.name_color;
    draftColors.name_color_dark = saved.name_color_dark;
    draftColors.accent_color = saved.accent_color;
    invalidColors.clear();
    syncColorInputs();
    removeCheckbox.checked = false;
    clearSelectedFile();
    setStatus("");
    syncUI();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (saving) return;

    const shopName = nameInput.value.trim();
    if (!shopName) {
      setStatus("Vui lòng nhập tên shop trước khi lưu.", "error");
      nameInput.focus();
      return;
    }
    if (invalidColors.size > 0) {
      setStatus("Vui lòng sửa mã màu sai định dạng (#RRGGBB) trước khi lưu.", "error");
      return;
    }

    saving = true;
    setStatus("Đang lưu và đồng bộ thương hiệu…", "info");
    syncUI();

    try {
      const fd = new FormData();
      fd.set("shop_name", shopName);
      fd.set("shop_tagline", taglineInput.value.trim());
      fd.set("name_color", draftColors.name_color);
      fd.set("name_color_dark", draftColors.name_color_dark);
      fd.set("accent_color", draftColors.accent_color);
      fd.set("remove_logo", removeCheckbox.checked && saved.has_logo && !selectedFile ? "1" : "0");
      if (selectedFile) {
        fd.append("logo", selectedFile);
      }

      const { branding } = await api("admin-branding", fd);
      publishBranding(branding);
      if (!form.isConnected) return;

      applyServerBranding(branding);
      setStatus("Đã cập nhật tên shop, màu chữ và logo trên toàn bộ website!", "success");
    } catch (err) {
      if (form.isConnected) {
        setStatus(err.message || "Không lưu được thay đổi. Vui lòng thử lại.", "error");
      }
    } finally {
      saving = false;
      if (form.isConnected) syncUI();
    }
  });
}