import {api} from "../../dung-chung/js/core.js?v=29";
import {createSeasonParticles} from "./hieu-ung-mua.js?v=29";
const KEY="store:season-particles:v15:"+new URL(".",location.href).pathname;
const hex=/^#[0-9a-f]{6}$/i;

export function initSeason(){
  const root=document.documentElement, engine=createSeasonParticles(), reduce=matchMedia("(prefers-reduced-motion: reduce)");
  const ribbon=document.createElement("section");ribbon.className="season-ribbon";ribbon.hidden=true;ribbon.setAttribute("aria-label","Sự kiện cửa hàng");
  const inner=document.createElement("div");inner.className="wrap season-ribbon-inner";
  const text=document.createElement("strong");
  const toggle=document.createElement("button");toggle.type="button";toggle.className="season-toggle";toggle.hidden=true;
  inner.append(text,toggle);ribbon.append(inner);document.querySelector("header")?.after(ribbon);
  let state=null,pref=true,animKey="",timer=0,loading=false;
  try{pref=localStorage.getItem(KEY)!=="off";}catch{}
  function sync(){
    const p=state?.theme?.particles;
    const available=!!(state?.active&&state.particles&&p?.symbols?.length);
    toggle.hidden=!available;toggle.disabled=reduce.matches;
    const on=available&&pref&&!reduce.matches;
    toggle.textContent=reduce.matches?"Hiệu ứng: giảm chuyển động":"Hiệu ứng rơi: "+(on?"Bật":"Tắt");
    toggle.setAttribute("aria-pressed",String(on));toggle.setAttribute("aria-label","Bật hoặc tắt hiệu ứng rơi trên thiết bị của bạn");
    const next=on&&!document.hidden?JSON.stringify([state.theme.id,state.density,state.speed]):"";
    if(next===animKey)return;
    animKey=next;
    engine.stop();
    if(next)engine.start({...p,density:Math.max(8,Math.min(40,Number(state.density)||24)),speed:Math.max(.5,Math.min(2,Number(state.speed)||1))});
  }
  function apply(value){
    const p=value?.theme,colors=p?.colors;
    const valid=value?.active&&colors&&["accent","hover","background","soft","border"].every(k=>hex.test(colors[k]||""));
    state=valid?value:null;
    if(valid){
      for(const k of ["accent","hover","background","soft","border"])root.style.setProperty("--season-"+k,colors[k]);
      root.dataset.storeSeason=p.id;
      const message=value.message||p.label;
      const label=document.createElement("span");label.textContent=message;
      if(value.message)label.setAttribute("data-no-i18n","");
      if(p.icon==="assets/brand/co-viet-nam.png"||p.emoji==="🇻🇳"){
        const flag=document.createElement("img");
        flag.src="assets/brand/co-viet-nam.png";flag.alt="Cờ Việt Nam";flag.className="season-flag-icon";
        text.replaceChildren(flag,document.createTextNode(" "),label);
      }else text.replaceChildren(document.createTextNode(p.emoji+" "),label);
      ribbon.hidden=false;
    }else{
      delete root.dataset.storeSeason;
      for(const k of ["accent","hover","background","soft","border"])root.style.removeProperty("--season-"+k);
      ribbon.hidden=true;
    }
    sync();
  }
  async function refresh(){
    if(loading||document.hidden)return;
    loading=true;clearTimeout(timer);
    let delay=60000;
    try{const {season}=await api("season");apply(season);
      if(Number.isFinite(season?.next_change_seconds))delay=Math.min(delay,Math.max(1000,(season.next_change_seconds+.25)*1000));
    }catch(error){
      // A failed refresh must not keep a stale event active indefinitely.
      apply(null);console.warn("Không tải được sự kiện:",error.message);
    }finally{loading=false;timer=setTimeout(refresh,delay);}
  }
  toggle.addEventListener("click",()=>{pref=!pref;try{localStorage.setItem(KEY,pref?"on":"off");}catch{}sync();});
  window.addEventListener("storage",e=>{if(e.key===KEY){pref=e.newValue!=="off";sync();}});
  reduce.addEventListener("change",sync);
  document.addEventListener("visibilitychange",()=>{sync();if(!document.hidden)refresh();else clearTimeout(timer);});
  window.addEventListener("pagehide",()=>{engine.stop();animKey="";clearTimeout(timer);});
  window.addEventListener("pageshow",e=>{if(e.persisted){sync();refresh();}});
  refresh();
}
