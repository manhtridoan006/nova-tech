import { $,state } from "./du-lieu-san-pham.js?v=29";
import { card } from "./the-san-pham.js?v=29";
import { available } from "./hien-thi-san-pham.js?v=29";
import { refreshHearts } from "./yeu-thich.js?v=29";
let clockBase=Date.now()/1000, monotonicBase=performance.now(), lastPhase="", signature="";
export function setServerTime(now){
  if(Number.isFinite(Number(now))){clockBase=Number(now);monotonicBase=performance.now();}
}
const currentTime=()=>clockBase+(performance.now()-monotonicBase)/1000;
function phase(){
  const f=state.home?.flash;
  if(!f?.enabled)return "off";
  const t=currentTime();
  return t<f.start_at?"soon":t<f.end_at?"active":"ended";
}
export function flashProducts(){
  const value=state.home?.flash;
  if(!["soon","active"].includes(phase()))return [];
  return value.ids.map(id=>state.catalog.find(p=>+p.id===+id)).filter(p=>p&&available(p));
}
export function renderFlash(){
  const f=state.home?.flash,p=phase(),deals=flashProducts();
  $("sale").hidden=!deals.length;
  $("sale-name").textContent=f?.title||"Flash Sale";
  $("sale-label").textContent=p==="soon"?"Bắt đầu sau":"Kết thúc sau";
  const sig=JSON.stringify([p,deals,state.admin]);
  if(sig!==signature){signature=sig;$("deals").innerHTML=deals.slice(0,10).map(card).join("");refreshHearts();}
  lastPhase=p;
  tick();
}
function tick(){
  const f=state.home?.flash,p=phase();
  if(p!==lastPhase&&state.ready){
    lastPhase=p;
    renderFlash();
    document.dispatchEvent(new Event("flash:phase"));
    document.dispatchEvent(new Event("store:refresh"));
    return;
  }
  if(!["soon","active"].includes(p))return;
  const seconds=Math.max(0,Math.ceil((p==="soon"?f.start_at:f.end_at)-currentTime()));
  const values=[Math.floor(seconds/86400),Math.floor(seconds/3600)%24,Math.floor(seconds/60)%60,seconds%60];
  $("clock").querySelectorAll("b").forEach((b,i)=>b.textContent=String(values[i]).padStart(2,"0"));
  $("clock").setAttribute("aria-label",`${p==="soon"?"Bắt đầu":"Kết thúc"} sau ${values[0]} ngày ${values[1]} giờ ${values[2]} phút ${values[3]} giây`);
}
export function initFlash(){
  setInterval(tick,1000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick();});
}
