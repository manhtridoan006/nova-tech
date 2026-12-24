import {api,escapeText as e,formatMoney as money} from "../../dung-chung/js/core.js?v=29";
import {parseSpecifications} from "../../dung-chung/js/product-specs.js?v=29";
import {compared,toggleCompare,clearCompare,recentlyViewed,clearRecent,rememberProduct,isShoppingStorage,syncShoppingStorage} from "./mua-sam-pro-state.js?v=29";
const byId=id=>document.getElementById(id);
let dialog,launcher,seq=0,initialized=false;
const text=(p)=>e(p?.name||"Sản phẩm không còn bán");
export function compareButton(p){
 const id=Number(p.id),selected=compared().includes(id);
 return '<button class="s27-compare" type="button" data-compare-id="'+id+'" aria-pressed="'+selected+'">'+(selected?"✓ Đã chọn":"＋ So sánh")+'</button>';
}
function syncButtons(){
 const list=compared();for(const b of document.querySelectorAll("[data-compare-id]")){
   const on=list.includes(Number(b.dataset.compareId));b.setAttribute("aria-pressed",String(on));b.textContent=on?"✓ Đã chọn":"＋ So sánh";
 }
 if(launcher){launcher.textContent="So sánh ("+list.length+"/3)";launcher.setAttribute("aria-label","So sánh sản phẩm, đã chọn "+list.length);}
}
function mini(p){return '<a class="s27-mini" href="san-pham.html?id='+Number(p.id)+'">'+(p.image?'<img src="'+e(p.image)+'" alt="" loading="lazy" decoding="async">':'<span class="s27-noimage">Không có ảnh</span>')+'<span data-no-i18n>'+text(p)+'</span><strong>'+money(p.price)+'</strong><small>'+(+p.stock>0?"Còn hàng":"Hết hàng")+'</small></a>';}
export function renderRecent(products,exclude=0){
 const root=byId("shopping-recent");if(!root)return;
 const lookup=new Map(products.map(p=>[+p.id,p]));const shown=recentlyViewed().filter(id=>id!==exclude).map(id=>lookup.get(id)).filter(Boolean);
 root.hidden=!shown.length;
 root.innerHTML=shown.length?'<div class="s27-heading"><h2>Đã xem gần đây</h2><button type="button" class="text-button" data-clear-recent>Xóa lịch sử</button></div><div class="s27-mini-grid">'+shown.map(mini).join("")+'</div>':"";
 root.querySelector("[data-clear-recent]")?.addEventListener("click",()=>{clearRecent();renderRecent(products,exclude);});
}
function close(){if(!dialog)return;try{dialog.close();}catch{dialog.removeAttribute("open");}++seq;}
async function renderCompare(){
 const token=++seq,ids=compared();
 dialog.querySelector("[data-compare-content]").innerHTML=ids.length?'<p role="status">Đang tải thông tin mới nhất…</p>':'<p>Chưa chọn sản phẩm. Nhấn “So sánh” ở danh mục hoặc trang sản phẩm.</p>';
 if(!ids.length)return;
 const results=await Promise.all(ids.map(id=>api("product&id="+id).then(r=>r.product).catch(()=>null)));
 if(token!==seq||!dialog.open)return;
 const row=(label,values)=>'<tr><th scope="row">'+e(label)+'</th>'+values.map(v=>'<td>'+v+'</td>').join("")+'</tr>';
 const specKeys=new Map(),parsed=results.map(p=>{const m=new Map();if(p)for(const {label,value} of parseSpecifications(p.specifications)){const tag=(label||"Thông số khác").trim();const k=tag.toLocaleLowerCase("vi");if(!specKeys.has(k))specKeys.set(k,tag);m.set(k,m.has(k)?m.get(k)+"; "+value:value);}return m;});
 dialog.querySelector("[data-compare-content]").innerHTML='<div class="s27-table"><table><thead><tr><th scope="col">Sản phẩm</th>'+ids.map((id,i)=>'<th scope="col">'+(results[i]?mini(results[i]):'<p>Không tải được hoặc đã ngừng bán.</p>')+'<button type="button" class="text-button" data-remove-compare="'+id+'">Bỏ chọn</button></th>').join("")+'</tr></thead><tbody>'+
 row("Giá bán",results.map(p=>p?money(p.price):"—"))+row("Thương hiệu",results.map(p=>p?e(p.brand):"—"))+row("Danh mục",results.map(p=>p?e(p.category):"—"))+row("Tồn kho",results.map(p=>p?(+p.stock>0?"Còn "+Number(p.stock):"Hết hàng"):"—"))+[...specKeys].slice(0,50).map(([k,label])=>row(label,parsed.map(m=>e(m.get(k)||"—")))).join("")+'</tbody></table></div><p class="s27-hint">Giá và tồn kho tại thời điểm mở bảng. Kiểm tra lại khi đặt hàng.</p>';
}
function openCompare(){if(!dialog.open){try{dialog.showModal();}catch{dialog.hidden=false;dialog.setAttribute("open","");}}renderCompare();}
export function initShoppingPro(){
 if(initialized)return;initialized=true;
 const tools=document.querySelector(".tools");if(!tools)return;
 launcher=document.createElement("button");launcher.type="button";launcher.className="s27-launch";launcher.onclick=openCompare;tools.append(launcher);
 dialog=document.createElement("dialog");dialog.className="s27-dialog";dialog.setAttribute("aria-label","So sánh sản phẩm");
 dialog.innerHTML='<div class="s27-heading"><h2>So sánh sản phẩm</h2><button type="button" data-close-compare aria-label="Đóng">✕</button></div><div data-compare-content></div><div class="s27-heading"><button type="button" class="text-button danger" data-clear-compare>Xóa danh sách</button><button type="button" class="button button-purple" data-refresh-compare>Làm mới</button></div>';
 document.body.append(dialog);syncButtons();
 const notice=document.createElement("div");notice.className="s27-live";notice.setAttribute("role","status");notice.hidden=true;document.body.append(notice);let timer;
 function say(message){notice.textContent=message;notice.hidden=false;clearTimeout(timer);timer=setTimeout(()=>notice.hidden=true,3200);}
 document.addEventListener("click",ev=>{
   const b=ev.target.closest?.("[data-compare-id],[data-remove-compare],[data-clear-compare],[data-close-compare],[data-refresh-compare]");if(!b)return;
   if(b.hasAttribute("data-close-compare")){close();return;}
   if(b.hasAttribute("data-refresh-compare")){renderCompare();return;}
   if(b.hasAttribute("data-clear-compare"))clearCompare();else{
     const r=toggleCompare(b.dataset.compareId||b.dataset.removeCompare);if(!r.ok){say("Chỉ so sánh tối đa 3 sản phẩm.");return;}
     if(b.dataset.compareId)say(r.ids.includes(+b.dataset.compareId)?"Đã thêm vào so sánh.":"Đã bỏ khỏi so sánh.");
   }
   syncButtons();if(dialog.open)renderCompare();
 });
 dialog.addEventListener("close",()=>++seq);
 window.addEventListener("storage",ev=>{if(isShoppingStorage(ev.key)){syncShoppingStorage();syncButtons();if(dialog.open)renderCompare();}});
}
export async function enhanceProduct(product){
 rememberProduct(product.id);
 const root=byId("shopping-related");if(!root)return;
 try{
   const ids=recentlyViewed().filter(id=>id!==+product.id).slice(0,6);
   const r=await api("shopping-product&id="+Number(product.id)+"&recent="+ids.join(","));if(!root.isConnected)return;
   const variants=byId("shopping-variants");
   if(variants&&r.variants?.length>1){
     variants.hidden=false;variants.innerHTML='<h3>Phiên bản sản phẩm</h3><div class="s27-variants">'+r.variants.map(v=>'<a class="'+(+v.id===+product.id?"current":"")+'" href="san-pham.html?id='+Number(v.id)+'" '+(+v.id===+product.id?'aria-current="page"':'')+'><strong data-no-i18n>'+e(v.label)+'</strong><small>'+money(v.price)+' · '+(+v.stock>0?"Còn hàng":"Hết hàng")+'</small></a>').join("")+'</div>';
   }
   if(r.related?.length){root.hidden=false;root.innerHTML='<div class="s27-heading"><h2>Sản phẩm liên quan</h2></div><div class="s27-mini-grid">'+r.related.map(mini).join("")+'</div>';}
   renderRecent(r.recent||[],+product.id);
 }catch{ /* Recommendations optional, must not block add-to-cart. */ }
}
