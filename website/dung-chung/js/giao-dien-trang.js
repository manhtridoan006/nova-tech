// Bản render chung của trang thật và xem trước Admin.
// Nội dung cấu hình luôn được đặt bằng textContent, không chèn HTML tùy ý.
const HEX = /^#[0-9a-f]{6}$/i;
const FALLBACK = "#6833eb";
const DEFAULT_IMAGE = "assets/account-hero.webp";
const SYNC_KEY = "code-lo:page-appearance:" + new URL(".", location.href).pathname;
const renderedFaq = new WeakMap();

const color = (value,fallback) => HEX.test(value||"") ? value : fallback;
function luminance(hex) {
  const parts = hex.slice(1).match(/.{2}/g).map(x=>parseInt(x,16)/255)
    .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  return .2126*parts[0]+.7152*parts[1]+.0722*parts[2];
}
function contrast(a,b) {const [hi,lo]=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (hi+.05)/(lo+.05);}
function foreground(hex) {return contrast(hex,"#ffffff")>=contrast(hex,"#111827")?"#ffffff":"#111827";}

export function notifyAppearanceChange() {
  try { localStorage.setItem(SYNC_KEY,Date.now()+":"+Math.random()); } catch {}
}
export function isAppearanceChange(event) { return event.key===SYNC_KEY; }

function brandedText(el, value) {
  if (el.dataset.appearanceText === value) return;
  el.dataset.appearanceText = value;
  const parts = value.split("{shop}");
  if (parts.length===1) {el.textContent=value;return;}
  const name=document.querySelector(".logo [data-shop-name], .admin-logo [data-shop-name]")?.textContent||"code lỏ store";
  const fragment=document.createDocumentFragment();
  for (let i=0;i<parts.length;i++) {
    if(i) {
      const span=document.createElement("span");
      span.setAttribute("data-shop-name","");
      span.textContent=name;
      fragment.append(span);
    }
    fragment.append(document.createTextNode(parts[i]));
  }
  el.replaceChildren(fragment);
}

function renderFaq(section,faq) {
  const key=JSON.stringify(faq);
  if(renderedFaq.get(section)===key)return;
  renderedFaq.set(section,key);
  const open=new Set([...section.querySelectorAll(":scope > details[open] summary")].map(n=>n.textContent));
  section.querySelectorAll(":scope > details, :scope > [data-appearance-empty]").forEach(n=>n.remove());
  for(const row of faq) {
    const details=document.createElement("details");
    const summary=document.createElement("summary");
    const answer=document.createElement("p");
    brandedText(summary,String(row.question||""));
    brandedText(answer,String(row.answer||""));
    details.open=open.has(summary.textContent);
    details.append(summary,answer);
    section.append(details);
  }
  if(!faq.length) {
    const note=document.createElement("p");note.dataset.appearanceEmpty="";
    note.className="support-copy";note.textContent="Chưa có câu hỏi thường gặp.";
    section.append(note);
  }
}

function applyImage(root,url,kind) {
  const img=root.querySelector("[data-appearance-image]");
  if(!img)return;
  const icon=kind==="support" ? img.parentElement.querySelector("i") : null;
  const resolved=url||(kind==="support"?"":DEFAULT_IMAGE);
  if(img.dataset.appearanceSrc===resolved)return;
  img.dataset.appearanceSrc=resolved;
  if(!resolved) {
    img.hidden=true;img.removeAttribute("src");
    if(icon)icon.hidden=false;
    return;
  }
  img.hidden=false;
  if(icon)icon.hidden=true;
  img.onerror=()=>{
    img.onerror=null;
    if(kind==="support") {
      img.hidden=true;if(icon)icon.hidden=false;
    } else if(img.getAttribute("src")!==DEFAULT_IMAGE)img.src=DEFAULT_IMAGE;
    else img.hidden=true;
  };
  img.src=resolved;
}

export function applyPageAppearance(root,view) {
  if(!root||!view?.settings)return;
  const s=view.settings;
  const kind=root.dataset.pageAppearance;
  const isSupport=kind==="support";
  const layouts=isSupport?["faq-first","form-first","stacked"]:["left","right","center"];
  root.dataset.appearanceReady="true";
  root.dataset.appearanceLayout=layouts.includes(s.layout)?s.layout:layouts[0];
  const a=color(s.color_start,"#250c49"), b=color(s.color_end,"#5532aa"), accent=color(s.accent,FALLBACK);
  const white=Math.min(contrast(a,"#ffffff"),contrast(b,"#ffffff"));
  const dark=Math.min(contrast(a,"#111827"),contrast(b,"#111827"));
  const heroInk=white>=4.5?"#ffffff":dark>=4.5?"#111827":"#ffffff";
  const scrim=white<4.5&&dark<4.5?"rgba(0,0,0,.65)":"transparent";
  const vars={
    "--appearance-start":a,"--appearance-end":b,"--appearance-accent":accent,
    "--appearance-button-text":foreground(accent),"--appearance-hero-text":heroInk,
    "--appearance-scrim":scrim,"--appearance-link":contrast(accent,"#ffffff")>=4.5?accent:"#374151"
  };
  for(const [k,v] of Object.entries(vars))root.style.setProperty(k,v);
  for(const el of root.querySelectorAll("[data-appearance]")) {
    const key=el.dataset.appearance;
    if(typeof s[key]!=="string")continue;
    brandedText(el,s[key]);
    if(key==="benefit_one"||key==="benefit_two")el.closest("li").hidden=!s[key].trim();
    if(key==="description"||key==="form_description")el.hidden=!s[key].trim();
  }
  applyImage(root,view.image_url,isSupport?"support":"login");
  const faq=root.querySelector("[data-appearance-faq]");
  if(faq&&Array.isArray(s.faq))renderFaq(faq,s.faq);
}
