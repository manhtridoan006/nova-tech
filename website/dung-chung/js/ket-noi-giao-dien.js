import { pages, siteUrl, loadHandler, customerStyles, adminStyles } from "../../config/giao-dien.js?v=29";
import { initUI, api, primePublic } from "./core.js?v=29";
import { initTheme } from "./bang-mau.js?v=29";
import { initBranding } from "./thuong-hieu.js?v=29";
import { initLanguage } from "./ngon-ngu.js?v=29";
import {initDisplayMode} from "./che-do-toi.js?v=29";
import { initCursorEffect } from "./hieu-ung-chuot.js?v=29";

const page = pages[document.body.dataset.page];
// Đang mở trang cũng bị đưa về màn bảo trì khi trạng thái server thay đổi.
let maintenanceReload=false;
function reloadForMaintenance(){
  if(maintenanceReload)return;
  maintenanceReload=true;location.reload();
}
document.addEventListener("store:maintenance",reloadForMaintenance);
async function checkMaintenance(){
  try{
    const state=await api("maintenance-status");
    if(state.enabled&&!state.allowed){reloadForMaintenance();return false;}
    return true;
  }catch{return false;}
}
async function start() {
  initLanguage();
  if (!Object.prototype.hasOwnProperty.call(pages, document.body.dataset.page) || !page || page.enabled === false) {
    document.body.replaceChildren(Object.assign(document.createElement("p"), {textContent:"Giao diện chưa được bật trong config/giao-dien.js."}));
    return;
  }
  const access=checkMaintenance();
  if(page.area==="khach-hang")primePublic();
  const handler=loadHandler(page);
  // Network work starts together; authorization is still checked server-side.
  const theme=initTheme(page.area === "admin" ? "admin" : "shop");
  // Cấu hình giữ thứ tự CSS. Chờ CSS xong mới khởi tạo các chức năng.
  const styles = [...(page.styles ?? (page.area === "admin" ? adminStyles : customerStyles)), "dung-chung/css/bo-cuc-v13.css", page.area === "admin" ? "admin/css/bo-cuc-v13.css" : "khach-hang/css/bo-cuc-v13.css"];
  styles.push(page.area === "admin" ? "admin/css/lien-he.css" : "khach-hang/css/lien-he.css");
  styles.push(page.area === "admin" ? "admin/css/mua-su-kien.css" : "khach-hang/css/mua-su-kien.css");
  if(page.area==="admin")styles.push("admin/css/giao-dien-thong-bao.css","admin/css/bao-tri.css");
  if(page.area==="khach-hang")styles.push("khach-hang/css/nhac.css","khach-hang/css/shopping-pro.css");
  styles.push("dung-chung/css/v26-ultimate.css");
  const css=Promise.all([...new Set(styles)].map(path => new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = siteUrl(path) + '?v=29';
    link.onload = resolve;
    link.onerror = () => reject(new Error("Không tải được " + path));
    document.head.append(link);
  })));
  const [allowed]=await Promise.all([access,css,theme,handler]);
  if(!allowed){if(maintenanceReload)return;throw new Error("Không kiểm tra được trạng thái website. Vui lòng thử lại.");}
  setInterval(checkMaintenance,15000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkMaintenance();});
  initCursorEffect(); // Một công tắc chung cho mọi giao diện.
  if (page.area === "khach-hang") {
    const [{ mountLayout }, { storefront }] = await Promise.all([
      import("../../khach-hang/giao-dien/layout.js?v=29"),
      import("../../khach-hang/chuc-nang/danh-muc.js?v=29")
    ]);
    mountLayout();
    import("../../khach-hang/chuc-nang/mua-sam-pro.js?v=29").then(({initShoppingPro})=>initShoppingPro()).catch(console.warn);
    import("../../khach-hang/chuc-nang/nhac.js?v=29").then(({initMusic})=>initMusic()).catch(console.warn);
    import("../../khach-hang/chuc-nang/mua-su-kien.js?v=29").then(({initSeason})=>initSeason()).catch(console.warn);
    import("../../khach-hang/chuc-nang/lien-he.js?v=29").then(({initContact})=>initContact()).catch(console.warn);
    const cursorToggle = document.querySelector(".store-cursor-toggle");
    const footerTools = document.querySelector("footer .wrap");
    if(cursorToggle && footerTools) footerTools.append(cursorToggle);
    storefront.init();
    const { readCart, updateCartBadge } = await import("../../khach-hang/chuc-nang/luu-gio-hang.js?v=29");
    updateCartBadge(readCart());
    if (!page.file) await api("session");
  }
  initDisplayMode();
  initUI();
  initBranding(); // Đồng bộ thương hiệu trên mọi trang, kể cả nội dung nạp sau.
  const initialize = await handler;
  await initialize();
  if (["login","register","support"].includes(document.body.dataset.page)) {
    // Cấu hình trang là tùy chọn; lỗi API không làm hỏng đăng nhập/hỗ trợ.
    import("../../khach-hang/chuc-nang/giao-dien-trang.js?v=29")
      .then(({initPageAppearance})=>initPageAppearance()).catch(console.warn);
  }
}
start().catch(error => {
  console.error(error);
  const target = document.getElementById(page?.error);
  if (target) {
    target.hidden = false;
    target.textContent = "Không tải được trang. " + error.message;
    if (page.area === "admin") {
      document.querySelector(".admin-layout")?.setAttribute("hidden", "");
    }
  } else {
    const alert = document.createElement("p");
    alert.className = "empty form-message";
    alert.setAttribute("role", "alert");
    alert.textContent = "Không tải được trang. " + error.message;
    document.body.prepend(alert);
  }
});