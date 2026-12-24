import {api, escapeText as e} from "../../../dung-chung/js/core.js?v=29";

const FLAG="assets/brand/co-viet-nam.png";
const flagHtml='<img class="season-flag-icon" src="'+FLAG+'" alt="Cờ Việt Nam">';
const iconMarkup=p=>p?.icon===FLAG||p?.emoji==="🇻🇳"?flagHtml:e(p?.emoji||"");
const particleMarkup=s=>s==="🇻🇳"?flagHtml:e(s);

export default async function render({detail,signal}) {
  let [{settings,presets,season,calendar},baseTheme]=await Promise.all([api("admin-season"),api("theme").catch(()=>null)]);
  const base=baseTheme?.theme?.shop||{accent:"#6836ed",background:"#f6f7fb"};
  if(signal.aborted)return;
  const byId=new Map(presets.map(p=>[p.id,p]));
  const dateField=(name,label)=>`<label>${label}<input type="datetime-local" name="${name}" value="${e(settings[name])}" min="2020-01-01T00:00" max="2099-12-31T23:59"></label>`;
  detail.innerHTML=`
    <section class="panel module-panel"><header class="module-head"><h2>Trạng thái sự kiện</h2><p>Áp dụng cho toàn bộ trang khách hàng. Admin và nhân viên có quyền điều khiển.</p></header>
    <div class="module-body season-current"><span class="module-tag" data-season-state></span><strong data-season-label></strong><span class="module-hint" data-season-period></span></div></section>
    <form class="season-manager" id="season-form" method="post">
      <section class="panel module-panel"><header class="module-head"><h2>Lịch sự kiện hằng năm</h2><p>18 ngày lễ · Lịch âm Việt Nam và lịch dương · Giờ UTC+7. Mỗi sự kiện chạy từ 00:00 đến 00:00 hôm sau; tháng âm nhuận không lặp lễ.</p></header>
        <div class="module-body">
          <div class="season-calendar-summary"><div><strong data-annual-summary></strong><p class="module-hint">Chọn chế độ Tự động hằng năm để áp dụng danh sách này. Bật thủ công có thể ghi đè lịch cho đến khi chuyển lại tự động.</p></div><button class="button button-outline" type="button" data-auto>Chạy tự động hằng năm</button></div>
          <div class="season-calendar" data-calendar></div>
        </div>
      </section>
      <section class="panel module-panel" data-theme-picker>
        <header class="module-head"><h2>Chọn giao diện thủ công</h2><p>24 chủ đề. Mặc định dùng lại bảng màu cửa hàng đã lưu.</p></header>
        <div class="module-body">
          <div class="season-grid" role="group" aria-label="Chủ đề">
            ${presets.map(p=>`<button class="season-tile" type="button" data-theme-id="${e(p.id)}" aria-pressed="false" style="--tile-accent:${e(p.colors.accent)};--tile-bg:${e(p.colors.background)}"><span class="season-tile-art"><span>${iconMarkup(p)}</span><i></i><i></i></span><strong>${e(p.label)}</strong></button>`).join("")}
          </div>
          <input name="theme" type="hidden" value="${e(settings.theme)}">
        </div>
      </section>
      <div class="season-columns">
        <section class="panel module-panel"><header class="module-head"><h2>Cài đặt sự kiện</h2><p>Giờ Việt Nam (UTC+7). Tắt sự kiện để trở lại màu cửa hàng.</p></header>
          <div class="module-body module-form">
            <label class="season-check"><input type="checkbox" name="enabled"> Bật sự kiện trên cửa hàng</label>
            <label>Chế độ<select name="mode"><option value="annual">Tự động hằng năm (âm lịch / dương lịch)</option><option value="manual">Bật/tắt thủ công</option><option value="scheduled">Theo ngày giờ đã đặt</option></select></label>
            <div data-schedule class="module-grid">${dateField("start","Bắt đầu")}${dateField("end","Kết thúc")}</div>
            <label data-custom-message>Dòng thông báo (không bắt buộc)<textarea name="message" maxlength="180" rows="2" placeholder="Ví dụ: Chúc quý khách Giáng Sinh an lành"></textarea></label>
            <label class="season-check"><input type="checkbox" name="particles"> Cho phép hiệu ứng rơi</label>
            <div class="module-grid">
              <label>Mật độ <output data-density></output><input type="range" name="density" min="8" max="40" step="1"></label>
              <label>Tốc độ <output data-speed></output><input type="range" name="speed" min="0.5" max="2" step="0.1"></label>
            </div>
            <p class="module-hint">Khách chỉ được tắt/bật hiệu ứng trên trình duyệt của họ. Họ không thể đổi chủ đề hoặc thời gian.</p>
          </div>
        </section>
        <section class="panel module-panel"><header class="module-head"><h2>Xem trước</h2><p>Màu, thông báo và biểu tượng. Không thay banner, giá hay logo đã thiết lập.</p></header>
          <div class="module-body">
            <div class="season-preview" data-preview>
              <div class="season-preview-bar"><strong data-shop-name>code lỏ store</strong><span>● ● ●</span></div>
              <div class="season-preview-ribbon" data-preview-message></div>
              <div class="season-preview-content"><h3>Sản phẩm nổi bật</h3><div class="season-preview-products"><article><span></span><strong>Sản phẩm</strong><small>Thông tin chi tiết</small></article><article><span></span><strong>Khuyến mãi</strong><small>Thông tin chi tiết</small></article></div><span class="season-preview-button">Mua ngay</span></div>
              <div class="season-preview-particles" data-preview-particles aria-hidden="true"></div>
            </div>
            <p class="module-hint">Hiệu ứng tự tạm dừng khi chuyển tab, giảm số lượng trên điện thoại. Chủ đề Black Friday dùng nền sáng để tránh lỗi chữ.</p>
          </div>
        </section>
      </div>
      <section class="panel module-panel"><div class="module-body season-save"><p role="status" data-status></p><button class="button button-outline" type="button" data-off>Tắt sự kiện ngay</button><button class="button button-purple" type="submit">Lưu cài đặt</button></div></section>
    </form>`;
  const form=detail.querySelector("form"),f=form.elements,status=detail.querySelector("[data-status]");
  const formatDate=value=>value?value.split("-").reverse().join("/"):"Chưa xác định";
  let disabled=new Set(settings.annual_disabled||[]);
  function drawCalendar(){
    detail.querySelector("[data-calendar]").innerHTML=calendar.map(item=>`<div class="season-calendar-row">
      <span class="season-calendar-emoji">${iconMarkup(item)}</span>
      <span class="season-calendar-name"><strong>${e(item.label)}</strong><small>${item.day}/${item.month} ${item.calendar==="lunar"?"âm lịch":"dương lịch"}</small></span>
      <span class="season-calendar-date"><small>Lần tới</small><strong>${e(formatDate(item.next_date))}</strong></span>
      <label class="season-calendar-check"><input type="checkbox" data-annual-id="${e(item.id)}" ${disabled.has(item.id)?"":"checked"} aria-label="Tự động: ${e(item.label)}"><span>Bật tự động</span></label>
      <button class="button button-outline" type="button" data-manual-id="${e(item.id)}">Chọn thủ công</button>
    </div>`).join("");
    detail.querySelectorAll("[data-annual-id]").forEach(b=>b.addEventListener("change",()=>{if(b.checked)disabled.delete(b.dataset.annualId);else disabled.add(b.dataset.annualId);dirty();}));
    detail.querySelectorAll("[data-manual-id]").forEach(b=>b.onclick=()=>{f.theme.value=b.dataset.manualId;f.mode.value="manual";f.enabled.checked=true;dirty();detail.querySelector("[data-theme-picker]").scrollIntoView({block:"start",behavior:"smooth"});});
  }
  const get=()=>({annual_disabled:[...disabled],theme:f.theme.value, enabled:f.enabled.checked, mode:f.mode.value,start:f.start.value,end:f.end.value,particles:f.particles.checked,density:Number(f.density.value),speed:Number(f.speed.value),message:f.message.value});
  function setForm(s){
    for(const k of ["theme","mode","start","end","density","speed","message"])f[k].value=s[k];
    f.enabled.checked=s.enabled;f.particles.checked=s.particles;disabled=new Set(s.annual_disabled||[]);drawCalendar();
    paint();
  }
  function paint(){
    const s=get();
    const automatic=s.mode==="annual";
    const candidate=calendar.find(item=>!disabled.has(item.id)&&item.next_date);
    const previewId=automatic?(candidate?.id||"default"):s.theme;
    const p=byId.get(previewId)||presets[0];
    detail.querySelector("[data-theme-picker]").hidden=automatic;
    detail.querySelector("[data-custom-message]").hidden=automatic;
    detail.querySelector("[data-annual-summary]").textContent=(calendar.length-disabled.size)+"/"+calendar.length+" ngày lễ được bật tự động";
    detail.querySelectorAll("[data-theme-id]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.themeId===s.theme)));
    detail.querySelector("[data-schedule]").hidden=s.mode!=="scheduled";
    f.start.required=f.end.required=s.mode==="scheduled";
    detail.querySelector("[data-density]").textContent=s.density;
    detail.querySelector("[data-speed]").textContent=s.speed.toFixed(1)+"×";
    const preview=detail.querySelector("[data-preview]");
    const colors=previewId==="default"||!s.enabled?{accent:base.accent,background:base.background,soft:"#f0edfa",border:"#e6e7ef"}:p.colors;
    for(const [k,v] of Object.entries(colors))preview.style.setProperty("--preview-"+k,v);
    const banner=detail.querySelector("[data-preview-message]");
    banner.innerHTML=iconMarkup(p)+" "+e(!automatic&&s.message?s.message:p.label);
    banner.hidden=!s.enabled||previewId==="default";
    const particles=detail.querySelector("[data-preview-particles]");
    particles.innerHTML=s.enabled&&s.particles&&p.particles?p.particles.symbols.map(particleMarkup).join("    "):"";
    particles.hidden=!particles.hasChildNodes();
  }
  function current(){
    const tag=detail.querySelector("[data-season-state]");
    tag.className="module-tag "+(season.active?"ok":"warn");
    tag.textContent=season.active?"Đang hoạt động":"Không hoạt động";
    detail.querySelector("[data-season-label]").innerHTML=season.active?iconMarkup(season.theme)+" "+e(season.theme.label):"Giao diện cửa hàng mặc định";
    detail.querySelector("[data-season-period]").textContent=!settings.enabled?"Đã tắt mọi sự kiện":settings.mode==="annual"?(season.next_event?"Tự động · Sắp tới: "+season.next_event.label+" ("+formatDate(season.next_event.date)+")":"Tự động hằng năm"):settings.mode==="scheduled"?settings.start.replace("T"," ")+" → "+settings.end.replace("T"," "):"Điều khiển thủ công";
  }
  function dirty(){status.textContent="Chưa lưu thay đổi.";status.dataset.kind="";paint();}
  detail.querySelectorAll("[data-theme-id]").forEach(b=>b.onclick=()=>{f.theme.value=b.dataset.themeId;dirty();});
  form.oninput=dirty;
  async function save(value){
    const buttons=[...form.querySelectorAll("button,input,select,textarea")];
    const disabled=buttons.map(b=>b.disabled);buttons.forEach(b=>b.disabled=true);
    status.textContent="Đang lưu…";
    try{
      const result=await api("admin-season",value);
      if(signal.aborted)return;
      ({settings,season,calendar}=result);setForm(settings);current();
      status.dataset.kind="ok";status.textContent="Đã lưu. Trang khách sẽ cập nhật khi tải lại hoặc trong khoảng 1 phút.";
    }catch(err){if(!signal.aborted){status.dataset.kind="error";status.textContent=err.message;}}
    finally{buttons.forEach((b,i)=>b.disabled=disabled[i]);}
  }
  form.onsubmit=ev=>{ev.preventDefault();save(get());};
  detail.querySelector("[data-off]").onclick=()=>save({...settings,enabled:false});
  detail.querySelector("[data-auto]").onclick=()=>save({...get(),enabled:true,mode:"annual"});
  setForm(settings);current();
}
