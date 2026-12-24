import { paginate,mountPager } from "../../../dung-chung/js/phan-trang.js?v=29";
import { api,e,checked,formatMoney,submit } from "../marketing.js?v=29";
const dateInput=value=>String(value).replace(" ","T").slice(0,16);
export default async function showFlash({detail,data,signal}){
  let {flash}=await api("admin-flash-sale");
  if(signal.aborted)return;
  const products=data.products;
  const existingIds=new Set(products.map(p=>Number(p.id)));
  let ids=new Set(),pickerPage=1,prices={};
  function render(){
    prices={...(flash.prices||{})};
    ids=new Set(flash.ids.map(Number).filter(id=>existingIds.has(id)));
    const now=Date.now()/1000;
    const status=!flash.enabled?"Đang tắt":now<flash.start_at?"Sắp bắt đầu":now>=flash.end_at?"Đã kết thúc":"Đang diễn ra";
    detail.innerHTML=`<div class="marketing"><form id="flash-editor">
      <section class="panel marketing-panel">
        <div class="marketing-heading"><h2>Lịch Flash Sale <span class="market-count">${status}</span></h2><p>Giờ Việt Nam (UTC+7). Hết giờ, chương trình tự ẩn khỏi trang chủ.</p></div>
        ${flash.automatic?'<p class="market-note">Đang dùng lịch mặc định hằng ngày. Lưu bên dưới để chuyển sang lịch do Admin chỉ định.</p>':""}
        <div class="market-form market-form-grid">
          <label>Tên chương trình<input name="title" maxlength="80" required value="${e(flash.title)}"></label>
          <label class="market-check"><input name="enabled" type="checkbox" ${checked(flash.enabled)}> Bật chương trình</label>
          <label>Bắt đầu<input name="start" type="datetime-local" required value="${e(dateInput(flash.start))}"></label>
          <label>Kết thúc<input name="end" type="datetime-local" required value="${e(dateInput(flash.end))}"></label>
        </div>
      </section>
      <section class="panel marketing-panel">
        <div class="marketing-heading"><h2>Sản phẩm tham gia <span data-selection class="market-count"></span></h2><p>Chọn / bỏ chọn sản phẩm. Nhập giá Flash Sale thấp hơn giá gốc. Hết giờ tự trở về giá thường.</p></div>
        <div class="market-inline"><label class="market-grow">Tìm sản phẩm<input type="search" data-search placeholder="Tên, SKU, thương hiệu"></label><label class="market-check"><input type="checkbox" data-only> Chỉ hiện đã chọn</label></div>
        <div class="flash-admin-list" data-products></div><nav class="pagination-bar" data-picker-pager aria-label="Phân trang lựa chọn sản phẩm"></nav>
      </section>
      <section class="panel marketing-panel market-actions"><button class="button button-purple">Lưu Flash Sale</button><p data-feedback role="status" class="market-feedback"></p></section>
      </form></div>`;
    const form=detail.querySelector("form");
    const filter=()=>{
      const q=form.querySelector("[data-search]").value.toLocaleLowerCase("vi").trim();
      const only=form.querySelector("[data-only]").checked;
      form.querySelector("[data-selection]").textContent=ids.size+" đã chọn";
      const filtered=products.filter(p=>(!only||ids.has(+p.id))&&[p.name,p.sku,p.brand].join(" ").toLocaleLowerCase("vi") .includes(q));
      const paging=paginate(filtered,pickerPage);pickerPage=paging.page;
      form.querySelector("[data-products]").innerHTML=paging.items.map(p=>`<label class="flash-pick"><input type="checkbox" data-product="${+p.id}" ${checked(ids.has(+p.id))}><img src="${e(p.image)}" alt=""><span><strong>${e(p.name)}</strong><small>${e(p.sku)} · ${!+p.active?"Ngừng bán":+p.stock?"Còn "+p.stock:"Hết hàng"}</small></span><span class="flash-pick-price"><strong>${formatMoney(p.price)}</strong>${+p.old_price>+p.price?`<del>${formatMoney(p.old_price)}</del>`:""}<input type="number" data-price="${+p.id}" min="1" max="${+p.price-1}" placeholder="Giá sale" value="${e(prices[p.id]??"")}" aria-label="Giá Flash Sale"></span></label>`).join("")||'<p class="market-note">Không tìm thấy sản phẩm.</p>';
      mountPager(form.querySelector("[data-picker-pager]"),paging,n=>{pickerPage=n;filter();});
    };
    form.querySelector("[data-search]").oninput=form.querySelector("[data-only]").onchange=()=>{pickerPage=1;filter();};
    form.querySelector("[data-products]").onchange=event=>{
      if(event.target.matches("[data-price]")){prices[event.target.dataset.price]=event.target.value;return;}
      const item=event.target.closest("[data-product]");if(!item)return;
      if(item.checked)ids.add(+item.dataset.product);else ids.delete(+item.dataset.product);
      filter();
    };filter();
    form.onsubmit=event=>{
      event.preventDefault();
      const payload={title:form.elements.title.value,enabled:form.elements.enabled.checked,start:form.elements.start.value,end:form.elements.end.value,ids:[...ids],prices};
      submit(detail,signal,()=>api("admin-flash-sale",payload),result=>{flash=result.flash;render();});
    };
  }
  render();
}
