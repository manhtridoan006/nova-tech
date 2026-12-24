import { api, user, escapeText } from "../../dung-chung/js/core.js?v=29";
import { icon } from "./bieu-tuong.js?v=29";
import { toast } from "./thong-bao.js?v=29";
const favoriteKey = "code-lo:favorites:" + new URL(".", location.href).pathname;
const saved = new Set();
function applyFavorites(ids) {
  saved.clear();
  for (const id of ids.map(Number)) if (Number.isSafeInteger(id) && id > 0) saved.add(id);
  refreshHearts();
  document.dispatchEvent(new Event("catalog:favorites"));
}

async function setFavorite(id, liked) {
  if (user) {
    const result = await api("favorite", {id, liked: Number(liked)});
    applyFavorites(result.ids);
  } else {
    if (liked) saved.add(id); else saved.delete(id);
    try { localStorage.setItem(favoriteKey, JSON.stringify([...saved])); } catch {}
    applyFavorites([...saved]);
  }
}

function loadSaved() {
  if (user) return;
  try {
    const items = JSON.parse(localStorage.getItem(favoriteKey) || "[]");
    if (Array.isArray(items)) {
      saved.clear();
      items.filter(id => Number.isSafeInteger(id) && id > 0).forEach(id => saved.add(id));
    }
  } catch { /* Vẫn dùng được trong trang hiện tại khi trình duyệt chặn bộ nhớ. */ }
  refreshHearts();
}

function heart(p, onDetail = false) {
  return `<button type="button" class="${onDetail ? "save-detail" : "heart"}" data-like="${Number(p.id)}"
    data-name="${escapeText(p.name)}" aria-pressed="${saved.has(Number(p.id))}" aria-label="${saved.has(Number(p.id)) ? "Bỏ yêu thích" : "Yêu thích"} ${escapeText(p.name)}">
    ${icon("heart")}${onDetail ? "<span>Yêu thích</span>" : ""}</button>`;
}
function refreshHearts() {
  document.querySelectorAll(".likes").forEach(badge => {
    badge.textContent = saved.size;
    badge.hidden = !saved.size;
  });
  document.querySelectorAll("[data-like]").forEach(btn => {
    const liked = saved.has(+btn.dataset.like);
    btn.setAttribute("aria-pressed", String(liked));
    btn.setAttribute("aria-label", (liked ? "Bỏ yêu thích " : "Yêu thích ") + btn.dataset.name);
    if (btn.querySelector("span")) btn.querySelector("span").textContent = liked ? "Đã thích" : "Yêu thích";
  });
}
export function initFavorites() {
  loadSaved();
  document.addEventListener("store:session", event => {
    if (event.detail.user) applyFavorites(event.detail.favorites || []);
  });
  document.addEventListener("click", async e => {
    const btn = e.target.closest("[data-like]");
    if (!btn) return;
    const id = Number(btn.dataset.like);
    btn.disabled = true;
    try {
      await setFavorite(id, !saved.has(id));
      toast(saved.has(id) ? "Đã lưu vào mục Yêu thích" : "Đã bỏ khỏi mục Yêu thích");
    } catch (error) { toast(error.message); }
    finally { btn.disabled = false; }
  });
  window.addEventListener("storage", e => {
    if (e.key === favoriteKey && !user) {
      loadSaved();
      document.dispatchEvent(new Event("catalog:favorites"));
    }
  });
}
export { saved, heart, refreshHearts, setFavorite };
