import {api,e,submit} from "../marketing.js?v=29";
export default async function showMaintenance({detail,signal}){
  let {maintenance}=await api("admin-maintenance");
  if(signal.aborted)return;
  function render(){
    const on=maintenance.enabled;
    detail.innerHTML=`<section class="panel maintenance-admin-panel">
      <div class="maintenance-admin-head">
        <div><span class="maintenance-admin-state ${on?"is-on":""}"><i></i>${on?"Đang bảo trì":"Website đang hoạt động"}</span><h2>Chế độ bảo trì</h2><p>Chỉ Admin có thể truy cập khi chế độ này được bật.</p></div>
        <span class="maintenance-admin-icon"><i data-icon="settings"></i></span>
      </div>
      <form id="maintenance-settings" method="post">
        <label class="maintenance-admin-toggle"><span><strong>Bật bảo trì toàn website</strong><small>Chặn khách vãng lai, khách hàng và cả nhân viên quản lý.</small></span><input type="checkbox" name="enabled" ${on?"checked":""}></label>
        <div class="maintenance-admin-fields">
          <label>Tiêu đề thông báo<input required name="title" maxlength="100" value="${e(maintenance.title)}"></label>
          <label>Nội dung thông báo<textarea required name="message" maxlength="1000" rows="5">${e(maintenance.message)}</textarea></label>
        </div>
        <div class="maintenance-admin-preview"><small>Xem trước thông báo</small><h3 data-preview-title></h3><p data-preview-message></p></div>
        <div class="maintenance-admin-info"><strong>Quyền trong thời gian bảo trì</strong><p>Admin: toàn quyền · Nhân viên và khách hàng: bị khóa giao diện và API. Giao dịch thanh toán đã phát sinh vẫn có thể nhận callback xác thực.</p></div>
        <div class="maintenance-admin-actions"><button type="submit" class="button button-purple">Lưu cài đặt</button><a class="button" href="index.html" target="_blank" rel="noopener">Xem cửa hàng</a></div>
        <p data-feedback role="status" class="market-feedback"></p>
      </form>
      <p class="maintenance-admin-updated">${maintenance.updated_at?"Cập nhật: "+e(maintenance.updated_at)+" (GMT+7)":"Chưa có thay đổi."}</p>
    </section>`;
    const form=detail.querySelector("form");
    const preview=()=>{
      detail.querySelector("[data-preview-title]").textContent=form.elements.namedItem("title").value;
      detail.querySelector("[data-preview-message]").textContent=form.elements.namedItem("message").value;
    };
    form.addEventListener("input",preview); preview();
    form.addEventListener("submit",event=>{
      event.preventDefault();
      const enabled=form.elements.namedItem("enabled").checked;
      if(enabled&&!on&&!confirm("Bật bảo trì? Khách hàng và nhân viên sẽ không thể truy cập cho đến khi Admin tắt bảo trì."))return;
      submit(detail,signal,()=>api("admin-maintenance",{enabled,title:form.elements.namedItem("title").value.trim(),message:form.elements.namedItem("message").value.trim()}),result=>{maintenance=result.maintenance;render();});
    });
  }
  render();
}
