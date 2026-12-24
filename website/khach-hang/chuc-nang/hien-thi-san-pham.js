import { escapeText, normalize } from "../../dung-chung/js/core.js?v=29";
import { icon } from "./bieu-tuong.js?v=29";
const price = value => Number(value).toLocaleString("vi-VN") + "₫";
const url = p => "san-pham.html?id=" + Number(p.id);
const discount = p => Number(p.old_price) > Number(p.price)
  ? Math.max(1, Math.round(100 * (1 - p.price / p.old_price))) : 0;
const available = p => Number(p.stock) > 0;
function match(p, query) {
  const haystack = normalize([p.name, p.brand, p.category, p.sku].join(" "));
  return normalize(query).split(/\s+/).every(word => haystack.includes(word));
}
function image(p) {
  return p.image
    ? `<img src="${escapeText(p.image)}" data-sku="${escapeText(p.sku)}" loading="lazy" decoding="async" alt="">`
    : icon("box");
}
export { price, url, discount, available, image, match };
