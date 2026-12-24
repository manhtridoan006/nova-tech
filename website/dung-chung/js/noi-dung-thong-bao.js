import { escapeText as e } from "./tien-ich.js?v=29";
// Dữ liệu người dùng nhập chỉ được hiển thị dạng văn bản, không chạy HTML.
export function noticeBody(notice){
  return `${notice.message?`<p class="home-notice-message">${e(notice.message)}</p>`:""}${notice.cards.length?`<div class="home-notice-grid">${notice.cards.map(card=>`<article class="home-notice-card"><h3>${e(card.title)}</h3><p>${e(card.text)}</p></article>`).join("")}</div>`:""}`;
}
