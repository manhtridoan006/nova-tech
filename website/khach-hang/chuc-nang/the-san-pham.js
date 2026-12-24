import { escapeText } from "../../dung-chung/js/core.js?v=29";
import { icon } from "./bieu-tuong.js?v=29";
import { price, url, discount, available, image } from "./hien-thi-san-pham.js?v=29";
import { state } from "./du-lieu-san-pham.js?v=29";
import {compareButton} from "./mua-sam-pro.js?v=29";
import { heart } from "./yeu-thich.js?v=29";

export function card(p) {
  const id = Number(p.id), name = escapeText(p.name), off = discount(p);
  const badge = off ? "−" + off + "%" : escapeText(p.badge);
  return `<article class="card product">
    ${heart(p)}
    <a class="open" href="${url(p)}" aria-label="Xem ${name}">
      ${badge ? '<span class="discount" data-no-i18n>' + badge + '</span>' : ''}
      <span class="imgbox">${image(p)}</span>
      <span class="name" data-no-i18n>${name}</span>
      ${!available(p) ? '<small class="stock-note">Hết hàng</small>' : ''}
    </a>
    <div class="price-line">
      <a href="${url(p)}" class="card-price"><strong class="price">${price(p.price)}</strong>${off ? '<del>' + price(p.old_price) + '</del>' : ''}</a>
      ${state.admin ? `<a class="edit-product" href="quan-ly-san-pham.html?id=${id}">Sửa</a>` :
        `<button type="button" class="cartadd" data-add="${id}" aria-label="Thêm ${name} vào giỏ" ${available(p) ? '' : 'disabled'}>${icon("cart")}</button>`}
    </div>
    ${compareButton(p)}
  </article>`;
}
