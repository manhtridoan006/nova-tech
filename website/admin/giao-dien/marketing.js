import { api, escapeText, formatMoney } from "../../dung-chung/js/core.js?v=29";
export { api, escapeText as e, formatMoney };
export const checked = value => value ? "checked" : "";
export const productOptions = (products,id=0,optional=true) =>
  (optional ? '<option value="0">Không liên kết sản phẩm</option>' : '<option value="">Chọn sản phẩm</option>') +
  products.map(p=>`<option value="${Number(p.id)}" ${+p.id===+id?"selected":""}>${escapeText(p.name)} · ${escapeText(p.sku)}${+p.active?"":" (ngừng bán)"}</option>`).join("");
export function report(target,message,error=false) {
  const status=target.querySelector("[data-feedback]");
  if(status){status.textContent=message;status.classList.toggle("is-error",error);}
}
export async function submit(target,signal,task,done) {
  if(target.dataset.busy==="true" || signal.aborted)return;
  target.dataset.busy="true";
  const buttons=[...target.querySelectorAll("button")];
  const disabled=buttons.map(b=>b.disabled);
  buttons.forEach(b=>b.disabled=true);
  report(target,"Đang lưu…");
  try {
    const result=await task();
    if(!signal.aborted){done(result);report(target,"Đã lưu thành công.");}
  } catch(error){if(!signal.aborted)report(target,error.message,true);}
  finally{delete target.dataset.busy;buttons.forEach((b,i)=>b.disabled=disabled[i]);}
}
