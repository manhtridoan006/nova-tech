import { api, escapeText as esc, showDate, formatMoney } from "../../dung-chung/js/core.js?v=29";
import { storefront } from "../chuc-nang/danh-muc.js?v=29";

export async function favorites({ root, t, toast }) {
  let historyMode = false;
  let info = await api("favorite-history");
  function render() {
    const current = new Set(info.ids.map(Number));
    const seen = new Set();
    const rows = historyMode ? info.events : info.events.filter(p => {
      const id = Number(p.product_id);
      if (!current.has(id) || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    root.innerHTML = `<div class="profile-controls profile-filters">
      <button type="button" data-tab="saved" class="button" aria-pressed="${!historyMode}">${t("Đang thích","Saved")} (${current.size})</button>
      <button type="button" data-tab="history" class="button" aria-pressed="${historyMode}">${t("Lịch sử thay đổi","Activity")}</button>
    </div><div class="profile-list">${rows.map(p=>{
      const id = Number(p.product_id);
      const active = Number(p.active);
      return `<article class="profile-entry"><div class="profile-between">
        <div class="profile-product">
          ${active && p.image ? `<img src="${esc(p.image)}" alt="">` : ""}
          <div>${active ? `<a href="san-pham.html?id=${id}">${esc(p.product_name)}</a>` : esc(p.product_name)}
          <small>${active ? formatMoney(p.price) : t("Ngừng bán","Unavailable")}</small>
          <small>${Number(p.liked) ? t("Đã thích","Saved") : t("Bỏ thích","Removed")} · ${showDate(p.created_at)}</small></div>
        </div>
        ${active && !historyMode ? `<button class="button" type="button" data-remove="${id}">${t("Bỏ yêu thích","Remove")}</button>` : ""}
      </div></article>`;
    }).join("") || `<p class="empty">${t("Chưa có sản phẩm. Bấm trái tim ở cửa hàng để lưu vào đây.","Tap a heart in the shop to save a product here.")}</p>`}</div>`;
  }
  root.onclick = async event => {
    const btn = event.target.closest("button");
    if (!btn) return;
    if (btn.dataset.tab) { historyMode = btn.dataset.tab === "history"; render(); return; }
    if (btn.dataset.remove) {
      btn.disabled = true;
      try {
        await storefront.setFavorite(+btn.dataset.remove,false);
        info = await api("favorite-history");
        render();
      } catch (error) { toast(error.message); btn.disabled=false; }
    }
  };
  render();
}
