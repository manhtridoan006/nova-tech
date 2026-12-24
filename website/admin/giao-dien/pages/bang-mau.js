import {api,escapeText as e} from "../../../dung-chung/js/core.js?v=29";
import {publishTheme} from "../../../dung-chung/js/bang-mau.js?v=29";
const presets=[
 ["Tím mặc định","#6836ed","#f6f7fb","#261745"],
 ["Ocean","#1d4ed8","#eff6ff","#162b51"],
 ["Emerald","#047857","#eff8f4","#153b33"],
 ["Ruby","#be123c","#fff1f2","#481626"],
 ["Slate","#475569","#f1f5f9","#1e293b"],
 ["Amber","#92400e","#fffbeb","#422006"]
];
export default async function editor({detail,signal,area}){
 const {theme,defaults}=await api("theme");if(signal.aborted)return;
 const admin=area==="admin";
 let saved=structuredClone(theme),draft={...saved[area]};
 const labels={accent:"Màu chủ đạo",background:"Màu nền",sidebar:"Màu thanh menu"};
 detail.innerHTML=`<div class="theme-editor"><section class="panel theme-settings"><h2>Bảng màu</h2><p>Chọn nhanh một phong cách hoặc tự chỉnh màu. Nút cần màu đậm, nền cần màu sáng để đảm bảo dễ đọc.</p><div class="theme-presets">${presets.map(([name,a,b,s],i)=>`<button type="button" data-preset="${i}"><span class="theme-swatches"><span style="background:${a}"></span><span style="background:${b}"></span><span style="background:${s}"></span></span>${name}</button>`).join("")}</div><form class="theme-form">${Object.keys(draft).map(key=>`<label>${labels[key]}<span><input type="color" data-color="${key}" value="${e(draft[key])}"><code data-value="${key}">${e(draft[key])}</code></span></label>`).join("")}<div class="theme-actions"><button class="button button-purple" type="submit">Lưu bảng màu</button><button class="button" type="button" data-reset>Về mặc định</button></div><p role="status" data-status></p></form></section><section class="panel theme-preview"><h2>Xem trước ${admin?"Admin":"cửa hàng"}</h2><div class="theme-preview-screen" data-preview><div class="mock-theme-top"><strong>${admin?"Quản trị cửa hàng":'<span data-shop-name>code lỏ store</span>'}</strong><span>● ● ●</span></div><div class="mock-theme-body">${admin?'<aside><b>Tổng quan</b><small>Đơn hàng</small><small>Sản phẩm</small></aside>':""}<div class="mock-theme-main"><h3>${admin?"Tổng quan kinh doanh":"Sản phẩm nổi bật"}</h3><div class="mock-theme-cards"><article><span></span><strong>${admin?"Doanh thu":"Sản phẩm"}</strong><p>Thông tin chi tiết</p></article><article><span></span><strong>${admin?"Đơn hàng":"Khuyến mãi"}</strong><p>Thông tin chi tiết</p></article></div><button type="button">${admin?"Quản lý":"Mua ngay"}</button></div></div></div><p>Chỉ thay đổi màu chung. Màu riêng của logo, banner, trang đăng nhập/hỗ trợ và trạng thái đơn vẫn được giữ.</p></section></div>`;
 const form=detail.querySelector("form"),status=detail.querySelector("[data-status]"),preview=detail.querySelector("[data-preview]");
 function paint(){
   for(const key of Object.keys(draft)){form.querySelector(`[data-color="${key}"]`).value=draft[key];form.querySelector(`[data-value="${key}"]`).textContent=draft[key];preview.style.setProperty("--demo-"+key,draft[key]);}
 }
 form.oninput=ev=>{if(ev.target.dataset.color){draft[ev.target.dataset.color]=ev.target.value;paint();status.textContent="Chưa lưu thay đổi.";}};
 detail.querySelectorAll("[data-preset]").forEach(btn=>btn.onclick=()=>{const [,a,b,s]=presets[+btn.dataset.preset];draft={accent:a,background:b,...(admin?{sidebar:s}:{})};paint();status.textContent="Chưa lưu thay đổi.";});
 detail.querySelector("[data-reset]").onclick=()=>{draft={...defaults[area]};paint();status.textContent="Đã chọn mặc định. Bấm Lưu để áp dụng.";};
 form.onsubmit=async ev=>{ev.preventDefault();const button=form.querySelector("[type=submit]");button.disabled=true;try{const {theme:updated}=await api("admin-theme",{area,theme:{[area]:draft}});if(signal.aborted)return;saved=updated;draft={...saved[area]};publishTheme(saved,"admin");paint();status.textContent="Đã lưu. Màu mới sẽ đồng bộ khi trang khác làm mới hoặc mở lại.";status.dataset.kind="ok";}catch(err){if(!signal.aborted){status.textContent=err.message;status.dataset.kind="error";}}finally{button.disabled=false;}};
 paint();
}
