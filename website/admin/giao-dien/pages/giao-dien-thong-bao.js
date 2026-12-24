import {api,escapeText as e} from "../../../dung-chung/js/core.js?v=29";
import {noticeBody} from "../../../dung-chung/js/noi-dung-thong-bao.js?v=29";
import {applyNoticeAppearance,noticeIconLabels,noticeIcons} from "../../../dung-chung/js/giao-dien-thong-bao.js?v=29";

const presets=[
 ["Tím mặc định", "#482478","#7253a3","#6136a0","#f7f5fb","#ffffff"],
 ["Ocean", "#12365a","#1d4ed8","#1d4ed8","#eff6ff","#ffffff"],
 ["Emerald", "#114d3d","#047857","#047857","#ecfdf5","#ffffff"],
 ["Ruby", "#881337","#be123c","#be123c","#fff1f2","#ffffff"],
 ["Slate", "#18263b","#334155","#334155","#f1f5f9","#ffffff"],
 ["Amber", "#713f12","#92400e","#92400e","#fffbeb","#ffffff"],
];
const colorFields={head_start:"Tiêu đề – màu trái",head_end:"Tiêu đề – màu phải",accent:"Nút tạm ẩn & tiêu đề thẻ",background:"Nền nội dung",card:"Nền thẻ thông tin"};
const ranges={width:["Chiều rộng (px)",480,1100,20],radius:["Bo góc (px)",0,32,1],dim:["Độ tối nền (%)",30,85,1],blur:["Làm mờ nền (px)",0,8,1]};
export default async function render({detail,signal}){
  const [{appearance,defaults},{notice}]=await Promise.all([api("admin-notice-appearance"),api("admin-notice")]);
  if(signal.aborted)return;
  let saved=appearance;
  const sample=notice.message||notice.cards.length?notice:{...notice,title:notice.title||"Thông báo cửa hàng",message:"Chào mừng bạn đến với cửa hàng!",cards:[{title:"Thông tin cửa hàng",text:"Nội dung thông báo của bạn sẽ hiện ở đây."},{title:"Hỗ trợ khách hàng",text:"Liên hệ cửa hàng để được hỗ trợ."},{title:"Cập nhật mới",text:"Thông tin mới nhất từ quản trị viên."}]};
  detail.innerHTML=`<div class="notice-style-layout">
   <section class="panel module-panel"><header class="module-head"><h2>Thiết kế thông báo</h2><p>Thay đổi giao diện popup mà không chỉnh sửa nội dung đã lưu.</p><a class="text-button" href="#thong-bao-trang-chu">← Quản lý nội dung thông báo</a></header>
    <div class="module-body"><form class="module-form" id="notice-style-form">
    <fieldset><legend>Chọn bảng màu</legend><div class="notice-preset-grid">${presets.map(([n,a,b,c],i)=>`<button type="button" class="notice-preset" data-preset="${i}"><span class="notice-preset-swatch" style="background:linear-gradient(125deg,${a},${b})"></span>${e(n)}</button>`).join("")}</div>
    <div class="notice-colors">${Object.entries(colorFields).map(([key,label])=>`<label>${e(label)}<span><input type="color" name="${key}"><code data-color="${key}"></code></span></label>`).join("")}</div></fieldset>
    <fieldset><legend>Bố cục cửa sổ</legend><label>Số cột thẻ trên desktop<select name="columns"><option value="1">1 cột</option><option value="2">2 cột</option><option value="3">3 cột</option></select></label>
    <label>Biểu tượng đầu thông báo<select name="icon">${Object.entries(noticeIconLabels).map(([id,label])=>`<option value="${id}">${noticeIcons[id]} ${e(label)}</option>`).join("")}</select></label>
    ${Object.entries(ranges).map(([key,[label,min,max,step]])=>`<label><span class="notice-range-label">${e(label)}<output data-range="${key}"></output></span><input type="range" name="${key}" min="${min}" max="${max}" step="${step}"></label>`).join("")}
    <p class="module-hint">Màn hình nhỏ tự thu gọn bố cục. Nút và màu nền cần đảm bảo độ tương phản.</p></fieldset>
    <div class="module-actions"><button class="button button-outline" type="button" data-reset>Về mặc định</button><button type="submit" class="button button-purple">Lưu giao diện</button></div>
    <p role="status" data-feedback class="market-feedback"></p>
    </form></div>
   </section>
   <section class="panel module-panel notice-style-right"><header class="module-head"><h2>Xem trước thông báo</h2><p>${notice.enabled?"Nội dung đang bật":"Thông báo hiện đang tắt"} · Dữ liệu minh họa nếu chưa có nội dung.</p><div class="notice-size-group"><button type="button" data-size="desktop" aria-pressed="true">Máy tính</button><button type="button" data-size="mobile" aria-pressed="false">Điện thoại</button></div></header>
    <div class="module-body"><div class="notice-design-stage" data-stage>
      <div class="notice-design-backdrop"></div>
      <div class="home-notice-shell notice-design-preview" data-preview>
        <header class="home-notice-head"><span class="home-notice-symbol" aria-hidden="true">✦</span><div><h2>${e(sample.title)}</h2><small>Thông báo từ cửa hàng</small></div><button type="button" tabindex="-1" aria-label="Minh họa nút đóng">×</button></header>
        <div class="home-notice-content">${noticeBody(sample)}</div>
        <footer class="home-notice-actions"><button type="button" tabindex="-1">Đóng</button><button type="button" data-snooze tabindex="-1">Tạm ẩn ${e(sample.snooze)} phút</button></footer>
      </div>
    </div><p class="module-hint">Xem trước thay đổi ngay khi chỉnh màu và kích thước. Không thay đổi nội dung, trạng thái bật/tắt hoặc thời gian tạm ẩn.</p></div>
   </section>
  </div>`;
  const form=detail.querySelector("form"),stage=detail.querySelector("[data-stage]"),feedback=detail.querySelector("[data-feedback]");
  const values=()=>Object.fromEntries([...Object.entries(colorFields).map(([k])=>[k,form.elements[k].value]),...Object.keys(ranges).map(k=>[k,+form.elements[k].value]),["columns",+form.elements.columns.value],["icon",form.elements.icon.value]]);
  function paint(){
    const draft=values();
    for(const k of Object.keys(colorFields))detail.querySelector(`[data-color="${k}"]`).textContent=draft[k];
    for(const k of Object.keys(ranges))detail.querySelector(`[data-range="${k}"]`).textContent=draft[k];
    applyNoticeAppearance(stage,draft);
  }
  function setForm(value){for(const [k,v] of Object.entries(value))if(form.elements[k])form.elements[k].value=v;paint();}
  function dirty(){feedback.classList.remove("is-error");feedback.textContent="Chưa lưu thay đổi.";paint();}
  form.oninput=dirty;
  detail.querySelectorAll("[data-preset]").forEach(button=>button.onclick=()=>{const [,head_start,head_end,accent,background,card]=presets[+button.dataset.preset];setForm({...values(),head_start,head_end,accent,background,card});dirty();});
  detail.querySelector("[data-reset]").onclick=()=>{setForm(defaults);dirty();};
  detail.querySelectorAll("[data-size]").forEach(b=>b.onclick=()=>{stage.dataset.size=b.dataset.size;detail.querySelectorAll("[data-size]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));});
  form.onsubmit=async ev=>{
    ev.preventDefault();const buttons=[...form.querySelectorAll("button,input,select")],d=buttons.map(x=>x.disabled);const draft=values();
    buttons.forEach(x=>x.disabled=true);feedback.textContent="Đang lưu…";
    try{const r=await api("admin-notice-appearance",{appearance:draft});if(signal.aborted)return;saved=r.appearance;setForm(saved);feedback.classList.remove("is-error");feedback.textContent="Đã lưu. Trang chủ sẽ sử dụng giao diện mới.";}
    catch(error){if(!signal.aborted){feedback.classList.add("is-error");feedback.textContent=error.message;}}
    finally{buttons.forEach((b,i)=>b.disabled=d[i]);}
  };
  setForm(saved);
}
