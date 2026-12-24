// Giao diện danh mục kết nối các file chức năng độc lập.
import {shopFilter} from "./mua-sam-pro-state.js?v=29";
import {renderRecent} from "./mua-sam-pro.js?v=29";
import {escapeText as esc} from "../../dung-chung/js/core.js?v=29";
import { paginate,mountPager } from "../../dung-chung/js/phan-trang.js?v=29";
import { categories } from "../../dung-chung/js/core.js?v=29";
import { $, state, page, params, isFavoritePage, salePage, flashPage } from "./du-lieu-san-pham.js?v=29";
import { icon } from "./bieu-tuong.js?v=29";
import { discount, match } from "./hien-thi-san-pham.js?v=29";
import { initMenu } from "./menu.js?v=29";
import { initSearch } from "./tim-kiem.js?v=29";
import { initBanners, renderBanners, resumeBanner } from "./banner.js?v=29";
import { saved, heart, refreshHearts, setFavorite, initFavorites } from "./yeu-thich.js?v=29";
import { card } from "./the-san-pham.js?v=29";
import { initFlash, renderFlash, flashProducts, setServerTime } from "./flash-sale.js?v=29";
import { initNotice, renderNotice } from "./thong-bao-trang-chu.js?v=29";
import { toast } from "./thong-bao.js?v=29";

function init() {
  initMenu();
  initSearch();
  initFavorites();
  window.addEventListener("pageshow", event => {
    if (event.persisted) location.reload();
  });
  document.addEventListener("catalog:search", () => {
    if (page === "store" && state.ready) {state.productPage=1;renderList();}
  });
  document.addEventListener("catalog:favorites", () => {
    if (page === "store" && isFavoritePage && state.ready) renderList();
  });
  document.addEventListener("error", e => {
    if (e.target.matches?.(".imgbox img, .suggestion img, .cart-product img, .feature.alt img, .promo img")) {
      const fallback = document.createElement("span");
      fallback.className = "photo-empty";
      fallback.innerHTML = icon("box");
      e.target.replaceWith(fallback);
    }
  }, true);
  if (page !== "store") return;
  $("q").value = (params.get("q") || "").slice(0,80);
  $("price").onchange = $("order").onchange = () => {state.productPage=1;renderList();};
  $("filter-list").onclick = e => {
    const button = e.target.closest("[data-filter]");
    if (!button) return;
    state.category = button.dataset.filter;
    state.productPage=1;
    renderList();
  };
  const brand=$("shopping-brand"),stock=$("shopping-stock"),reset=$("shopping-reset");
  const rerender=()=>{state.productPage=1;renderList();};
  if(brand)brand.onchange=rerender;if(stock)stock.onchange=rerender;
  if(reset)reset.onclick=()=>{state.category="";$("q").value="";$("price").value="";$("order").value="";if(brand)brand.value="";if(stock)stock.checked=false;rerender();};
  initBanners();
  initFlash();
  initNotice();
  document.addEventListener("flash:phase",renderList);
}

function renderList() {
  const query = $("q").value.trim();
  const brand=$("shopping-brand")?.value||"",inStock=!!$("shopping-stock")?.checked;
  const home = !brand && !inStock && !query && !isFavoritePage && !salePage && !flashPage && !params.has("danh-muc") && !state.category;
  const changed = $("home").hidden === home;
  $("home").hidden = !home;
  if(changed)resumeBanner();
  $("back").hidden = home;
  const range = $("price").value;
  const [low,high] = range ? range.split(",").map(Number) : [0, Infinity];
  const filtered = (flashPage ? flashProducts() : state.catalog).filter(p =>
    (!state.category || state.category === p.category) && (!salePage || discount(p)) &&
    (!isFavoritePage || saved.has(+p.id)) && match(p, query) &&
    shopFilter(p,{brand,inStock,min:low,max:high}));
  const mode = $("order").value;
  if (mode) filtered.sort((a,b) => mode === "deal" ? discount(b)-discount(a) :
    (a.price-b.price)*(mode === "asc" ? 1 : -1));
  $("title").textContent = query ? "Kết quả cho “" + query + "”" :
    isFavoritePage ? "Sản phẩm yêu thích" : flashPage ? (state.home?.flash?.title || "Flash Sale") : salePage ? "Sản phẩm khuyến mãi" :
    state.category || (home ? "Gợi ý cho bạn" : "Tất cả sản phẩm");
  $("found").hidden = home && !range && !brand && !inStock;
  $("found").textContent = filtered.length + " sản phẩm";
  $("filter-list").innerHTML = ["", ...categories].map(c =>
    `<button type="button" data-filter="${c}" class="${c === state.category ? 'active':''}"
    aria-pressed="${c === state.category}">${c || "Tất cả"}</button>`).join("");
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("selected",
    !salePage && !flashPage && !isFavoritePage && a.dataset.nav === state.category));
  const pagination=paginate(filtered,state.productPage);
  state.productPage=pagination.page;
  $("list").innerHTML = pagination.items.map(card).join("") ||
    `<div class="empty"><p>${isFavoritePage && !saved.size ? "Bạn chưa lưu sản phẩm nào. Nhấn trái tim trên sản phẩm để lưu." : "Không tìm thấy sản phẩm phù hợp."}</p>
    <a class="link" href="index.html?danh-muc=all">Xem tất cả sản phẩm</a></div>`;
  mountPager($("product-pagination"),pagination,next=>{state.productPage=next;renderList();$("catalog").scrollIntoView({block:"start",behavior:"instant"});$("product-pagination").querySelector('[aria-current="page"]')?.focus({preventScroll:true});});
}
function render(products, isAdmin, home) {
  if(home){state.home=home;setServerTime(home.now); }
  state.catalog = products;
  const brand=$("shopping-brand");
  if(brand){const current=brand.value,brands=[...new Set(products.map(p=>String(p.brand||"")).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"vi"));
    brand.innerHTML='<option value="">Tất cả hãng</option>'+brands.map(b=>'<option value="'+esc(b)+'">'+esc(b)+'</option>').join("");brand.value=brands.includes(current)?current:"";}
  renderRecent(products);
  state.ready = true;
  state.admin = isAdmin;
  renderBanners();
  renderFlash();
  renderList();
  // Thông báo là tính năng phụ: không được làm mất danh sách sản phẩm.
  try{renderNotice();}catch(error){
    const reopen=$("reopen-notice");
    if(reopen)reopen.hidden=true;
    console.warn("Không hiển thị được thông báo cửa hàng.",error);
  }
  refreshHearts();
}

export const storefront = { init, render, heart, refreshHearts, toast, setFavorite };
