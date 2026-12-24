import { pages } from "../../config/giao-dien.js?v=29";
import { categories } from "../../dung-chung/js/core.js?v=29";
import { $, state, page, params, isFavoritePage, salePage, flashPage } from "./du-lieu-san-pham.js?v=29";
import { icon } from "./bieu-tuong.js?v=29";

export function initMenu() {
  document.querySelectorAll('[data-i]').forEach(el => el.outerHTML = icon(el.dataset.i));
  document.addEventListener("shop:menu", event => {
    const nav = $("nav");
    nav.querySelectorAll("[data-extra]").forEach(a => a.remove());
    for (const item of event.detail) {
      const link = document.createElement("a");
      link.dataset.extra = item.id;
      link.href = "index.html?trang=" + encodeURIComponent(item.id);
      link.textContent = item.label;
      if (page === "module" && item.id === params.get("trang")) link.classList.add("selected");
      nav.insertBefore(link, nav.querySelector(".freight"));
    }
  });
  const names = ["Tất cả", ...categories];
  const symbols = ["grid", "phone", "laptop", "audio", "watch", "plug"];
  state.category = categories.includes(params.get("danh-muc")) ? params.get("danh-muc") : "";
  const tab = page !== "store" ? page : isFavoritePage ? "favorites" : (salePage||flashPage) ? "sale" :
    params.has("danh-muc") || params.get("q") ? "catalog" : "home";
  $("nav").innerHTML = names.map((c, i) =>
    `<a data-nav="${i ? c : ""}" href="index.html${i ? "?danh-muc=" + encodeURIComponent(c) : ""}">${icon(symbols[i])}${c}</a>`).join("") +
    `<a class="navsale" href="index.html?khuyen-mai=1">${icon("tag")}Khuyến mãi</a>
    <a href="ho-tro.html" class="help${page === "support" ? " active" : ""}">${icon("help")}Hỗ trợ</a>
    <a href="ho-tro.html#faq-title" class="freight">${icon("truck")}Freeship từ 1 triệu</a>`;
  for (const [id, entry] of Object.entries(pages)) {
    if (entry.area !== "khach-hang" || !entry.menu || entry.enabled === false) continue;
    const link = document.createElement("a");
    link.href = entry.html;
    link.textContent = entry.menu;
    if (id === page) link.classList.add("selected");
    $("nav").insertBefore(link, $("nav").querySelector(".freight"));
  }
  document.querySelectorAll("[data-page-link]").forEach(a => a.classList.toggle("selected", a.dataset.pageLink === tab));
  if (salePage||flashPage) document.querySelector(".navsale").classList.add("selected");
}
