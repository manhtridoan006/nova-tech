import { setLanguage } from "../../dung-chung/js/ngon-ngu.js?v=29";
import { createAvatarCropper } from "./cat-anh.js?v=29";
import { api, escapeText as esc, connectForm } from "../../dung-chung/js/core.js?v=29";

export function settings({ root, profile, user, avatar, t, toast, signal }) {
  root.innerHTML = `<form class="shop-form" enctype="multipart/form-data">
    <div class="profile-avatar-edit">
      ${avatar()}
      <div><label>${t("Ảnh đại diện","Profile picture")}
        <input type="file" id="profile-avatar-file" name="avatar" accept="image/jpeg,image/webp,image/png">
      </label>
      <small>JPG, PNG, WebP · ${t("Chọn ảnh tối đa 12 MB · Cắt trước khi lưu","Choose up to 12 MB · Crop before saving")}</small>
      ${Number(profile.has_avatar) ? '<label class="remove-photo"><input type="checkbox" name="remove_avatar" value="1">' + t("Gỡ ảnh hiện tại","Remove current picture") + '</label>' : ""}
      </div>
    </div>
    <div class="profile-two">
      <label>${t("Họ và tên","Full name")}<input required name="name" autocomplete="name" maxlength="100" value="${esc(user.name)}"></label>
      <label>${t("Số điện thoại","Phone number")}<input type="tel" name="phone" autocomplete="tel" maxlength="24" value="${esc(profile.phone)}"></label>
    </div>
    <label>${t("Địa chỉ nhận hàng","Shipping address")}<textarea rows="3" name="address" maxlength="255" autocomplete="street-address" placeholder="${t("Số nhà, đường, phường, tỉnh/thành phố","Your delivery address")}">${esc(profile.address)}</textarea></label>
    <label>${t("Ngôn ngữ giao diện","Interface language")}<select name="lang">
      <option value="vi">Tiếng Việt</option><option value="en">English</option></select>
    </label>
    <div class="profile-controls">
      <button class="button button-purple" type="submit">${t("Lưu thay đổi","Save changes")}</button>
      <p class="form-message" role="alert"></p>
    </div>
  </form>`;
  const form = root.querySelector("form");
  form.elements.lang.value = profile.lang;
  const upload = form.elements.avatar;
  const remove = form.elements.remove_avatar;
  const error = root.querySelector(".form-message");
  let cropped = null;
  let previewUrl = "";
  function releasePreview(){if(previewUrl){URL.revokeObjectURL(previewUrl);previewUrl="";}}
  function resetPhoto() { releasePreview();root.querySelector(".profile-photo").outerHTML = avatar(); }
  signal?.addEventListener("abort",releasePreview,{once:true});
  const crop = createAvatarCropper({root,t,signal,onApply:file=>{
    cropped=file;releasePreview();
    if(remove)remove.checked=false;
    const preview=new Image();
    preview.className="profile-photo";preview.alt="Avatar";
    previewUrl=URL.createObjectURL(file);preview.src=previewUrl;
    root.querySelector(".profile-photo").replaceWith(preview);
    error.textContent="";
  }});
  if(remove)remove.onchange=()=>{
    if(remove.checked){upload.value="";cropped=null;resetPhoto();error.textContent="";}
  };
  upload.onchange=async ()=>{
    error.textContent="";
    const file=upload.files[0];upload.value="";
    if(!file)return;
    try{await crop(file);}catch(err){if(!signal?.aborted)error.textContent=err.message;}
  };
  connectForm(form, async () => {
    const fields=new FormData(form);
    fields.delete("avatar");
    if(cropped)fields.set("avatar",cropped,cropped.name);
    const result = await api("save-profile",fields);
    Object.assign(profile,result.profile);
    setLanguage(result.profile.lang);
  }, () => {
    try { sessionStorage.setItem("profile-saved","1"); } catch {}
    location.reload();
  });
  try {
    if (sessionStorage.getItem("profile-saved")) {
      sessionStorage.removeItem("profile-saved");
      toast(t("Đã cập nhật hồ sơ.","Profile saved."));
    }
  } catch {}
}
