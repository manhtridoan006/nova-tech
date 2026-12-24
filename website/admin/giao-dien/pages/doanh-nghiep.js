import {api,escapeText as e,formatMoney as money} from "../../../dung-chung/js/core.js?v=29";
import {purchaseTotal,purchaseKey,validLines} from "./enterprise-state.js?v=29";
const labels={draft:"Chờ nhập",received:"Đã nhập",cancelled:"Đã hủy"};
const tabs=[["tong-quan","Tổng quan vận hành"],["nha-cung-cap","Nhà cung cấp"],["phieu-nhap","Phiếu nhập kho"]];
const url=section=>"admin-enterprise&section="+section;
const num=v=>Number(v)||0;
const code=id=>"PN-"+String(id).padStart(6,"0");
const status=p=>'<span class="e28-status '+e(p.status)+'">'+e(p.status==="draft"&&+p.has_receipts?"Nhập một phần":labels[p.status]||p.status)+'</span>';
const empty=(n,message)=>'<tr><td colspan="'+n+'" class="empty">'+e(message)+'</td></tr>';
const table=(heads,rows)=>'<div class="table-wrap e28-table"><table><thead><tr>'+heads.map(x=>'<th>'+e(x)+'</th>').join("")+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
const pager=p=>'<div class="e28-head e28-pager"><button type="button" class="button button-outline" data-page="'+(p.page-1)+'" '+(p.page<=1?"disabled":"")+'>Trước</button><span>Trang '+p.page+'/'+p.pages+' · '+p.total+' mục</span><button type="button" class="button button-outline" data-page="'+(p.page+1)+'" '+(p.page>=p.pages?"disabled":"")+'>Sau</button></div>';
export default async function render({detail,data,signal,subview,refresh}){
 const view=tabs.some(([id])=>id===subview)?subview:"tong-quan";
 detail.innerHTML='<nav class="e28-tabs" aria-label="Vận hành doanh nghiệp">'+tabs.map(([id,label])=>'<a href="#doanh-nghiep/'+id+'" '+(view===id?'aria-current="page"':'')+'>'+label+'</a>').join("")+'</nav><p class="e28-msg" role="status" data-message></p><div data-enterprise></div>';
 const root=detail.querySelector("[data-enterprise]"),msg=detail.querySelector("[data-message]");
 let page=1,q="",filter="",state,busy=false,editor=null,items=[],purchaseDraft=null,receiptKey=null;
 const say=(text="",error=false)=>{msg.textContent=text;msg.classList.toggle("form-message",error);};
 const products=(data?.products||[]).filter(p=>num(p.id)>0);
 const lookup=new Map(products.map(p=>[+p.id,p]));
 async function run(work){if(busy||signal.aborted)return;busy=true;say("Đang xử lý…");try{await work();if(!signal.aborted&&msg.textContent==="Đang xử lý…")say();}catch(err){if(!signal.aborted)say(err.message,true);}finally{busy=false;}}
 const block=(title,body,description="")=>'<section class="panel e28-card"><h2>'+e(title)+'</h2>'+(description?'<p class="e28-muted">'+e(description)+'</p>':'')+body+'</section>';

 function dashboard(s){
   const metric=(label,value,link,sub)=>'<a href="'+link+'" class="panel e28-metric"><small>'+e(label)+'</small><strong>'+e(value)+'</strong><span>'+e(sub)+'</span></a>';
   root.innerHTML='<div class="e28-metrics">'+
   metric("Đơn chờ xác nhận",num(s.orders.pending),"#don-hang","Toàn bộ đơn đang chờ")+
   metric("Chờ xác nhận > 24 giờ",num(s.orders.old_pending),"#don-hang","Tính từ lúc tạo đơn")+
   metric("Đang giao, đơn tạo > 72 giờ",num(s.orders.old_shipping),"#don-hang","Không phải thời gian vận chuyển thực tế")+
   metric("Hỗ trợ chưa xử lý > 24 giờ",num(s.support),"#ho-tro","Theo lần cập nhật cuối")+
   metric("Đổi trả chờ duyệt > 24 giờ",num(s.returns),"#doi-tra","Theo lần cập nhật cuối")+
   metric("Phiếu chờ nhập",num(s.waiting),"#doanh-nghiep/phieu-nhap","Bao gồm phiếu đã nhập một phần")+
   metric("Nhà cung cấp hoạt động",num(s.suppliers),"#doanh-nghiep/nha-cung-cap","Danh mục nhà cung cấp")+
   metric("Giá trị phiếu hoàn tất 30 ngày",money(s.receipts.value),"#doanh-nghiep/phieu-nhap",num(s.receipts.receipts)+" phiếu đã nhập; không phải chi phí đã thanh toán")+
   '</div>'+block("Phiếu nhập gần đây",table(["Mã phiếu","Nhà cung cấp","Ngày nhập","Giá trị"],s.recent.map(p=>'<tr><td>'+code(p.id)+'</td><td>'+e(p.supplier_name)+'</td><td>'+e(p.received_at)+'</td><td>'+money(p.total)+'</td></tr>').join("")||empty(4,"Chưa có phiếu đã nhập."))+'<a class="button button-outline" href="#doanh-nghiep/phieu-nhap">Xem phiếu nhập</a>');
 }
 function suppliers(s){
   root.innerHTML=block("Danh sách nhà cung cấp",
   '<div class="e28-head"><form data-search class="e28-head"><input name="q" maxlength="100" placeholder="Tên hoặc mã nhà cung cấp" aria-label="Tìm nhà cung cấp" value="'+e(s.q)+'"><button type="submit" class="button button-outline">Tìm kiếm</button></form><button type="button" class="button button-purple" data-new-supplier>+ Nhà cung cấp</button></div><div data-editor hidden></div>'+
   table(["Mã","Nhà cung cấp","Liên hệ","Trạng thái","Thao tác"],s.rows.map(p=>'<tr><td>'+e(p.code)+'</td><td><strong>'+e(p.name)+'</strong></td><td>'+e(p.phone)+'<small>'+e(p.email)+'</small></td><td><span class="e28-status '+(+p.active?"received":"cancelled")+'">'+(+p.active?"Hoạt động":"Ngừng hợp tác")+'</span></td><td><button type="button" data-supplier="'+num(p.id)+'" class="button button-outline">Sửa</button></td></tr>').join("")||empty(5,"Không tìm thấy nhà cung cấp."))+pager(s),
   "Ngừng hợp tác không xóa lịch sử phiếu nhập. Chỉ nhà cung cấp đang hoạt động được chọn khi tạo phiếu.");
 }
 function supplierEditor(p={}){
   const target=root.querySelector("[data-editor]");target.hidden=false;
   target.innerHTML='<form data-supplier-form class="e28-form"><h3>'+(p.id?"Sửa nhà cung cấp":"Thêm nhà cung cấp")+'</h3><input type="hidden" name="id" value="'+num(p.id)+'"><input type="hidden" name="revision" value="'+num(p.revision)+'"><div class="e28-form-grid"><label>Mã nhà cung cấp<input name="code" maxlength="40" required value="'+e(p.code||"")+'"></label><label>Tên nhà cung cấp<input name="name" required maxlength="160" value="'+e(p.name||"")+'"></label><label>Điện thoại<input name="phone" maxlength="32" value="'+e(p.phone||"")+'"></label><label>Email<input name="email" type="email" maxlength="190" value="'+e(p.email||"")+'"></label><label>Trạng thái<select name="active"><option value="1" '+(p.active===undefined||+p.active?"selected":"")+'>Hoạt động</option><option value="0" '+(p.active!==undefined&&!+p.active?"selected":"")+'>Ngừng hợp tác</option></select></label></div><label>Ghi chú<textarea name="note" maxlength="500" rows="3">'+e(p.note||"")+'</textarea></label><div class="e28-head"><button class="button button-purple" type="submit">Lưu nhà cung cấp</button><button class="button button-outline" type="button" data-close-editor>Hủy</button></div></form>';
   target.scrollIntoView({block:"nearest"});
 }
 function purchases(s){
   root.innerHTML=block("Phiếu nhập kho",
   '<div class="e28-head"><label>Trạng thái <select data-filter aria-label="Lọc phiếu nhập"><option value="">Tất cả</option>'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'" '+(s.status===k?"selected":"")+'>'+v+'</option>').join("")+'</select></label><div class="e28-actions"><a class="button button-outline" href="api.php?action=admin-warehouse-export" download>Xuất đợt nhập CSV (30 ngày)</a><button type="button" class="button button-purple" data-new-purchase>+ Tạo phiếu nhập</button></div></div><div data-editor hidden></div>'+
   table(["Mã phiếu","Nhà cung cấp","Ngày tạo","Trạng thái","Giá trị","Thao tác"],s.rows.map(p=>'<tr><td>'+code(p.id)+'</td><td>'+e(p.supplier_name)+'</td><td>'+e(p.created_at)+'</td><td>'+status(p)+'</td><td>'+money(p.total)+'</td><td><button class="button button-outline" type="button" data-purchase="'+num(p.id)+'">Chi tiết</button></td></tr>').join("")||empty(6,"Chưa có phiếu."))+pager(s),
   "Nhập theo từng đợt hoặc nhận hết số còn lại. Phiếu đã nhận một phần không thể hủy.");
 }
 async function newPurchase(){
   const r=await api(url("supplier-options"));if(signal.aborted)return;
   if(!r.rows.length){say("Hãy tạo nhà cung cấp đang hoạt động trước.",true);return;}
   if(!products.length){say("Hãy thêm sản phẩm trước.",true);return;}
   purchaseDraft={key:purchaseKey(),supplier:"",note:"",suppliers:r.rows};items=[{id:0,quantity:1,unit_cost:0}];
   editor=root.querySelector("[data-editor]");editor.hidden=false;
   editor.innerHTML='<form class="e28-form" data-purchase-form><h3>Tạo phiếu nhập kho</h3><label>Nhà cung cấp<select name="supplier_id" required><option value="">Chọn nhà cung cấp</option>'+r.rows.map(p=>'<option value="'+num(p.id)+'">'+e(p.code+" · "+p.name)+'</option>').join("")+'</select></label><div data-lines></div><button type="button" class="button button-outline" data-add-line>+ Thêm sản phẩm</button><label>Ghi chú<textarea name="note" maxlength="500" rows="3"></textarea></label><div class="e28-head"><strong data-total>0₫</strong><div class="e28-actions"><button type="button" class="button button-outline" data-close-editor>Hủy</button><button type="submit" class="button button-purple">Tạo phiếu</button></div></div></form>';
   drawLines();editor.scrollIntoView({block:"nearest"});
 }
 function drawLines(){
   const list=editor.querySelector("[data-lines]");
   list.innerHTML=items.map((line,i)=>'<div class="e28-line"><label>Sản phẩm/SKU<select data-line="'+i+'" data-field="id" required><option value="">Chọn SKU</option>'+products.map(p=>'<option value="'+num(p.id)+'" '+(+line.id===+p.id?"selected":"")+'>'+e(p.sku+" · "+p.name)+'</option>').join("")+'</select></label><label>Số lượng<input type="number" min="1" max="100000" step="1" required data-line="'+i+'" data-field="quantity" value="'+e(line.quantity)+'"></label><label>Giá nhập (₫)<input type="number" min="0" max="2000000000" step="1" required data-line="'+i+'" data-field="unit_cost" value="'+e(line.unit_cost)+'"></label><button type="button" class="button button-outline" data-remove-line="'+i+'" '+(items.length<=1?"disabled":"")+'>Bỏ</button></div>').join("");
   editor.querySelector("[data-add-line]").disabled=items.length>=20;
   updateTotal();
 }
 function updateTotal(){if(editor){editor.querySelector("[data-total]").textContent="Tổng giá trị: "+money(purchaseTotal(items));}}
 async function purchaseDetail(id){
   const d=await api(url("purchase")+"&id="+id);if(signal.aborted)return;
   const p=d.purchase,target=root.querySelector("[data-editor]");target.hidden=false;
   p.has_receipts=d.items.some(x=>num(x.received)>0);
   receiptKey=purchaseKey();
   const quantity=d.items.reduce((n,x)=>n+num(x.quantity),0),received=d.items.reduce((n,x)=>n+num(x.received),0);
   const hist=d.receipts||[];
   const history=hist.length?table(["Đợt / thời gian","SKU","Số nhận","Giá nhập","Kho trước → sau"],hist.map(x=>'<tr><td>#'+num(x.id)+'<small>'+e(x.received_at)+'</small></td><td>'+e(d.items.find(i=>+i.product_id===+x.product_id)?.sku||x.product_id)+'</td><td>'+num(x.quantity)+'</td><td>'+money(x.unit_cost)+'</td><td>'+num(x.stock_before)+' → '+num(x.stock_after)+'</td></tr>').join("")):d.legacy_receipt?'<p>Phiếu đã nhập toàn bộ ở bản trước V29. Không có lịch sử từng đợt.</p>'+table(["SKU","Số nhận","Kho trước → sau"],d.items.map(x=>'<tr><td>'+e(x.sku)+'</td><td>'+num(x.quantity)+'</td><td>'+(x.stock_before===null?"—":num(x.stock_before)+" → "+num(x.stock_after))+'</td></tr>').join("")):'<p>Chưa có đợt nhận hàng.</p>';
   const rows=d.items.map(x=>'<tr><td><strong>'+e(x.sku)+'</strong><small>'+e(x.product_name)+'</small></td><td>'+num(x.quantity)+'</td><td>'+num(x.received)+'</td><td>'+num(x.remaining)+'</td><td>'+money(x.unit_cost)+'</td></tr>').join("");
   const partial=p.status==="draft"?'<form class="e28-form" data-receipt-form data-id="'+num(p.id)+'"><h3>Nhận hàng đợt mới</h3><p>Nhập số lượng thực nhận lần này (0 nếu chưa nhận SKU đó).</p>'+d.items.filter(x=>num(x.remaining)>0).map(x=>'<label>'+e(x.sku+" · "+x.product_name)+' — còn '+num(x.remaining)+'<input type="number" min="0" max="'+num(x.remaining)+'" step="1" required name="qty-'+num(x.product_id)+'" value="0"></label>').join("")+'<button type="submit" class="button button-purple">Xác nhận đợt nhập</button></form><div class="e28-actions"><button class="button button-outline" type="button" data-receive="'+num(p.id)+'">Nhận hết hàng còn lại</button>'+(!received?'<button class="button button-outline e28-danger" type="button" data-cancel="'+num(p.id)+'">Hủy phiếu</button>':'')+'</div>':"";
   target.innerHTML='<div class="e28-form"><div class="e28-head"><h3>'+code(p.id)+' · '+e(p.supplier_name)+'</h3>'+status(p)+'<button type="button" class="button button-outline" data-close-editor>Đóng</button></div><p>Ngày tạo: '+e(p.created_at)+(p.received_at?" · Hoàn tất nhập: "+e(p.received_at):"")+'</p>'+(p.note?'<p>Ghi chú: '+e(p.note)+'</p>':'')+'<p><strong>Đã nhận '+received+' / '+quantity+' sản phẩm</strong></p><progress class="w29-progress" max="'+Math.max(1,quantity)+'" value="'+received+'"></progress>'+table(["SKU / sản phẩm","Số đặt","Đã nhận","Còn lại","Giá nhập"],rows)+'<p><strong>Giá trị phiếu: '+money(p.total)+'</strong></p>'+partial+'<h3>Lịch sử đợt nhập</h3>'+history+(d.receipt_history_truncated?'<p>Hiển thị 200 dòng gần nhất. Xuất CSV để xem lịch sử 30 ngày.</p>':'')+'</div>';
   target.scrollIntoView({block:"nearest"});
 }
 async function load(){
   if(view==="tong-quan"){const s=await api(url("overview"));if(!signal.aborted)dashboard(s);return;}
   if(view==="nha-cung-cap"){state=await api(url("suppliers")+"&page="+page+"&q="+encodeURIComponent(q));if(!signal.aborted){page=state.page;suppliers(state);}return;}
   state=await api(url("purchases")+"&page="+page+"&status="+encodeURIComponent(filter));if(!signal.aborted){page=state.page;purchases(state);}
 }
 root.addEventListener("input",ev=>{const el=ev.target;if(el.dataset.line!==undefined&&items[+el.dataset.line]){items[+el.dataset.line][el.dataset.field]=Number(el.value);updateTotal();}},{signal});
 root.addEventListener("change",ev=>{const el=ev.target;if(el.matches("[data-filter]"))run(async()=>{filter=el.value;page=1;await load();});else if(el.dataset.line!==undefined&&items[+el.dataset.line]){items[+el.dataset.line][el.dataset.field]=Number(el.value);updateTotal();}},{signal});
 root.addEventListener("submit",ev=>{
   ev.preventDefault();if(busy)return;
   const f=Object.fromEntries(new FormData(ev.target));
   if(ev.target.matches("[data-search]"))run(async()=>{q=f.q;page=1;await load();});
   else if(ev.target.matches("[data-supplier-form]"))run(async()=>{await api("admin-enterprise",{...f,op:"supplier-save"});page=1;await load();say("Đã lưu nhà cung cấp.");});
   else if(ev.target.matches("[data-receipt-form]")){
     const id=Number(ev.target.dataset.id),lines=Object.entries(f).filter(([k,v])=>k.startsWith("qty-")&&Number(v)>0).map(([k,v])=>({id:Number(k.slice(4)),quantity:Number(v)}));
     if(!lines.length||lines.some(x=>!Number.isSafeInteger(x.quantity)||x.quantity<1)){say("Nhập số lượng thực nhận hợp lệ.",true);return;}
     if(!receiptKey||!confirm("Xác nhận số lượng đợt này? Tồn kho sẽ được cộng theo số đã nhận."))return;
     run(async()=>{await api("admin-enterprise",{op:"receive-part",id,request_key:receiptKey,items:lines});if(!signal.aborted)await refresh();});
   }
   else if(ev.target.matches("[data-purchase-form]")){
     if(!validLines(items)||items.some(x=>!lookup.has(x.id))){say("Chọn SKU khác nhau, số lượng và giá nhập hợp lệ.",true);return;}
     if(!purchaseDraft)return;
     const body={op:"purchase-create",supplier_id:Number(f.supplier_id),note:f.note,items:items.map(x=>({...x})),request_key:purchaseDraft.key};
     run(async()=>{const r=await api("admin-enterprise",body);page=1;filter="";await load();if(!signal.aborted){say("Đã tạo "+code(r.id)+". Chưa cộng kho.");await purchaseDetail(r.id);}});
   }
 },{signal});
 root.addEventListener("click",ev=>{
   const b=ev.target.closest("button");if(!b||busy||b.disabled)return;
   if(b.dataset.page!==undefined)run(async()=>{page=+b.dataset.page;await load();});
   else if(b.hasAttribute("data-new-supplier"))supplierEditor();
   else if(b.dataset.supplier){const p=state.rows.find(x=>+x.id===+b.dataset.supplier);if(p)supplierEditor(p);}
   else if(b.hasAttribute("data-new-purchase"))run(newPurchase);
   else if(b.dataset.purchase)run(()=>purchaseDetail(+b.dataset.purchase));
   else if(b.hasAttribute("data-close-editor")){root.querySelector("[data-editor]").hidden=true;purchaseDraft=null;editor=null;items=[];}
   else if(b.hasAttribute("data-add-line")&&items.length<20){items.push({id:0,quantity:1,unit_cost:0});drawLines();}
   else if(b.dataset.removeLine!==undefined&&items.length>1){items.splice(+b.dataset.removeLine,1);drawLines();}
   else if(b.dataset.receive||b.dataset.cancel){const receive=Boolean(b.dataset.receive),id=+(b.dataset.receive||b.dataset.cancel);if(!confirm(receive?"Xác nhận đã nhận hết hàng còn lại? Tồn kho chỉ cộng phần chưa nhận, phiếu không thể hủy.":"Hủy phiếu chưa nhập? Tồn kho không thay đổi."))return;
     run(async()=>{await api("admin-enterprise",{op:receive?"receive":"cancel",id});if(signal.aborted)return;if(receive){await refresh();return;}await load();say("Đã hủy "+code(id));});}
 },{signal});
 await run(load);
}
