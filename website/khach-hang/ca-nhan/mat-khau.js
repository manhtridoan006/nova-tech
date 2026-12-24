import { api, connectForm, showIcons } from "../../dung-chung/js/core.js?v=29";
import { limitPasswords,passwordLengthOk } from "../../dung-chung/js/mat-khau.js?v=29";

export function password({ root, t, toast }) {
  const field=(label,name,current=false)=>`<label>${label}<span class="password-field"><input type="password" autocomplete="${current?"current-password":"new-password"}" name="${name}" ${current?'maxlength="140"':'minlength="8" maxlength="70" data-password-limit'} required><button type="button" data-show="${name}" aria-label="${t("Hiện mật khẩu","Show password")}" aria-pressed="false"><i data-icon="eye"></i></button></span></label>`;
  root.innerHTML = `<form class="shop-form profile-small-form">
    ${field(t("Mật khẩu hiện tại","Current password"),"current",true)}
    ${field(t("Mật khẩu mới","New password"),"password")}
    <div class="password-rule"><small>${t("Từ 8 đến tối đa 35 ký tự.","Use 8 to 35 characters.")}</small><small data-password-count="password">0 / 35</small></div>
    ${field(t("Nhập lại mật khẩu mới","Confirm password"),"confirm")}
    <small>${t("Các thiết bị khác sẽ cần đăng nhập lại.","You will be signed out on other devices.")}</small>
    <p class="form-message" role="alert"></p>
    <button class="button button-purple" type="submit">${t("Đổi mật khẩu","Update password")}</button>
  </form>`;
  const form=root.querySelector("form");
  limitPasswords(form);showIcons(form);
  form.querySelectorAll("[data-show]").forEach(button=>button.onclick=()=>{
    const field=form.elements[button.dataset.show];
    const shown=field.type==="password";
    field.type=shown?"text":"password";
    button.setAttribute("aria-pressed",String(shown));
    button.setAttribute("aria-label",shown?t("Ẩn mật khẩu","Hide password"):t("Hiện mật khẩu","Show password"));
    button.innerHTML=`<i data-icon="${shown?"eyeOff":"eye"}"></i>`;showIcons(button);
  });
  connectForm(form, fields => {
    if(!passwordLengthOk(fields.password))throw new Error(t("Mật khẩu cần từ 8 đến 35 ký tự.","Use 8 to 35 characters."));
    if(fields.password!==fields.confirm)throw new Error(t("Mật khẩu xác nhận không khớp.","Passwords do not match."));
    return api("change-password",fields);
  },()=>{form.reset();toast(t("Đã thay đổi mật khẩu.","Password updated."));});
}
