function connectForm(form, send, success, confirmText) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(form));
    if (confirmText) {
      const promptMsg = typeof confirmText === "function" ? confirmText(fields) : confirmText;
      if (promptMsg && !confirm(promptMsg)) return;
    }
    const button = form.querySelector('[type="submit"]');
    const message = form.querySelector(".form-message");
    message.textContent = "";
    button.disabled = true;
    try {
      await send(fields);
      await success();
    } catch (error) {
      message.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}

function authForm(register = false) {
  return `<form class="shop-form">
    ${register ? '<label>Họ tên<input name="name" autocomplete="name" required maxlength="100"></label>' : ""}
    <label>Email<input name="email" type="email" autocomplete="email" required maxlength="190"></label>
    <label>Mật khẩu<input name="password" type="password" autocomplete="${register ? 'new-password' : 'current-password'}" ${register ? 'minlength="8" maxlength="70" data-password-limit' : 'maxlength="140"'} required></label>
    <p class="form-message" role="alert"></p>
    <button class="button button-purple" type="submit">${register ? 'Đăng ký' : 'Đăng nhập'}</button>
  </form>`;
}
export {connectForm, authForm};
