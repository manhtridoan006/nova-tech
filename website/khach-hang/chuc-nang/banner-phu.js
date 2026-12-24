// Hai banner phụ có lịch trình và danh sách riêng, dùng chung công tắc tạm dừng.
import { escapeText as e } from "../../dung-chung/js/core.js?v=29";
import { $, state } from "./du-lieu-san-pham.js?v=29";
import { price, url, discount, available, image } from "./hien-thi-san-pham.js?v=29";

const slots = ["top", "bottom"].map(id=>({id, items:[], index:0, interval:5, sig:"", timer:null}));
let paused=false;
const canPlay=()=>!paused&&!document.hidden&&!$("home").hidden&&!matchMedia("(prefers-reduced-motion: reduce)").matches;
const element=s=>$("banner-side-"+s.id);
const track=s=>element(s).querySelector(".side-banner-content");
const dots=s=>element(s).querySelector(".side-banner-dots");

function promo(item,theme) {
  const p=item.product, off=theme==="sky"&&discount(p);
  return `<a class="promo ${theme}" href="${url(p)}">
    <span class="promo-copy"><strong data-no-i18n>${e(item.title)}</strong>
      <span>${off?"Giảm":"Chỉ từ"} <b>${price(off?p.old_price-p.price:p.price)}</b></span>
      <em>Khám phá</em></span>${image(p)}</a>`;
}
function mediaMarkup(item) {
  const media=item.kind==="video"
    ?`<video src="${e(item.media)}" muted loop playsinline preload="metadata" aria-label="${e(item.title)}"></video>`
    :`<img src="${e(item.media)}" alt="${e(item.title)}">`;
  const content=media+`<span class="managed-banner-label"><span class="side-banner-title" data-no-i18n>${e(item.title)}</span>${item.product?'<span class="side-banner-link">Khám phá →</span>':""}</span>`;
  return item.product
    ?`<a class="managed-banner" href="${url(item.product)}">${content}</a>`
    :`<div class="managed-banner">${content}</div>`;
}
function schedule(s) {
  clearTimeout(s.timer);
  s.timer=null;
  if(s.items.length<2||!canPlay())return;
  const duration=s.items[s.index].seconds||s.interval;
  s.timer=setTimeout(()=>draw(s,s.index+1),1000*duration);
}
function syncVideo(s) {
  const video=track(s).querySelector("video");
  if(!video)return;
  video.muted=true;
  if(canPlay())video.play().catch(()=>{});
  else video.pause();
}
function draw(s,index) {
  if(!s.items.length)return;
  s.index=(index+s.items.length)%s.items.length;
  const item=s.items[s.index];
  track(s).innerHTML=item.kind==="product"?promo(item,s.id==="top"?"sky":"peach"):mediaMarkup(item);
  [...dots(s).children].forEach((button,i)=>button.setAttribute("aria-pressed",String(i===s.index)));
  syncVideo(s);
  schedule(s);
}
export function initSideBanners() {
  for(const s of slots)dots(s).onclick=event=>{
    const button=event.target.closest("[data-side-slide]");
    if(button)draw(s,Number(button.dataset.sideSlide));
  };
}
export function renderSideBanners(config,mainPaused) {
  paused=mainPaused;
  let count=0, animated=false;
  for(const s of slots) {
    const setting=config?.[s.id];
    const items=(setting?.enabled?setting.items:[]).map(item=>({...item,
      product:state.catalog.find(p=>+p.id===+item.product_id)}))
      .filter(item=>item.enabled!==false&&(item.kind!=="product"||item.product&&available(item.product)));
    const sig=JSON.stringify([setting?.interval,items]);
    const root=element(s);
    root.hidden=items.length===0;
    if(items.length)count++;
    if(items.length>1||items.some(item=>item.kind==="video"))animated=true;
    if(s.sig===sig)continue;
    const previous=s.items[s.index]?.id;
    s.sig=sig;s.items=items;s.interval=setting?.interval||5;
    root.classList.toggle("has-side-dots",items.length>1);
    dots(s).hidden=items.length<2;
    dots(s).innerHTML=items.map((item,i)=>`<button type="button" data-side-slide="${i}" aria-label="Hiển thị ${e(item.title)}"></button>`).join("");
    if(items.length)draw(s,Math.max(0,items.findIndex(item=>item.id===previous)));
    else{
      clearTimeout(s.timer);s.timer=null;s.index=0;
      track(s).replaceChildren();
    }
  }
  $("promos").hidden=!count;
  $("promos").classList.toggle("one-promo",count===1);
  return {count,animated};
}
export function resumeSideBanners(mainPaused) {
  paused=mainPaused;
  for(const s of slots){syncVideo(s);schedule(s);}
}
