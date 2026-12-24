import { showIcons } from "./icons.js?v=29";

function openDialog(dialog, title, content) {
  dialog.querySelector("h2").textContent = title;
  const body = dialog.querySelector(".dialog-heading + div");
  body.innerHTML = content;
  showIcons(body);
  if (!dialog.open) dialog.showModal();
  return body;
}


export function initUI() {
  showIcons();
  for (const button of document.querySelectorAll("[data-close]")) {
    button.onclick = () => {
      const dialog = button.closest("dialog");
      if (!dialog.querySelector('form button[type="submit"]:disabled')) dialog.close();
    };
  }
}
export {openDialog};
