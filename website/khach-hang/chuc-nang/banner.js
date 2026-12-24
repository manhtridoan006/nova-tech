import { escapeText } from "../../dung-chung/js/core.js?v=29";
import { $, state } from "./du-lieu-san-pham.js?v=29";
import { icon } from "./bieu-tuong.js?v=29";
import { price, url, available, image } from "./hien-thi-san-pham.js?v=29";
import { initSideBanners,renderSideBanners,resumeSideBanners } from "./banner-phu.js?v=29";
let slideNumber = 0, slides = [], interval = 5, timer, signature = "", paused = false;
function schedule(){
  clearTimeout(timer);
  if(slides.length<2 || paused || document.hidden || $("home").hidden || matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  timer=setTimeout(()=>drawSlide(slideNumber+1),1000*(slides[slideNumber].seconds||interval));
}
function drawSlide(n) {
  if (!slides.length) return;
  slideNumber = (n + slides.length) % slides.length;
  const item=slides[slideNumber];
  const p=item.product;
  const href=p?url(p):"";
  if(item.kind==="product" && p){
    const flagship = p.sku === "NVT-IP16P" && p.name === "iPhone 16 Pro 256GB";
    const title = escapeText(item.title===p.name&&flagship?"iPhone 16 Pro":item.title);
    const theme = flagship ? "" : "alt" + (slideNumber % 3 === 2 ? " third" : "");
    $("slide").innerHTML = `<a class="feature ${theme}" href="${href}">
      <div><div class="maker">${p.brand === "Apple" ? icon("apple") : ""}${escapeText(p.brand)}</div>
      <h1 data-no-i18n>${title}</h1><p class="from">Chỉ từ <strong>${price(p.price)}</strong></p>
      <span class="buy">${state.admin ? "Xem sản phẩm" : "Mua ngay"}</span></div>${flagship ? "" : image(p)}</a>`;
  }else{
    const media=item.kind==="video"?`<video src="${escapeText(item.media)}" muted loop playsinline preload="metadata" aria-label="${escapeText(item.title)}"></video>`:
      `<img src="${escapeText(item.media)}" alt="${escapeText(item.title)}">`;
    const content=media+`<span class="managed-banner-label"><span data-no-i18n>${escapeText(item.title)}</span>${p?'<span>Khám phá →</span>':""}</span>`;
    $("slide").innerHTML=href?`<a class="managed-banner" href="${href}">${content}</a>`:`<div class="managed-banner">${content}</div>`;
    const video=$("slide").querySelector("video");
    if(video){video.muted=true;if(paused||matchMedia("(prefers-reduced-motion: reduce)").matches||document.hidden||$("home").hidden)video.pause();else video.play().catch(()=>{});}
  }
  [...$("dots").children].forEach((dot,i) => dot.setAttribute("aria-pressed",String(i === slideNumber)));
  schedule();
}
function renderBanners() {
  const config=state.home?.banner;
  const next=(config?.enabled?config.items:[]).map(item=>({...item,product:state.catalog.find(p=>+p.id===+item.product_id)}))
    .filter(item=>item.kind!=="product"||item.product&&available(item.product));
  const sig=JSON.stringify([config?.interval,next,state.admin]);
  if(sig!==signature){
    const previous=slides[slideNumber]?.id;
    signature=sig;slides=next;interval=config?.interval||5;
    $("dots").hidden=slides.length<2;
    $("dots").innerHTML=slides.map((item,i)=>`<button type="button" data-slide="${i}" aria-label="Hiển thị ${escapeText(item.title)}"></button>`).join("");
    if(slides.length)drawSlide(Math.max(0,slides.findIndex(item=>item.id===previous)));
    else{$("slide").replaceChildren();clearTimeout(timer);}
  }
  const sides=renderSideBanners(state.home?.side_banners,paused);
  const spot=$("spot"), section=spot.parentElement, controls=$("banner-controls");
  spot.hidden=!slides.length;
  section.hidden=!slides.length&&!sides.count;
  section.classList.toggle("solo",!sides.count);
  section.classList.toggle("side-only",!slides.length&&sides.count>0);
  // Nếu tắt banner chính, chuyển nút tạm dừng lên khung banner phụ.
  const host=slides.length?spot:section;
  if(controls.parentElement!==host)host.append(controls);
  controls.hidden=slides.length<2&&!slides.some(item=>item.kind==="video")&&!sides.animated;
}
function resumeBanner(){
  const video=$("slide").querySelector("video");
  if(video){if(document.hidden||$("home").hidden||paused||matchMedia("(prefers-reduced-motion: reduce)").matches)video.pause();else video.play().catch(()=>{});}
  schedule();
  resumeSideBanners(paused);
}
export function initBanners() {
  initSideBanners();
  $("dots").onclick=e=>{const btn=e.target.closest("[data-slide]");if(btn)drawSlide(+btn.dataset.slide);};
  $("banner-toggle").onclick=()=>{paused=!paused;$("banner-toggle").textContent=paused?"Tiếp tục":"Tạm dừng";$("banner-toggle").setAttribute("aria-pressed",String(paused));resumeBanner();};
  let x;
  $("spot").addEventListener("touchstart",e=>{x=e.touches[0].clientX;},{passive:true});
  $("spot").addEventListener("touchend",e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>44)drawSlide(slideNumber-Math.sign(dx));},{passive:true});
  document.addEventListener("visibilitychange",resumeBanner);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change",resumeBanner);
}
export {renderBanners,resumeBanner};
