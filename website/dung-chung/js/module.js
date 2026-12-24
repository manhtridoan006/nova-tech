import { api, showIcons } from "./core.js?v=29";

// Các module PHP dùng thẻ form bình thường. Yêu cầu POST đi qua API và CSRF chung.
export async function mountModule(target, area, item, signal) {
  const action = area + "-module&module=" + encodeURIComponent(item.id);
  let loading = false;

  async function load(fields = {}, write = false, sender = null) {
    if (loading || signal?.aborted) return;
    loading = true;
    const originalLabel=sender?.textContent;
    if(sender){sender.disabled=true;sender.textContent=write?"Đang lưu…":"Đang tải…";}
    target.setAttribute("aria-busy", "true");
    const query = new URLSearchParams(fields);
    query.delete("action");
    query.delete("module");
    try {
      const response = await api(write ? action : action + "&" + query, write ? fields : undefined);
      if (signal?.aborted) return;
      target.innerHTML = response.html;
      showIcons(target);
    } catch (error) {
      if (signal?.aborted) return;
      if (target.getAttribute("data-loading") === "true") target.replaceChildren();
      target.querySelector("[data-module-error]")?.remove();
      const alert = document.createElement("p");
      alert.dataset.moduleError = "";
      alert.className = "form-message empty";
      alert.setAttribute("role", "alert");
      alert.textContent = error.message;
      target.prepend(alert);
    } finally {
      loading = false;
      if(sender?.isConnected){sender.disabled=false;sender.textContent=originalLabel;}
      if (!signal?.aborted) {
        target.removeAttribute("aria-busy");
        delete target.dataset.loading;
      }
    }
  }

  target.dataset.loading = "true";
  target.innerHTML = '<p class="empty">Đang tải nội dung…</p>';
  target.addEventListener("submit", event => {
    event.preventDefault();
    if (loading) return;
    const form = event.target;
    const fields = Object.fromEntries(new FormData(form));
    const sender = event.submitter;
    if (sender?.name) fields[sender.name] = sender.value;
    if (form.dataset.confirm && !confirm(form.dataset.confirm)) return;
    load(fields, form.method.toLowerCase() === "post", sender);
  }, { signal });
  await load();
}
