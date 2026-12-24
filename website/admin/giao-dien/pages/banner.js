import { api,e,checked,productOptions,submit } from "../marketing.js?v=29";

export default async function showBanner({detail,data,signal}) {
  const {banner,side_banners}=await api("admin-banner");
  const configurations={main:banner,...side_banners};
  const slots=[
    ["main","Banner chính","Khung lớn bên trái"],
    ["top","Banner phụ trên","Ô nhỏ phía trên"],
    ["bottom","Banner phụ dưới","Ô nhỏ phía dưới"]
  ];
  if(signal.aborted)return;
  const products=data.products;
  let editing=null,slot="main";
  function update(result,reset=false) {
    configurations[slot]=result.banner;
    if(reset)editing=null;
    render();
  }
  function render(){
    const banner=configurations[slot];
    const slotName=slots.find(([id])=>id===slot)[1];
    const selected=banner.items.find(b=>b.id===editing);
    detail.innerHTML=`<div class="marketing">
      <nav class="banner-slot-switch" aria-label="Vị trí banner">${slots.map(([id,label,description])=>{
        const config=configurations[id];
        const count=config.items.filter(item=>item.enabled).length;
        return `<button type="button" data-banner-slot="${id}" aria-pressed="${id===slot}">
          <span class="banner-slot-map" data-position="${id}" aria-hidden="true"><span></span><span></span><span></span></span>
          <span class="banner-slot-info"><strong>${label}</strong><small>${description}</small><small class="banner-slot-state">${config.enabled?count+" banner hoạt động":"Đang ẩn"}</small></span>
        </button>`;
      }).join("")}</nav>
      <section class="panel marketing-panel">
        <div class="marketing-heading"><h2>${slotName}</h2><p>Cài đặt riêng cho vị trí này. Tối đa 20 nội dung trình chiếu.</p></div>
        <form id="banner-settings" class="marketing-inline">
          <label class="market-check"><input type="checkbox" name="enabled" ${checked(banner.enabled)}> Hiển thị vị trí này</label>
          <label>Thời gian chuyển (giây)<input type="number" min="2" max="120" required name="interval" value="${banner.interval}"></label>
          <button class="button button-purple">Lưu cài đặt</button>
        </form>
        <p data-feedback class="market-feedback" role="status"></p>
      </section>
      <div class="market-columns">
      <section class="panel marketing-panel">
        <div class="marketing-heading"><h2>${selected?"Chỉnh sửa banner":"Thêm banner mới"}</h2></div>
        <form id="banner-editor" class="market-form">
          <label>Tên banner<input name="title" maxlength="100" required value="${e(selected?.title||"")}"></label>
          <label>Loại nội dung<select name="kind"><option value="product" ${!selected||selected.kind==="product"?"selected":""}>Sản phẩm nổi bật</option><option value="media" ${selected&&selected.kind!=="product"?"selected":""}>Ảnh / GIF / video</option></select></label>
          <label>Sản phẩm liên kết<select name="product_id">${productOptions(products,selected?.product_id||0)}</select></label>
          <div data-upload hidden>
            <label>Chọn tệp<input type="file" name="media" accept="image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm"></label>
            <small>Ảnh tối đa 8 MB · Video tối đa 32 MB. MP4/WebM tự phát không tiếng.<br>Ảnh đề xuất: ${slot==="main"?"1600 × 630":"1000 × 400"} px.</small>
            ${selected?.media?`<p class="market-note">Đã có tệp. Không chọn tệp mới nếu muốn giữ nguyên.</p>`:""}
          </div>
          <label>Thời lượng riêng (giây)<input name="seconds" type="number" min="0" max="120" required value="${selected?.seconds||0}"><small>0 = dùng thời gian chuyển chung.</small></label>
          <label class="market-check"><input type="checkbox" name="enabled" ${checked(selected?.enabled??true)}> Cho phép hiển thị</label>
          <div class="market-actions"><button class="button button-purple">${selected?"Lưu banner":"Thêm banner"}</button>${selected?'<button type="button" class="button" data-new>Hủy sửa</button>':""}</div>
        </form>
      </section>
      <section class="panel marketing-panel">
        <div class="marketing-heading"><h2>Danh sách banner <span class="market-count">${banner.items.length}</span></h2><p>Thứ tự từ trên xuống là thứ tự trình chiếu.</p></div>
        <div class="banner-admin-list">${banner.items.map((b,i)=>{
          const p=products.find(p=>+p.id===+b.product_id);
          const media=b.kind==="video"?`<video src="${e(b.media)}" muted playsinline preload="metadata"></video>`:
            `<img src="${e(b.media||p?.image||"assets/brand/iphone-banner.webp")}" alt="">`;
          return `<article class="banner-admin-row">${media}<div><strong>${e(b.title)}</strong><small>${b.kind==="product"?"Sản phẩm":b.kind==="video"?"Video":"Ảnh / GIF"} · ${b.seconds||banner.interval}s · ${b.enabled?"Đang bật":"Đã ẩn"}</small><div class="market-actions"><button type="button" data-edit="${e(b.id)}">Sửa</button><button type="button" data-op="up" data-id="${e(b.id)}" ${i===0?"disabled":""} aria-label="Đưa ${e(b.title)} lên">↑</button><button type="button" data-op="down" data-id="${e(b.id)}" ${i===banner.items.length-1?"disabled":""} aria-label="Đưa ${e(b.title)} xuống">↓</button><button type="button" class="market-delete" data-op="delete" data-id="${e(b.id)}">Xóa</button></div></div></article>`;
        }).join("")||'<p class="market-note">Chưa có banner. Thêm nội dung để bắt đầu.</p>'}</div>
      </section></div></div>`;
    detail.querySelectorAll("[data-banner-slot]").forEach(button=>button.onclick=()=>{
      if(button.dataset.bannerSlot===slot||detail.dataset.busy==="true")return;
      slot=button.dataset.bannerSlot;editing=null;render();
    });
    const editor=detail.querySelector("#banner-editor");
    const sync=()=>{
      const media=editor.elements.kind.value==="media";
      editor.querySelector("[data-upload]").hidden=!media;
      editor.elements.media.disabled=!media;
      editor.elements.media.required=media&&!selected?.media;
      editor.elements.product_id.required=!media;
      const noProduct=editor.elements.product_id.querySelector('option[value="0"]');
      noProduct.textContent=media?"Không liên kết sản phẩm":"Chọn sản phẩm";
      editor.elements.product_id.setCustomValidity(!media&&editor.elements.product_id.value==="0"?"Vui lòng chọn sản phẩm.":"");
    };
    editor.elements.kind.onchange=sync;editor.elements.product_id.onchange=sync;sync();
    detail.querySelector("#banner-settings").onsubmit=event=>{
      event.preventDefault();const f=event.target;
      submit(detail,signal,()=>api("admin-banner",{slot,op:"settings",enabled:f.elements.enabled.checked,interval:f.elements.interval.value}),result=>update(result));
    };
    editor.onsubmit=event=>{
      event.preventDefault();
      const form=new FormData(editor);
      form.set("slot",slot);form.set("op","save");form.set("id",editing||"");form.set("enabled",editor.elements.enabled.checked?"1":"0");
      submit(detail,signal,()=>api("admin-banner",form),result=>update(result,true));
    };
    detail.querySelectorAll("[data-edit]").forEach(button=>button.onclick=()=>{editing=button.dataset.edit;render();});
    detail.querySelector("[data-new]")?.addEventListener("click",()=>{editing=null;render();});
    detail.querySelectorAll("[data-op]").forEach(button=>button.onclick=()=>{
      if(button.dataset.op==="delete"&&!confirm("Xóa banner này khỏi trang chủ?"))return;
      submit(detail,signal,()=>api("admin-banner",{slot,op:button.dataset.op,id:button.dataset.id}),result=>update(result,editing===button.dataset.id&&button.dataset.op==="delete"));
    });
  }
  render();
}
