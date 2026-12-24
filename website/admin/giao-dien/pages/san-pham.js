import { api, escapeText as e, formatMoney, openDialog, connectForm, categories, normalize } from "../../../dung-chung/js/core.js?v=29";
import { paginate,mountPager } from "../../../dung-chung/js/phan-trang.js?v=29";

const saved={page:1,search:"",category:"",status:""};
export default function render({ data, detail, dialog, refresh, signal }) {
  detail.innerHTML=`<div class="panel-heading"><div><h2>Danh sách sản phẩm</h2><p>${data.products.length} sản phẩm trong hệ thống</p></div><a class="button button-purple" href="quan-ly-san-pham.html">+ Thêm sản phẩm</a></div>
    <div class="admin-product-filter">
      <label>Tìm sản phẩm<input type="search" data-product-search placeholder="Tên, SKU hoặc thương hiệu" value="${e(saved.search)}"></label>
      <label>Danh mục<select data-product-category><option value="">Tất cả danh mục</option>${categories.map(c=>`<option value="${e(c)}">${e(c)}</option>`).join("")}</select></label>
      <label>Trạng thái<select data-product-status><option value="">Tất cả</option><option value="active">Đang bán</option><option value="hidden">Đã ẩn</option><option value="empty">Hết hàng</option></select></label>
    </div>
    <div class="table-wrap"><table aria-label="Danh sách sản phẩm"><thead><tr><th scope="col">Sản phẩm</th><th scope="col">Danh mục</th><th scope="col">Giá bán</th><th scope="col">Tồn kho</th><th scope="col">Trạng thái</th><th scope="col">Thao tác</th></tr></thead><tbody data-product-rows></tbody></table></div>
    <nav class="pagination-bar" id="admin-product-pager" aria-label="Phân trang sản phẩm Admin" hidden></nav>`;
  const search=detail.querySelector("[data-product-search]"),category=detail.querySelector("[data-product-category]"),status=detail.querySelector("[data-product-status]");
  category.value=saved.category;status.value=saved.status;
  function draw(){
    const query=normalize(saved.search);
    const all=data.products.filter(p=>(!query||normalize([p.name,p.sku,p.brand].join(" ")).includes(query))&&(!saved.category||p.category===saved.category)&&(!saved.status||(saved.status==="active"?+p.active:saved.status==="hidden"?!+p.active:+p.stock===0)));
    const paging=paginate(all,saved.page);saved.page=paging.page;
    detail.querySelector("[data-product-rows]").innerHTML=paging.items.map(item=>`<tr>
      <td><div class="admin-product-cell">${item.image?`<img src="${e(item.image)}" alt="" loading="lazy" decoding="async">`:"<span class='admin-product-placeholder'></span>"}<div><a class="order-link" href="quan-ly-san-pham.html?id=${Number(item.id)}">${e(item.name)}</a><small>${e(item.sku)} · ${e(item.brand)}</small></div></div></td>
      <td>${e(item.category)}</td><td><strong>${formatMoney(item.price)}</strong>${+item.old_price>+item.price?`<small class="admin-product-old"><del>${formatMoney(item.old_price)}</del></small>`:""}</td>
      <td><span class="pill ${+item.stock<5?"amber":"green"}">${Number(item.stock)}</span></td><td><span class="pill ${Number(item.active)?"green":"purple"}">${Number(item.active)?"Đang bán":"Đã ẩn"}</span></td><td class="table-actions"><a class="text-button" href="quan-ly-san-pham.html?id=${Number(item.id)}">Sửa thông tin</a>
      ${Number(item.active)?`<button class="text-button" type="button" data-archive="${Number(item.id)}">Ẩn</button>`:""}
      <button class="text-button danger" type="button" data-delete="${Number(item.id)}">Xóa</button></td></tr>`).join("")||'<tr><td colspan="6"><p class="empty">Không tìm thấy sản phẩm.</p></td></tr>';
    detail.querySelectorAll(".admin-product-cell img").forEach(img=>img.onerror=()=>img.replaceWith(Object.assign(document.createElement("span"),{className:"admin-product-placeholder"})));
    mountPager(detail.querySelector("#admin-product-pager"),paging,n=>{saved.page=n;draw();detail.querySelector(".panel-heading").scrollIntoView({block:"start"});detail.querySelector('[aria-current="page"]')?.focus({preventScroll:true});});
  }
  const filter=()=>{saved.search=search.value;saved.category=category.value;saved.status=status.value;saved.page=1;draw();};
  search.oninput=category.onchange=status.onchange=filter;draw();
  detail.addEventListener("click",event=>{
    const button=event.target.closest("[data-archive],[data-delete]");
    if(!button)return;
    const archive=Boolean(button.dataset.archive),item=data.products.find(p=>+p.id===+(button.dataset.archive||button.dataset.delete));
    if(!item)return;
    const content=archive?`<p>${e(item.name)} sẽ được ẩn khỏi cửa hàng. Có thể mở bán lại khi sửa sản phẩm.</p>`:`<p>Xóa vĩnh viễn <strong>${e(item.name)}</strong>. Nếu đã có đơn hàng, chỉ có thể ẩn sản phẩm.</p>`;
    const body=openDialog(dialog,archive?"Ẩn sản phẩm":"Xóa sản phẩm",content+`<form class="shop-form"><p class="form-message" role="alert"></p><button type="submit" class="button ${archive?"button-purple":"button-danger"}">${archive?"Xác nhận ẩn":"Xác nhận xóa vĩnh viễn"}</button></form>`);
    connectForm(body.querySelector("form"),()=>api(archive?"archive-product":"delete-product",{id:Number(item.id)}),async()=>{await refresh();dialog.close();},archive?'Ẩn sản phẩm "'+item.name+'"?':'Xóa vĩnh viễn sản phẩm "'+item.name+'"?');
  },{signal});
}
