import { $,params,state } from "./du-lieu-san-pham.js?v=29";
import { escapeText as e } from "../../dung-chung/js/tien-ich.js?v=29";
import { noticeBody } from "../../dung-chung/js/noi-dung-thong-bao.js?v=29";
import { applyNoticeAppearance } from "../../dung-chung/js/giao-dien-thong-bao.js?v=29";

let current=null, dialog=null, reopen=null, backdrop=null, fingerprint="", previousFocus=null;
let snoozed=null, visibilityBound=false;
const closed=new Set(), boundDialogs=new WeakSet(), boundButtons=new WeakSet();
const read=(name,key)=>{try{return window[name].getItem(key);}catch{return null;}};
const write=(name,key,value)=>{try{window[name].setItem(key,value);}catch{}};
const isOpen=()=>!!dialog?.hasAttribute("open");
function unlock(){
  if(backdrop)backdrop.hidden=true;
  document.body.classList.remove("home-notice-open");
  reopen?.setAttribute("aria-expanded","false");
  if(previousFocus?.isConnected)previousFocus.focus();
  previousFocus=null;
}
function closeNotice(){
  if(!dialog)return;
  if(isOpen()){
    if(!dialog.hasAttribute("data-notice-fallback")&&typeof dialog.close==="function"){
      try{dialog.close();}catch{dialog.removeAttribute("open");}
    }else dialog.removeAttribute("open");
  }
  dialog.removeAttribute("data-notice-fallback");
  unlock();
}
function dismiss(snooze){
  if(current){
    if(snooze){
      snoozed={revision:current.revision,until:Date.now()+current.snooze*60000};
      write("localStorage","store-notice-snooze",JSON.stringify(snoozed));
    }else{
      closed.add(current.revision);
      write("sessionStorage","store-notice-closed",current.revision);
    }
  }
  closeNotice();
}
function autoAllowed(n){
  const home=$("home");
  if(document.hidden||!home||home.hidden||params.toString()||closed.has(n.revision)||read("sessionStorage","store-notice-closed")===n.revision)return false;
  let saved;try{saved=JSON.parse(read("localStorage","store-notice-snooze")||"null");}catch{}
  return ![snoozed,saved].some(item=>item?.revision===n.revision&&item.until>Date.now());
}
function open(manual=false){
  if(!current||!dialog?.isConnected||isOpen()||document.querySelector("dialog[open]")||(!manual&&!autoAllowed(current)))return;
  previousFocus=document.activeElement;
  try{
    if(typeof dialog.showModal==="function"&&typeof dialog.close==="function")dialog.showModal();
  }catch{ /* Trình duyệt/WebView không hỗ trợ modal: dùng lớp dự phòng. */ }
  if(!isOpen()){
    dialog.setAttribute("data-notice-fallback","");
    if(!backdrop){
      backdrop=document.createElement("div");
      backdrop.id="home-notice-backdrop";
      backdrop.hidden=true;
      backdrop.setAttribute("aria-hidden","true");
      backdrop.addEventListener("click",()=>dismiss(false));
      document.body.append(backdrop);
    }
    backdrop.hidden=false;
    dialog.setAttribute("open","");
  }
  document.body.classList.add("home-notice-open");
  reopen?.setAttribute("aria-expanded","true");
  dialog.querySelector("[data-notice-close]")?.focus();
}
function normalizeNotice(n){
  if(!n||typeof n!=="object"||n.enabled===false||typeof n.title!=="string"||!n.title.trim())return null;
  return {...n,message:typeof n.message==="string"?n.message:"",
    cards:Array.isArray(n.cards)?n.cards.filter(c=>c&&typeof c==="object"):[],
    appearance:n.appearance&&typeof n.appearance==="object"?n.appearance:{},
    snooze:Math.max(1,Math.min(1440,Math.trunc(Number(n.snooze)||10))),
    revision:String(n.revision||n.updated||n.title)};
}
function updatedLabel(value){
  if(typeof value!=="string")return "";
  const m=/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(value);
  const date=m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3],+m[4]-7,+m[5],+m[6])):new Date(value);
  if(!Number.isFinite(date.getTime()))return "";
  try{return new Intl.DateTimeFormat("vi-VN",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Ho_Chi_Minh"}).format(date);}
  catch{return m?m[3]+"/"+m[2]+"/"+m[1]+" "+m[4]+":"+m[5]:"";}
}
export function renderNotice(){
  if(!initNotice())return;
  current=normalizeNotice(state.home?.notice);
  reopen.hidden=!current;
  if(!current){closeNotice();fingerprint="";return;}
  const sig=JSON.stringify(current);
  if(sig!==fingerprint||!dialog.querySelector(".home-notice-shell")){
    const updated=updatedLabel(current.updated);
    try{
    dialog.innerHTML=`<div class="home-notice-shell"><div class="home-notice-head"><span class="home-notice-symbol" aria-hidden="true">✦</span><div><h2 id="home-notice-title" data-no-i18n>${e(current.title)}</h2>${updated?`<small>Cập nhật ${e(updated)}</small>`:""}</div><button type="button" data-notice-close aria-label="Đóng thông báo">×</button></div><div class="home-notice-content" data-no-i18n>${noticeBody(current)}</div><div class="home-notice-actions"><button type="button" data-notice-close>Đóng</button><button type="button" data-snooze>Tạm ẩn ${current.snooze} phút</button></div></div>`;
    applyNoticeAppearance(dialog,current.appearance);
    fingerprint=sig;
    }catch(error){current=null;reopen.hidden=true;closeNotice();throw error;}
  }
  open();
}
export function initNotice(){
  const next=$("home-notice"), button=$("reopen-notice");
  if(next!==dialog){if(dialog)closeNotice();dialog=next;fingerprint="";}
  reopen=button;
  if(!dialog||!reopen){current=null;if(reopen)reopen.hidden=true;return false;}
  if(!boundDialogs.has(dialog)){
    const target=dialog;
    boundDialogs.add(target);
    target.addEventListener("click",event=>{
      if(target!==dialog)return;
      if(event.target.closest?.("[data-snooze]"))dismiss(true);
      else if(event.target.closest?.("[data-notice-close]")||event.target===target)dismiss(false);
    });
    target.addEventListener("cancel",event=>{if(target===dialog){event.preventDefault();dismiss(false);}});
    target.addEventListener("close",()=>{if(target===dialog&&!isOpen())unlock();});
    target.addEventListener("keydown",event=>{
      if(target!==dialog||!isOpen()||!target.hasAttribute("data-notice-fallback"))return;
      if(event.key==="Escape"){event.preventDefault();dismiss(false);}
      if(event.key==="Tab"){
        const buttons=target.querySelectorAll("button:not([disabled])");
        const first=buttons[0],last=buttons[buttons.length-1];
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
      }
    });
  }
  if(!boundButtons.has(reopen)){
    boundButtons.add(reopen);
    reopen.onclick=()=>{try{open(true);}catch(error){closeNotice();console.warn("Không mở được thông báo cửa hàng.",error);}};
  }
  if(!visibilityBound){
    visibilityBound=true;
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)try{open();}catch(error){closeNotice();console.warn(error);}});
  }
  return true;
}
