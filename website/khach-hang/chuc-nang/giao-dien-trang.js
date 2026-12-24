import { api } from "../../dung-chung/js/api.js?v=29";
import { applyPageAppearance,isAppearanceChange } from "../../dung-chung/js/giao-dien-trang.js?v=29";

// Chỉ trang đăng nhập/đăng ký/hỗ trợ gọi API này. Lỗi mạng giữ nguyên HTML gốc.
export function initPageAppearance() {
  const root=document.querySelector("[data-page-appearance]");
  if(!root)return;
  const page=root.dataset.pageAppearance==="support"?"support":"login";
  let serial=0,pending=null;
  function refresh(force=false) {
    if(pending&&!force)return pending;
    const id=++serial;
    const promise=api("page-appearance&page="+page)
      .then(({appearance})=>{if(id===serial&&root.isConnected)applyPageAppearance(root,appearance);})
      .catch(()=>{})
      .finally(()=>{if(pending===promise)pending=null;});
    pending=promise;
    return promise;
  }
  window.addEventListener("storage",event=>{if(isAppearanceChange(event))refresh(true);});
  window.addEventListener("focus",()=>refresh());
  window.addEventListener("pageshow",event=>{if(event.persisted)refresh(true);});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)refresh();});
  setInterval(()=>{if(!document.hidden)refresh();},30000);
  return refresh();
}
