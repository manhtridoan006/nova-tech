import {api,escapeText as e} from "../../../dung-chung/js/core.js?v=29";
export default async function render({detail,signal}){
 let busy=false,setup=null,recovery=[],state;
 detail.innerHTML='<section class="panel v26-card"><h2>Bảo mật tài khoản Admin</h2><p data-status role="status"></p><div data-security></div></section>';
 const root=detail.querySelector("[data-security]"),status=detail.querySelector("[data-status]");const say=(s)=>status.textContent=s;
 const credential=(mfa=false)=>new Promise(resolve=>{
   const dialog=document.createElement("dialog");dialog.className="v26-credential";dialog.innerHTML=`<form class="v26-form"><h3>Xác nhận bảo mật</h3><label>Mật khẩu hiện tại<input type="password" name="password" autocomplete="current-password" required></label>${mfa?'<label>Mã 2FA hoặc mã khôi phục<input name="code" maxlength="32" autocomplete="one-time-code" required></label>':""}<div class="v26-head"><button type="button" class="button button-outline" data-cancel>Hủy</button><button type="submit" class="button button-purple">Xác nhận</button></div></form>`;
   document.body.append(dialog);let result=null;
   dialog.querySelector("form").onsubmit=ev=>{ev.preventDefault();result=Object.fromEntries(new FormData(ev.target));dialog.close();};
   dialog.querySelector("[data-cancel]").onclick=()=>dialog.close();
   dialog.addEventListener("close",()=>{dialog.remove();resolve(result);},{once:true});
   signal.addEventListener("abort",()=>{dialog.close();},{once:true});
   try{dialog.showModal();}catch{dialog.remove();resolve(null);}
 });
 function draw(){
  if(signal.aborted)return;
  root.innerHTML=`<div class="v26-grid"><div class="v26-surface"><h3>Xác thực hai lớp</h3><p class="v26-tag">${state.enabled?"Đã bật":"Chưa bật"}</p><p>Mã 6 số từ ứng dụng Authenticator. Mỗi mã chỉ dùng một lần. Mã khôi phục còn lại: ${state.recovery_count}.</p>
  ${!state.ready?'<p class="v26-alert">Chưa cấu hình STORE_2FA_KEY/OpenSSL. Xem docs/V26-ULTIMATE.md.</p>':""}
  <button class="button button-purple" type="button" data-mfa ${busy||(!state.ready&&!state.enabled)?"disabled":""}>${state.enabled?"Tắt 2FA":"Thiết lập 2FA"}</button>
  ${setup?`<div class="v26-setup"><p>Thêm tài khoản theo thời gian (TOTP) trong Authenticator, nhập khóa thủ công dưới đây. Chu kỳ 30 giây, 6 số, SHA-1. Khóa hết hạn thiết lập sau 5 phút.</p><code data-no-i18n>${e(setup)}</code><form data-enable class="v26-form"><label>Mật khẩu hiện tại<input name="password" type="password" autocomplete="current-password" required></label><label>Mã 6 số<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></label><button class="button button-purple" type="submit">Xác nhận bật</button></form></div>`:""}
  ${recovery.length?`<div class="v26-alert"><strong>Lưu 8 mã khôi phục ở nơi riêng tư ngay bây giờ; không thể xem lại sau khi rời trang.</strong><ul data-no-i18n>${recovery.map(c=>'<li><code>'+e(c)+'</code></li>').join("")}</ul><button class="button button-outline" data-dismiss type="button">Đã lưu mã</button></div>`:""}</div>
  <div class="v26-surface"><h3>Phiên đăng nhập Admin</h3><p>Chỉ hiển thị phiên thuộc tài khoản hiện tại, chưa hết thời hạn tuyệt đối. Phiên không hoạt động lâu vẫn có thể đã hết hạn.</p><button class="button button-outline" data-revoke-all type="button" ${busy?"disabled":""}>Đăng xuất mọi phiên khác</button><div class="v26-session-list">${state.sessions.map(s=>`<article><strong>${e(s.current?"Phiên hiện tại":"Thiết bị khác")}</strong><small data-no-i18n>${e(s.device)}</small><small>Lần gần nhất: ${e(s.seen_at)}</small>${s.current?"":`<button class="button button-outline" data-revoke="${e(s.id)}" type="button">Thu hồi</button>`}</article>`).join("")}</div></div></div>`;
 }
 async function load(){state=await api("admin-security");if(!signal.aborted)draw();}
 async function run(fn){if(busy||signal.aborted)return;busy=true;say("Đang xử lý…");try{await fn();if(!signal.aborted)say("Đã thực hiện.");}catch(err){if(!signal.aborted)say(err.message);}finally{busy=false;if(!signal.aborted&&state)draw();}}
 root.addEventListener("click",async ev=>{const b=ev.target.closest("button");if(!b||busy)return;
  if(b.hasAttribute("data-dismiss")){recovery=[];draw();return;}
  if(b.hasAttribute("data-mfa")){
   const c=await credential(state.enabled);if(!c)return;
   run(async()=>{if(state.enabled){if(!confirm("Tắt xác thực hai lớp? Các phiên khác sẽ bị thu hồi."))return;await api("admin-security",{op:"disable",...c});setup=null;await load();}else{const r=await api("admin-security",{op:"prepare",...c});setup=r.secret;}});return;
  }
  if(b.dataset.revoke||b.hasAttribute("data-revoke-all")){if(!confirm("Thu hồi phiên đã chọn? Thiết bị đó phải đăng nhập lại."))return;const c=await credential(state.enabled);if(!c)return;run(async()=>{await api("admin-security",{op:b.dataset.revoke?"revoke":"revoke-others",id:b.dataset.revoke,...c});await load();});}
 },{signal});
 root.addEventListener("submit",ev=>{if(!ev.target.matches("[data-enable]"))return;ev.preventDefault();const fields=Object.fromEntries(new FormData(ev.target));run(async()=>{const r=await api("admin-security",{op:"enable",...fields});recovery=r.recovery_codes;setup=null;await load();});},{signal});
 await load();
}
