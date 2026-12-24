import { setBrandTitle } from "../../dung-chung/js/thuong-hieu.js?v=29";
import { mountComments } from "../chuc-nang/binh-luan.js?v=29";
import { setupStore } from "../chuc-nang/khoi-tao-mua-sam.js?v=29";
import {compareButton,enhanceProduct} from "../chuc-nang/mua-sam-pro.js?v=29";
import { parseSpecifications } from "../../dung-chung/js/product-specs.js?v=29";

export function renderProduct(product, isAdmin, addToCart, { escapeText, formatMoney, showIcons, storefront }) {
  const detail = document.getElementById("product-detail");
  const feedback = document.getElementById("store-status");
  const name = escapeText(product.name);
  const id = Number(product.id);
  const stock = Number(product.stock);
  const rows = parseSpecifications(product.specifications);
  detail.innerHTML = `
    <div class="product-detail-grid">
      <div class="panel product-media">
        ${product.image ? `<img src="${escapeText(product.image)}" alt="${name}">` : ""}
        <p class="product-photo-empty" ${product.image ? "hidden" : ""}>Chưa có ảnh sản phẩm</p>
      </div>
      <div class="panel product-summary">
        <div class="product-header">
          <p class="eyebrow">${escapeText(product.category)}</p>
          ${storefront.heart(product, true)}
        </div>
        <h1 data-no-i18n>${name}</h1>
        <p class="product-meta">${escapeText(product.brand)} · SKU ${escapeText(product.sku)}</p>
        <div class="product-prices">
          <strong class="price">${formatMoney(product.price)}</strong>
          ${Number(product.old_price) > Number(product.price) ? `<del class="old-price">${formatMoney(product.old_price)}</del>` : ""}
        </div>
        <p class="stock-text">${stock > 0 ? `Còn ${stock} sản phẩm` : "Hết hàng"}</p>
        ${!isAdmin && stock > 0 ? `<div class="buy-quantity">
          <label for="buy-qty">Số lượng</label>
          <div class="quantity">
            <button type="button" id="less" aria-label="Giảm số lượng">−</button>
            <input type="number" inputmode="numeric" id="buy-qty" value="1" min="1" max="${Math.min(stock,999)}">
            <button type="button" id="more-qty" aria-label="Tăng số lượng">+</button>
          </div>
        </div>` : ""}
        <div id="shopping-variants" hidden></div>
        <div class="dialog-actions">
          ${isAdmin ? `<a class="button button-purple" href="quan-ly-san-pham.html?id=${id}">Sửa thông tin máy</a>` :
            `<button id="add-detail-product" class="button button-purple" type="button" ${stock > 0 ? "" : "disabled"}><i data-icon="bag"></i> Thêm vào giỏ</button>
            <button class="button product-outline" id="buy-now" type="button" ${stock > 0 ? "" : "disabled"}>Mua ngay</button>
            <a class="button product-outline" href="gio-hang.html">Xem giỏ hàng</a>`}
        </div>
        ${compareButton(product)}
      </div>
    </div>
    <section class="panel product-info">
      <h2>Thông tin sản phẩm</h2>
      <p class="product-description-text" ${product.description?"data-no-i18n":""}>${escapeText(product.description || "Thông tin đang được cập nhật.")}</p>
    </section>
    <section class="panel product-info">
      <h2>Cấu hình và thông số kỹ thuật</h2>
      ${rows.length ? `<dl class="product-specifications">${rows.map(({ label, value }) =>
        `<div><dt data-no-i18n>${escapeText(label || "Thông số")}</dt><dd data-no-i18n>${escapeText(value)}</dd></div>`).join("")}</dl>` :
        '<p>Thông số đang được cập nhật.</p>'}
    </section>
    <section class="panel product-comments" id="binh-luan" aria-label="Bình luận sản phẩm"></section>
    <section class="panel s27-section" id="shopping-related" hidden></section>
    <section class="panel s27-section" id="shopping-recent" hidden></section>`;
  const image = detail.querySelector("img");
  if (image) {
    const fallback = () => {
      image.hidden = true;
      detail.querySelector(".product-photo-empty").hidden = false;
    };
    image.addEventListener("error", fallback, { once: true });
    if (image.complete && !image.naturalWidth) fallback();
  }
  detail.querySelector(".product-summary").append(feedback);
  const quantity = detail.querySelector("#buy-qty");
  if (quantity) {
    const sync = () => {
      quantity.value = Math.max(1, Math.min(+quantity.max, Math.trunc(Number(quantity.value) || 1)));
      detail.querySelector("#less").disabled = quantity.value === "1";
      detail.querySelector("#more-qty").disabled = quantity.value === quantity.max;
    };
    quantity.onchange = sync;
    detail.querySelector("#less").onclick = () => { quantity.stepDown(); sync(); };
    detail.querySelector("#more-qty").onclick = () => { quantity.stepUp(); sync(); };
    sync();
    detail.querySelector("#add-detail-product").onclick = () => { sync(); addToCart(id, +quantity.value); };
    detail.querySelector("#buy-now").onclick = () => { sync(); if(addToCart(id,+quantity.value)){location.assign("gio-hang.html?mua-ngay="+id);} };
  }
  storefront.refreshHearts();
  showIcons(detail);
  setBrandTitle(product.name,true);
  document.getElementById("product-state").hidden = true;
  detail.hidden = false;
  mountComments(detail.querySelector("#binh-luan"),id);
  enhanceProduct(product).catch(console.warn);
}

export default () => setupStore("product");
