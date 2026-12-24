import {api,e,submit} from "../marketing.js?v=29";

const modes={enforce:"Đang chặn vượt ngưỡng",monitor:"Chỉ theo dõi",off:"Đã tắt",unavailable:"Kho bảo vệ không khả dụng"};
const fmt=n=>Number(n||0).toLocaleString("vi-VN");
const fields=[
  ["per_ip","Tổng API mỗi IP",60,10000,"Bao gồm đọc dữ liệu, ghi, đăng nhập và các phần tải video."],
  ["auth","Đăng nhập / đăng ký mỗi IP",3,120,"Giảm thử mật khẩu liên tục và đăng ký quá nhanh."],
  ["write","Thao tác ghi mỗi IP",15,5000,"POST thông thường, không tính đăng nhập và từng phần video đổi trả."],
  ["global","Trần toàn máy chủ",0,100000,"0 = không đặt trần tổng. Chỉ bật khi đã đo lưu lượng; tối thiểu 120 nếu bật."]
];

export default async function showGuard({detail,signal}) {
  let status=await api("admin-guard");
  if(signal.aborted)return;
  function render(){
    const {settings,defaults,stats,effective_mode,forced_off,storage_ok,counter_warning}=status;
    const enabled=settings.mode!=="off";
    const currentTime=new Date(stats.minute*60000).toLocaleTimeString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit"});
    const metric=(label,value,hint)=>`<article class="guard-metric panel"><small>${label}</small><strong>${fmt(value)}</strong><span>${hint}</span></article>`;
    detail.innerHTML=`<div class="guard-manager">
      <div class="guard-hero panel">
        <div class="guard-hero-copy"><span class="guard-state" data-mode="${e(effective_mode)}"><span></span>${e(modes[effective_mode]||"Không xác định")}</span>
          <h2>Bảo vệ lưu lượng API</h2><p>Giới hạn truy cập trước khi mở phiên đăng nhập và truy vấn MySQL. Áp dụng cho API của toàn bộ trang web.</p></div>
        <button class="button guard-refresh" type="button" data-refresh>Làm mới thống kê</button>
      </div>
      ${forced_off?'<p class="guard-warning" role="alert">Chế độ cứu hộ trong config/bao-ve.php đang tắt bảo vệ thực tế. Có thể lưu cấu hình mới, sau đó bỏ force_off tại máy chủ.</p>':""}
      ${!storage_ok?'<p class="guard-warning" role="alert">Không đọc được cấu hình/kho lưu trữ. Bảo vệ có thể đang bỏ qua yêu cầu để tránh làm sập web. Kiểm tra quyền ghi ngoài thư mục htdocs và thử lưu lại.</p>':""}
      <div class="guard-stats-head"><h3>Lưu lượng trong phút ${e(currentTime)}</h3><small>${counter_warning?"Số liệu có thể chưa đầy đủ.":"Tự reset theo từng phút."}${effective_mode==="off"?" Không ghi thêm khi tắt.":""}</small></div>
      <div class="guard-metrics">
        ${metric("API ghi nhận",stats.requests,"Tổng yêu cầu qua bộ đếm")}
        ${metric("Đã chặn",stats.blocked,"Vượt ngưỡng trong chế độ chặn")}
        ${metric("Vượt ngưỡng theo dõi",stats.observed,"Ghi nhận nhưng không từ chối")}
        ${metric("Nhóm địa chỉ",stats.clients,"Địa chỉ IPv4 / nhóm IPv6")}
      </div>
      ${stats.capacity?'<p class="guard-warning">Kho đếm đã gặp giới hạn số địa chỉ trong phút này; số liệu không phản ánh toàn bộ lưu lượng.</p>':""}
      <section class="panel guard-settings">
        <h3>Cài đặt</h3>
        <form id="guard-form">
          <label class="guard-enable"><span><strong>Bật chống DDoS (lớp API)</strong><small>Khi tắt, chỉ ngừng bộ đếm DDoS API. Bảo vệ xác thực V17 vẫn hoạt động.</small></span><input type="checkbox" name="enabled" ${enabled?"checked":""}></label>
          <div class="guard-field"><label for="guard-mode">Chế độ xử lý</label><select id="guard-mode" name="mode"><option value="enforce" ${settings.mode!=="monitor"?"selected":""}>Chặn yêu cầu vượt ngưỡng</option><option value="monitor" ${settings.mode==="monitor"?"selected":""}>Chỉ theo dõi (không chặn)</option></select></div>
          <div class="guard-field-grid">${fields.map(([id,label,min,max,hint])=>`<label class="guard-field">${label}<span class="guard-number"><input name="${id}" type="number" required min="${min}" max="${max}" value="${Number(settings[id])}"><span>/ phút</span></span><small>${hint}</small></label>`).join("")}</div>
          <div class="guard-actions"><button type="submit" class="button button-purple">Lưu cài đặt bảo vệ</button><button type="button" class="button guard-outline" data-default>Khôi phục mặc định</button></div>
          <p data-feedback role="status" class="market-feedback"></p>
        </form>
      </section>
      <aside class="panel guard-note"><h3>Bảo mật tài khoản V17</h3><p>Giới hạn đăng nhập 6 lần thử mỗi email và 40 lần mỗi IP trong 10 phút. OTP và đổi mật khẩu có giới hạn riêng. Phiên quản trị hết hạn khi không hoạt động 30 phút; các lớp này không thể tắt bằng công tắc DDoS.</p><h3>Chống DDoS tầng mạng</h3><p>Chưa xác minh / chưa kết nối nhà cung cấp. Nút bật tắt ở trên chỉ điều khiển API; cấu hình CDN/WAF và giới hạn truy cập máy chủ gốc theo docs/V17-BAO-MAT.md.</p><h3>Lưu ý triển khai</h3><ul><li>Giới hạn theo địa chỉ thật mà Apache cung cấp; các khách chung IP sẽ dùng chung hạn mức.</li><li>API vượt giới hạn nhận phản hồi 429 và thời gian thử lại. Hạn mức reset đầu phút. Nếu Admin cũng bị giới hạn, đợi hết phút hoặc dùng <code>force_off</code> trong file cấu hình để cứu hộ.</li><li>Ảnh và HTML tĩnh không đi qua bộ đếm. Để bảo vệ đường truyền công khai, cần thêm CDN/WAF hoặc tường lửa tại máy chủ.</li></ul></aside>
    </div>`;
    const form=detail.querySelector("#guard-form");
    const sync=()=>{
      const on=form.elements.enabled.checked;
      form.elements.mode.disabled=!on;
      // Giữ ngưỡng có thể chỉnh ngay cả khi tắt, để lần bật sau đã sẵn sàng.
      form.elements.global.setCustomValidity(+form.elements.global.value>0&&+form.elements.global.value<120?"Nhập 0 hoặc ít nhất 120.":"");
    };
    form.elements.enabled.onchange=sync;
    form.elements.global.oninput=sync;
    sync();
    detail.querySelector("[data-default]").onclick=()=>{
      form.elements.enabled.checked=defaults.mode!=="off";form.elements.mode.value=defaults.mode==="monitor"?"monitor":"enforce";
      for(const [id] of fields)form.elements[id].value=defaults[id];
      sync();
      const feedback=detail.querySelector("[data-feedback]");feedback.textContent="Đã nạp giá trị mặc định. Bấm Lưu để áp dụng.";feedback.classList.remove("is-error");
    };
    form.onsubmit=event=>{
      event.preventDefault();sync();if(!form.reportValidity())return;
      const payload={mode:form.elements.enabled.checked?form.elements.mode.value:"off"};
      for(const [id] of fields)payload[id]=Number(form.elements[id].value);
      submit(detail,signal,()=>api("admin-guard",payload),result=>{status=result;render();});
    };
    detail.querySelector("[data-refresh]").onclick=async()=>{
      // Làm mới số liệu không tự lưu bản nháp.
      let refreshed=false;
      await submit(detail,signal,()=>api("admin-guard"),result=>{
        refreshed=true;
        const draft={enabled:form.elements.enabled.checked,mode:form.elements.mode.value};
        for(const [id] of fields)draft[id]=form.elements[id].value;
        status=result;render();
        const next=detail.querySelector("#guard-form");
        next.elements.enabled.checked=draft.enabled;next.elements.mode.value=draft.mode;
        for(const [id] of fields)next.elements[id].value=draft[id];
        next.elements.enabled.onchange();
      });
      if(refreshed&&!signal.aborted)detail.querySelector("[data-feedback]").textContent="Đã cập nhật thống kê.";
    };
  }
  render();
}
