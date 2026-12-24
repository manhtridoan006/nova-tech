import { api, escapeText } from "../../dung-chung/js/core.js?v=29";
import { $, state } from "./du-lieu-san-pham.js?v=29";
import { price, url, available, image, match } from "./hien-thi-san-pham.js?v=29";
let input, suggestions, pendingSearch;

function hideSearch() {
  suggestions.hidden = true;
  input.setAttribute("aria-expanded", "false");
}
async function suggest() {
  if (!input.value.trim()) return hideSearch();
  if (!state.ready) {
    try {
      pendingSearch ||= api("products");
      state.catalog = (await pendingSearch).products;
      state.ready = true;
    } catch {
      pendingSearch = null;
      return hideSearch();
    }
  }
  const query = input.value.trim();
  if (!query || document.activeElement !== input) return;
  const results = state.catalog.filter(p => match(p, query));
  suggestions.innerHTML = results.slice(0, 5).map(p => `
    <a class="suggestion" href="${url(p)}">${image(p)}
    <span><span data-no-i18n>${escapeText(p.name)}</span><small>${available(p) ? price(p.price) : "Hết hàng"}</small></span></a>`).join("") +
    (results.length ? `<button type="submit" class="link">Xem tất cả ${results.length} kết quả</button>` :
      "<p>Không tìm thấy sản phẩm. Hãy thử tên hoặc hãng khác.</p>");
  suggestions.hidden = false;
  input.setAttribute("aria-expanded", "true");
}
export function initSearch() {
  input = $("q");
  suggestions = $("suggest");
  const compact = matchMedia("(min-width:691px) and (max-width:940px)");
  const setHint = () => { input.removeAttribute("data-i18n-placeholder"); input.placeholder = compact.matches ? "Tìm kiếm" : "Bạn muốn tìm sản phẩm gì?"; };
  setHint();
  compact.addEventListener("change", setHint);
  input.oninput = () => {
    suggest();
    document.dispatchEvent(new Event("catalog:search"));
  };
  input.onfocus = suggest;
  document.addEventListener("keydown", e => { if (e.key === "Escape") hideSearch(); });
  document.addEventListener("focusin", e => { if (!e.target.closest("#search")) hideSearch(); });
  document.addEventListener("click", e => { if (!e.target.closest("#search")) hideSearch(); });
}
