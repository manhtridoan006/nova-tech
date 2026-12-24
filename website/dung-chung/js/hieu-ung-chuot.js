// Tiện ích hiệu ứng chuột dùng chung. Không gọi API hoặc lưu tọa độ chuột.
// Trình duyệt chỉ tải mô-đun vẽ khi người dùng bật hiệu ứng.
import { cursorConfig as config } from "../../config/hieu-ung-chuot.js?v=29";

const KEY = "code-lo:cursor-effect:" + new URL(".", location.href).pathname;
const markerId = "blue-helix-v10-canvas";
const MODERN = typeof window.PointerEvent === "function" && typeof window.matchMedia === "function";
let initialized = false;

// Đọc trạng thái an toàn, hoạt động cả khi localStorage bị chặn.
function storedPreference(fallback = config.defaultEnabled) {
  try {
    const value = localStorage.getItem(KEY);
    return value === "1" || value === "0" ? value === "1" : config.defaultEnabled;
  } catch { return fallback; }
}

export function initCursorEffect() {
  if (initialized) return;
  initialized = true;

  // Extension V10 đã gửi nhận biết ID này và nhường cho hiệu ứng của web.
  // Chỉ dùng phần tử ẩn để đánh dấu, không tạo canvas hoặc cấp phát bộ nhớ khi tắt.
  if (!document.getElementById(markerId)) {
    const marker = document.createElement("span");
    marker.id = markerId;
    marker.hidden = true;
    marker.setAttribute("aria-hidden", "true");
    document.body.append(marker);
  }
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "store-cursor-toggle";
  toggle.setAttribute("aria-label", "Hiệu ứng chuột");
  toggle.setAttribute("aria-pressed", "false");
  toggle.innerHTML = '<span class="store-cursor-icon" aria-hidden="true">✦</span><span class="store-cursor-copy">Hiệu ứng chuột<small data-cursor-state>Tắt</small></span><span class="store-cursor-switch" aria-hidden="true"></span>';
  const stateLabel = toggle.querySelector("[data-cursor-state]");
  document.body.append(toggle);

  const fine = MODERN ? window.matchMedia("(any-pointer: fine)") : null;
  const reduced = MODERN ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  let enabled = storedPreference();
  let running = false, pageActive = true, failed = false;
  let loading = null, engine = null, path = null;
  let surface = null, ctx = null, frame = null, lastPaint = -Infinity;
  let originX = 0, originY = 0, edge = 0;
  const passive = {passive:true, capture:true};

  function unavailableReason() {
    if (!MODERN || failed) return "Trình duyệt không hỗ trợ hiệu ứng";
    if (reduced.matches) return "Đang bật giảm chuyển động trên thiết bị";
    if (!fine.matches) return "Thiết bị chưa có chuột hoặc bàn di chuột";
    return "";
  }

  function updateToggle() {
    const unavailable = unavailableReason();
    toggle.setAttribute("aria-pressed", String(enabled));
    toggle.dataset.active = String(enabled && !unavailable && running);
    toggle.dataset.paused = String(enabled && !!unavailable);
    const en = document.documentElement.lang.toLowerCase().startsWith("en");
    toggle.setAttribute("aria-label", en ? "Mouse effect" : "Hiệu ứng chuột");
    toggle.querySelector(".store-cursor-copy").firstChild.textContent = en ? "Mouse effect" : "Hiệu ứng chuột";
    stateLabel.textContent = enabled
      ? unavailable ? (en ? "Paused" : "Tạm dừng") : loading ? (en ? "Loading…" : "Đang tải…") : (en ? "On" : "Bật")
      : (en ? "Off" : "Tắt");
    toggle.title = unavailable
      ? (en ? "Unavailable: " + (!MODERN || failed ? "browser support" : reduced.matches ? "reduced motion" : "no mouse detected") : unavailable)
      : (en ? "Blue Double Helix V10 · Click to toggle" : "Blue Double Helix V10 · Bấm để bật/tắt");
  }

  function release() {
    if (surface) {
      surface.remove();
      // Giải phóng vùng đệm khi tắt / hết vệt / ẩn tab.
      surface.width = surface.height = 1;
    }
    surface = null;
    ctx = null;
    edge = 0;
  }

  function reset() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    lastPaint = -Infinity;
    path?.clear();
    release();
  }

  function stop() {
    if (running) {
      window.removeEventListener("pointermove", move, true);
      window.removeEventListener("blur", reset);
      window.removeEventListener("resize", reset);
      window.removeEventListener("scroll", reset, true);
      document.documentElement.removeEventListener("pointerleave", reset);
    }
    running = false;
    reset();
  }

  function sync() {
    if (!enabled || !pageActive || document.hidden || unavailableReason()) {
      stop();
      updateToggle();
      return;
    }
    if (!engine) {
      if (!loading) {
        loading = import("./hieu-ung-chuot/duong-xoan.js?v=29").then(module => {
          engine = module;
          path = engine.createPath();
        }).catch(() => { failed = true; }).finally(() => {
          loading = null;
          sync();
        });
      }
      updateToggle();
      return;
    }
    if (!running) {
      running = true;
      window.addEventListener("pointermove", move, passive);
      window.addEventListener("blur", reset);
      window.addEventListener("resize", reset);
      window.addEventListener("scroll", reset, passive);
      document.documentElement.addEventListener("pointerleave", reset);
    }
    updateToggle();
  }

  function attach(shape) {
    if (!surface) {
      surface = document.createElement("canvas");
      surface.className = "store-cursor-surface";
      surface.setAttribute("aria-hidden", "true");
      surface.setAttribute("data-store-cursor", "v10");
      edge = config.length + 96;
      const ratio = Math.min(Math.max(window.devicePixelRatio || 1, 1), config.maxDpr);
      surface.width = surface.height = Math.ceil(edge * ratio);
      surface.style.width = surface.style.height = edge + "px";
      ctx = surface.getContext("2d");
      if (!ctx) { failed = true; stop(); updateToggle(); return false; }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      originX = originY = Infinity;
    }
    // Dialog modal thuộc top-layer của trình duyệt; đưa canvas vào đúng modal
    // để hiệu ứng vẫn nhìn thấy khi mở thông báo, giỏ hàng hoặc cắt ảnh.
    const dialogs = document.querySelectorAll("dialog[open]");
    const host = dialogs.length ? dialogs[dialogs.length - 1] : document.documentElement;
    if (surface.parentElement !== host) host.append(surface);

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const p of shape) {
      minX = Math.min(minX,p.x); minY = Math.min(minY,p.y);
      maxX = Math.max(maxX,p.x); maxY = Math.max(maxY,p.y);
    }
    if (minX < originX + 25 || minY < originY + 25 || maxX > originX + edge - 25 || maxY > originY + edge - 25) {
      originX = Math.round((minX + maxX - edge) / 2);
      originY = Math.round((minY + maxY - edge) / 2);
      surface.style.transform = "translate3d(" + originX + "px," + originY + "px,0)";
    }
    return true;
  }

  function paint(time) {
    frame = null;
    if (!running) return;
    // Tối đa 60 FPS: giữ nguyên tốc độ mờ dần kể cả trên màn hình 120/144 Hz.
    if (time - lastPaint < 1000 / config.maxFps - 0.5) {
      frame = requestAnimationFrame(paint);
      return;
    }
    lastPaint = time;
    const shape = path.sample(time, config.length);
    if (shape.length < 2) { release(); lastPaint = -Infinity; return; }
    if (!attach(shape)) return;
    ctx.clearRect(0,0,edge,edge);
    engine.draw(ctx,shape,config,time,originX,originY);
    frame = requestAnimationFrame(paint);
  }

  function move(event) {
    if (!running || (event.pointerType && event.pointerType !== "mouse")) return;
    const time = performance.now();
    // Giới hạn số mẫu coalesced mỗi event; engine vẫn nội suy đường đi.
    const group = event.getCoalescedEvents?.() || [];
    const stride = Math.max(1,Math.ceil(group.length/8));
    for (let i=0;i<group.length;i+=stride) path.add(group[i].clientX,group[i].clientY,time,config.length);
    path.add(event.clientX,event.clientY,time,config.length);
    if (frame === null) frame = requestAnimationFrame(paint);
  }

  toggle.addEventListener("click", () => {
    enabled = !enabled;
    if (!enabled) failed = false;
    try { localStorage.setItem(KEY, enabled ? "1" : "0"); } catch {}
    sync();
  });
  window.addEventListener("storage", event => {
    if (event.key === KEY || event.key === null) {
      enabled = storedPreference(enabled);
      sync();
    }
  });
  if (fine && reduced) {
    // Fallback cho phiên bản Safari chỉ có addListener.
    for (const media of [fine,reduced]) {
      if (media.addEventListener) media.addEventListener("change",sync);
      else media.addListener?.(sync);
    }
  }
  document.addEventListener("visibilitychange",sync);
  window.addEventListener("pagehide", () => { pageActive = false; stop(); });
  window.addEventListener("pageshow", () => {
    pageActive = true;
    enabled = storedPreference(enabled);
    sync();
  });
  // Ngôn ngữ trang cá nhân có thể được thay đổi sau khi nạp khung chung.
  if (typeof MutationObserver === "function") {
    new MutationObserver(updateToggle).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  }
  sync();
}
