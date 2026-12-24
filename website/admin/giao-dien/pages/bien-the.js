import {api,escapeText as e} from "../../../dung-chung/js/core.js?v=29";
export default async function render({data,detail,signal}){
 let result=await api("admin-shopping-variants");if(signal.aborted)return;
 let groups=result.groups||{},current="",title="",items=[],busy=false;
 const products=data.products||[],lookup=new Map(products.map(p=>[+p.id,p]));
 detail.innerHTML='<section class="panel s27-admin-card"><div class="s27-admin-head"><div><h2>Biến thể sản phẩm</h2><p>Mỗi phiên bản dùng một sản phẩm/SKU độc lập, giữ giá, ảnh và tồn kho riêng.</p></div><button class="button button-purple" type="button" data-new>+ Tạo nhóm</button></div><p data-msg role="status"></p><div data-editor hidden></div><div data-groups></div></section>';
 const q=s=>detail.querySelector(s),editor=q("[data-editor]"),say=x=>q("[data-msg]").textContent=x;
 function list(){
  q("[data-groups]").innerHTML='<div class="table-wrap"><table><thead><tr><th>Nhóm</th><th>Phiên bản</th><th>Thao tác</th></tr></thead><tbody>'+Object.entries(groups).map(([id,g])=>'<tr><td>'+e(g.title)+'</td><td>'+g.items.map(x=>e(x.label)).join(" · ")+'</td><td><button class="button button-outline" type="button" data-edit="'+e(id)+'">Sửa</button> <button class="button button-outline s27-admin-danger" type="button" data-delete="'+e(id)+'">Xóa nhóm</button></td></tr>').join("")+'</tbody></table></div>';
  if(!Object.keys(groups).length)q("[data-groups]").innerHTML='<p class="empty">Chưa có nhóm biến thể.</p>';
 }
 function draw(){
  editor.hidden=false;editor.innerHTML=`<form data-form class="s27-admin-form"><label>Tên nhóm<input data-group-title value="${e(title)}" maxlength="100" required></label><div data-items>${items.map((x,i)=>`<div class="s27-admin-row"><label>Sản phẩm/SKU<select data-id="${i}" required><option value="">Chọn sản phẩm</option>${!lookup.has(+x.id)&&x.id?'<option value="'+Number(x.id)+'" selected>SKU đã xóa</option>':""}${products.map(p=>'<option value="'+Number(p.id)+'" '+(+x.id===+p.id?'selected':'')+'>'+e(p.sku+" · "+p.name+(+p.active?"":" (ẩn)"))+'</option>').join("")}</select></label><label>Nhãn phiên bản<input data-label="${i}" value="${e(x.label)}" maxlength="80" placeholder="Đen · 256 GB" required></label><button class="button button-outline" type="button" data-remove-item="${i}" ${items.length<=2?"disabled":""}>Bỏ</button></div>`).join("")}</div><div class="s27-admin-head"><button class="button button-outline" type="button" data-add-item ${items.length>=12?"disabled":""}>+ Phiên bản</button><button class="button button-outline" type="button" data-cancel>Hủy</button><button class="button button-purple" type="submit">Lưu nhóm</button></div></form>`;
  q("[data-group-title]").oninput=ev=>title=ev.target.value;
  editor.querySelectorAll("[data-id]").forEach(el=>el.onchange=()=>items[+el.dataset.id].id=Number(el.value));
  editor.querySelectorAll("[data-label]").forEach(el=>el.oninput=()=>items[+el.dataset.label].label=el.value);
 }
 function start(id=""){current=id;title=groups[id]?.title||"";items=groups[id]?.items.map(x=>({...x}))||[{id:0,label:""},{id:0,label:""}];draw();}
 async function mutate(body){if(busy)return;busy=true;say("Đang lưu…");try{const r=await api("admin-shopping-variants",body);if(signal.aborted)return;groups=r.groups||{};editor.hidden=true;list();say("Đã lưu.");}catch(err){if(!signal.aborted)say(err.message);}finally{busy=false;}}
 detail.addEventListener("click",ev=>{const b=ev.target.closest("button");if(!b||busy)return;if(b.hasAttribute("data-new"))start();else if(b.dataset.edit)start(b.dataset.edit);else if(b.dataset.delete){if(confirm("Xóa liên kết nhóm? Không xóa sản phẩm hoặc đơn hàng."))mutate({op:"delete",group:b.dataset.delete});}else if(b.hasAttribute("data-add-item")){items.push({id:0,label:""});draw();}else if(b.hasAttribute("data-remove-item")){items.splice(+b.dataset.removeItem,1);draw();}else if(b.hasAttribute("data-cancel"))editor.hidden=true;},{signal});
 detail.addEventListener("submit",ev=>{if(!ev.target.matches("[data-form]"))return;ev.preventDefault();mutate({op:"save",group:current,title,items});},{signal});
 list();
}
