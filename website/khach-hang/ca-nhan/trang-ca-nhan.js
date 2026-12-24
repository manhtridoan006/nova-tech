import { setLanguage } from "../../dung-chung/js/ngon-ngu.js?v=29";
import { setBrandTitle } from "../../dung-chung/js/thuong-hieu.js?v=29";
import { profileTabs, loadHandler } from "../../config/giao-dien.js?v=29";
import { api, byId, user, escapeText as esc, showIcons } from "../../dung-chung/js/core.js?v=29";
import { readCart, updateCartBadge } from "../chuc-nang/luu-gio-hang.js?v=29";
import { storefront } from "../chuc-nang/danh-muc.js?v=29";

export async function setupProfile() {
  updateCartBadge(readCart());
  await api("session");
  if (!user) {
    const section = location.hash.slice(1);
    const next = Object.prototype.hasOwnProperty.call(profileTabs, section) && profileTabs[section].enabled !== false ? "&muc=" + section : "";
    location.replace("dang-nhap.html?tiep-tuc=ca-nhan" + next);
    return;
  }
  const { profile } = await api("profile");
  setLanguage(profile.lang);
  const t = (vi, en) => profile.lang === "en" ? en : vi;
  const panel = byId("profile-panel");
  const dialog = byId("store-dialog");
  const avatar = () => Number(profile.has_avatar)
    ? `<img class="profile-photo" alt="Avatar" src="api.php?action=avatar&amp;v=${Date.now()}">`
    : `<span class="profile-photo">${esc(user.name.trim().slice(0,1).toUpperCase())}</span>`;
  let active;
  const pages = Object.fromEntries(Object.entries(profileTabs)
    .filter(([, tab]) => tab.enabled !== false && (!tab.customer || user.role === "customer"))
    .map(([key, tab]) => [key, [tab.icon, t(...tab.title), t(...tab.description), tab]]));
  if (!Object.keys(pages).length) throw new Error("Chưa có mục trang cá nhân được bật.");
  function identity() {
    document.documentElement.lang = profile.lang;
    byId("profile-tabs").setAttribute("aria-label",t("Tài khoản","My account"));
    dialog.querySelector("[data-close]").setAttribute("aria-label",t("Đóng","Close"));
    byId("profile-identity").innerHTML = `${avatar()}<div data-no-i18n><strong>${esc(user.name)}</strong><small>${esc(user.email)}</small></div>`;
    byId("profile-tabs").innerHTML = Object.entries(pages).map(([key,[icon,label]]) =>
      `<a href="#${key}"><i data-icon="${icon}"></i>${esc(label)}</a>`).join("") +
      (["admin","staff"].includes(user.role) ? `<a href="quan-ly.html"><i data-icon="grid"></i>${t("Trang quản lý","Admin dashboard")}</a>` : "");
    byId("profile-actions").innerHTML = `<button id="signout" type="button"><i data-icon="external"></i>${t("Đăng xuất","Sign out")}</button>`;
    byId("signout").onclick = async () => {
      if (!confirm(t("Đăng xuất khỏi tài khoản?","Sign out of your account?"))) return;
      try { await api("logout", {}); location.replace("index.html"); }
      catch (error) { storefront.toast(error.message); }
    };
    showIcons(byId("profile-view"));
  }

  async function render() {
    active?.abort();
    active = new AbortController();
    const { signal } = active;
    const hash = location.hash.slice(1);
    const section = Object.prototype.hasOwnProperty.call(pages,hash) ? hash : Object.keys(pages)[0];
    const [, title, description, tab] = pages[section];
    setBrandTitle(title);
    byId("profile-title").textContent = title;
    byId("profile-description").textContent = description;
    for (const a of byId("profile-tabs").querySelectorAll("a")) {
      if (a.hash === "#" + section) {
        a.setAttribute("aria-current","page");
      } else a.removeAttribute("aria-current");
    }
    dialog.close();
    panel.replaceChildren();
    const root = document.createElement("div");
    root.textContent = t("Đang tải…","Loading…");
    panel.append(root);
    const refresh = () => { if (!signal.aborted) return render(); };
    try {
      const show = await loadHandler(tab);
      if (signal.aborted) return;
      await show({ root, profile, user, dialog, signal, t, avatar, refresh, toast: storefront.toast });
    } catch (error) {
      root.innerHTML = `<p class="form-message" role="alert">${esc(error.message)}</p>`;
    }
  }
  identity();
  byId("profile-view").hidden = false;
  byId("profile-state").hidden = true;
  window.addEventListener("hashchange",render);
  await render();
}
