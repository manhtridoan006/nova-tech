import { limitPasswords,passwordLengthOk } from "../../dung-chung/js/mat-khau.js?v=29";
import { profileTabs } from "../../config/giao-dien.js?v=29";
import { api, byId, user, openDialog, connectForm, showIcons } from "../../dung-chung/js/core.js?v=29";
import { readCart, updateCartBadge } from "../chuc-nang/luu-gio-hang.js?v=29";

export async function setupAuthPage(register) {
  const form = byId("auth-form");
  if(register)limitPasswords(form);
  const dialog = byId("store-dialog");
  const returnToCart = new URLSearchParams(location.search).get("tiep-tuc") === "gio-hang";
  const returnToSupport = new URLSearchParams(location.search).get("tiep-tuc") === "ho-tro";
  const returnToOrders = new URLSearchParams(location.search).get("tiep-tuc") === "don-hang";
  const params = new URLSearchParams(location.search);
  const personal = params.get("tiep-tuc") === "ca-nhan";
  const section = Object.prototype.hasOwnProperty.call(profileTabs, params.get("muc")) && profileTabs[params.get("muc")].enabled !== false ? params.get("muc") : "ho-so";
  if (personal) byId("auth-switch").href += "?tiep-tuc=ca-nhan&muc=" + section;
  const productId = params.get("id") || "";
  const returnToProduct = params.get("tiep-tuc")==="san-pham" && /^[1-9]\d{0,9}$/.test(productId) && Number(productId)<=2147483647;
  if(returnToProduct)byId("auth-switch").href += "?tiep-tuc=san-pham&id="+encodeURIComponent(productId);
  const destination = returnToProduct ? "san-pham.html?id="+productId+"#binh-luan" : personal ? "trang-ca-nhan.html#" + section : returnToOrders ? "index.html?don-hang=1" : returnToCart ? "gio-hang.html?thanh-toan=1" : returnToSupport ? "ho-tro.html" : "index.html";
  updateCartBadge(readCart());
  if (returnToCart || returnToSupport || returnToOrders) byId("auth-switch").href += "?tiep-tuc=" + (returnToOrders ? "don-hang" : returnToCart ? "gio-hang" : "ho-tro");

  form.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.password) {
      const input = byId(button.dataset.password);
      const shown = input.type === "password";
      input.type = shown ? "text" : "password";
      button.setAttribute("aria-pressed", String(shown));
      const label = input.name === "password_confirm" ? "mật khẩu xác nhận" : "mật khẩu";
      button.setAttribute("aria-label", (shown ? "Ẩn " : "Hiện ") + label);
      button.innerHTML = '<i data-icon="' + (shown ? "eyeOff" : "eye") + '"></i>';
      showIcons(button);
    }
    if (button.dataset.info === "forgot") {
      const b=openDialog(dialog,"Quên mật khẩu",'<form class="shop-form"><label>Email<input type="email" name="email" required></label><p class="form-message" role="alert"></p><button class="button button-purple" type="submit">Gửi OTP</button></form>');
      let email;
      connectForm(b.querySelector("form"),fields=>{email=fields.email;return api("reset-request",fields);},()=>{
        const next=openDialog(dialog,"Đặt lại mật khẩu",'<form class="shop-form"><p>Nếu địa chỉ hợp lệ, mã OTP sẽ được gửi. Mã có hạn 10 phút.</p><label>OTP<input name="otp" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required></label><label>Mật khẩu mới<input type="password" name="password" minlength="8" maxlength="35" required></label><label>Nhập lại<input type="password" name="password_confirm" minlength="8" maxlength="35" required></label><p class="form-message" role="alert"></p><button class="button button-purple" type="submit">Đổi mật khẩu</button></form>');
        connectForm(next.querySelector("form"),fields=>api("reset-verify",{...fields,email}),()=>openDialog(dialog,"Đã đặt lại mật khẩu","<p>Hãy đăng nhập bằng mật khẩu mới.</p>"));
      });
    }
    if (button.dataset.info === "terms") {
      openDialog(dialog, "Điều khoản sử dụng", '<p class="dialog-copy">Thông tin tài khoản và địa chỉ giao hàng được dùng để xử lý đơn. Hãy cung cấp thông tin chính xác và giữ bí mật mật khẩu. <span data-shop-name>code lỏ store</span> nhận thanh toán khi giao hàng.</p>');
    }
  });

  try {
    await api("session");
    if (user) {
      location.replace(destination);
      return;
    }
    connectForm(form, fields => {
      if(register&&!passwordLengthOk(fields.password))throw new Error("Mật khẩu cần từ 8 đến 35 ký tự.");
      if (register && fields.password !== fields.password_confirm) throw new Error("Mật khẩu xác nhận không khớp.");
      return api(register ? "register" : "login", fields).catch(error=>{
        if(!register&&error.message.includes("2FA")){const otp=form.querySelector(".v26-otp");if(otp){otp.open=true;otp.querySelector("input")?.focus();}}
        throw error;
      });
    }, () => location.assign(destination));
    form.querySelector('[type="submit"]').disabled = false;
  } catch (error) {
    byId("auth-message").textContent = error.message;
  }
}
