import { api, user, byId, showIcons, escapeText, authForm, openDialog, connectForm } from "../../dung-chung/js/core.js?v=29";
import { mountModule } from "../../dung-chung/js/module.js?v=29";
import { menuGroups, compositePages } from "../../config/menu-admin.js?v=29";
import { openOrder } from "./chi-tiet-don-hang.js?v=29";
import { drawChart } from "./bieu-do.js?v=29";

export async function setupAdmin() {
  const gate = byId("admin-gate");
  const layout = document.querySelector(".admin-layout");
  const overview = byId("overview");
  const detail = byId("admin-detail");
  const dateRange = byId("date-range");
  const dialog = byId("admin-dialog");
  const sidebar = byId("sidebar");
  const menu = byId("menu-toggle");
  const nav = document.querySelector(".admin-nav");
  let data = null;
  let reportRequest = 0;
  let activePage;

  const backdrop=byId("sidebar-backdrop");
  const media=window.matchMedia("(max-width: 860px)");
  const setMenuOpen=(open,returnFocus=false)=>{
    sidebar.classList.toggle("open",open);
    menu.setAttribute("aria-expanded",String(open));
    backdrop.hidden=!open||!media.matches;
    document.body.classList.toggle("admin-menu-open",open&&media.matches);
    sidebar.inert=media.matches&&!open;
    if(returnFocus)menu.focus();
    if(open&&media.matches){const active=nav.querySelector("a[aria-current]");(active||nav.querySelector("a"))?.focus({preventScroll:true});}
  };
  function populateMenu() {
    const links=new Map(data.menu.map(p=>[p.id,p]));
    const previousScroll=nav.scrollTop;
    nav.replaceChildren();
    function addGroup(label, ids) {
      const available=ids.filter(id=>links.has(id));
      if(!available.length)return;
      const section=document.createElement("section");
      section.className="nav-group";
      const heading=document.createElement("p");heading.className="nav-group-title";heading.textContent=label;section.append(heading);
      for(const id of available){
        const page=links.get(id);links.delete(id);
        const link=document.createElement("a");
        link.href="#"+page.id;link.dataset.view=page.id;
        const icon=document.createElement("i");icon.dataset.icon=page.icon;
        const text=document.createElement("span");text.textContent=page.label;
        link.append(icon,text);section.append(link);
      }
      nav.append(section);
    }
    for(const [label,ids] of menuGroups)addGroup(label,ids);
    addGroup("Khác",[...links.keys()]);
    showIcons(nav);
    nav.scrollTop=previousScroll;
  }

  function showGate() {
    ++reportRequest;
    activePage?.abort();
    data = null;
    overview.replaceChildren();
    detail.replaceChildren();
    nav.replaceChildren();
    setMenuOpen(false);
    const cursor=document.querySelector(".store-cursor-toggle");if(cursor)document.body.append(cursor);
    layout.hidden = true;
    gate.hidden = false;
    gate.innerHTML = '<h1>Quản trị <span data-shop-name>code lỏ store</span></h1>' + (user
      ? '<p>Tài khoản này chưa có quyền quản trị.</p><div class="dialog-actions"><button class="button button-purple" id="gate-logout">Đăng xuất</button><a class="button" href="index.html">Về cửa hàng</a></div><p class="form-message" role="alert"></p>'
      : authForm() + '<a class="text-button" href="index.html">Về cửa hàng</a>');
    if (user) {
      byId("gate-logout").onclick = async () => {
        if (!confirm("Bạn có chắc muốn đăng xuất?")) return;
        try { await api("logout", {}); showGate(); }
        catch (error) { gate.querySelector(".form-message").textContent = error.message; }
      };
    } else {
      connectForm(gate.querySelector("form"), fields => api("login", fields), start);
    }
  }

  async function start() {
    if (!["admin","staff"].includes(user?.role)) {
      showGate();
      return;
    }
    layout.hidden = false;
    gate.hidden = true;
    byId("admin-name").textContent = user.name;
    byId("admin-role").textContent=user.role==="staff"?"Nhân viên":"Quản trị viên";
    const cursor=document.querySelector(".store-cursor-toggle");if(cursor)sidebar.querySelector(".sidebar-bottom").append(cursor);
    setMenuOpen(false);
    try {
      await refresh();
    } catch (error) {
      openDialog(dialog, "Không tải được dữ liệu", `<p role="alert">${escapeText(error.message)}</p>`);
    }
  }

  async function refresh() {
    const request = ++reportRequest;
    const next = await api("admin&period=" + encodeURIComponent(dateRange.value));
    if (request !== reportRequest) return;
    data = next;
    populateMenu();
    await render();
  }

  function lowStock() {
    return data.products.filter(item => Number(item.active) && Number(item.stock) < 5)
      .sort((a, b) => a.stock - b.stock);
  }

  function paintChart() {
    if (!data) return;
    const canvas = overview.hidden ? byId("report-chart") : byId("sales-chart");
    if (canvas) {
      drawChart(canvas, { labels: data.report.labels, sales: data.report.sales.map(value => value / 1000000) });
    }
  }

  // Chỉ chọn trong danh sách mà config/panel.php đã cấp. Không dùng trực tiếp location.hash để nạp file.
  async function render() {
    if (!data) return;
    activePage?.abort();
    activePage = new AbortController();
    const { signal } = activePage;
    const hash=location.hash.slice(1);
    const legacy=hash === "banner" ? "giao-dien/banner" : hash;
    const [view,subview=""] = legacy.split("/");
    const page = data.menu.find(item => item.id === view) || data.menu[0];
    detail.replaceChildren();
    overview.replaceChildren();
    detail.classList.toggle("panel",!!page&&!compositePages.has(page.id));
    detail.dataset.view=page?.id||"";
    detail.removeAttribute("aria-busy");
    delete detail.dataset.loading;
    if (!page) {
      detail.hidden = false;
      overview.hidden = true;
      detail.textContent = "Chưa có mục quản trị nào trong config/panel.php.";
      return;
    }
    const isOverview = page.id === "tong-quan" && page.type === "js";
    byId("admin-title").textContent = page.title;
    byId("admin-description").textContent = page.description;
    byId("breadcrumb").textContent = page.label;
    byId("admin-eyebrow").hidden = !isOverview;
    byId("date-control").hidden = !page.period;
    overview.hidden = !isOverview;
    detail.hidden = isOverview;
    for (const link of nav.querySelectorAll("a[data-view]")) {
      if (link.dataset.view === page.id) {
        link.setAttribute("aria-current", "page");
        const box=nav.getBoundingClientRect(),row=link.getBoundingClientRect();
        if(row.top<box.top)nav.scrollTop-=box.top-row.top;
        else if(row.bottom>box.bottom)nav.scrollTop+=row.bottom-box.bottom;
      }
      else link.removeAttribute("aria-current");
    }
    setMenuOpen(false);
    document.querySelector(".profile").open = false;
    detail.setAttribute("aria-busy","true");
    if(!isOverview)detail.innerHTML='<div class="admin-loading" role="status">Đang tải dữ liệu…</div>';
    try {
      if (page.type === "php") {
        await mountModule(detail, "admin", page, signal);
        return;
      }
      if (page.type !== "js" || !/^[a-z][a-z0-9-]*$/.test(page.id)) throw new Error("Cấu hình menu không hợp lệ.");
      const { default: showPage } = await import("./pages/" + page.id + ".js?v=29");
      if (signal.aborted) return;
      await showPage({ detail, overview, dialog, data, user, refresh, lowStock, paintChart, signal, subview: ["giao-dien","doanh-nghiep"].includes(page.id) ? subview : "" });
    } catch (error) {
      if (signal.aborted) return;
      const target = isOverview ? overview : detail;
      target.innerHTML = `<p class="empty form-message" role="alert">Không tải được mục ${escapeText(page.label)}. ${escapeText(error.message)}</p>`;
    } finally { if(!signal.aborted)detail.removeAttribute("aria-busy"); }
  }

  byId("dashboard").onclick = async event => {
    const button = event.target.closest("[data-order]");
    if (!button || !data) return;
    try {
      await openOrder(Number(button.dataset.order), dialog, refresh);
    } catch (error) {
      openDialog(dialog, "Không tải được đơn hàng", `<p class="form-message" role="alert">${escapeText(error.message)}</p>`);
    }
  };
  byId("admin-logout").onclick = async () => {
    if (!confirm("Bạn có chắc muốn đăng xuất khỏi trang quản trị?")) return;
    try {
      await api("logout", {});
      data = null;
      showGate();
    } catch (error) {
      openDialog(dialog, "Chưa đăng xuất được", `<p role="alert">${escapeText(error.message)}</p>`);
    }
  };
  byId("notifications").onclick = () => {
    const target = data?.menu.some(item => item.id === "ton-kho") ? "ton-kho" : "san-pham";
    if (data) openDialog(dialog, "Tồn kho cần chú ý", `<p>Có ${lowStock().length} mã sản phẩm còn dưới 5 chiếc.</p><div class="dialog-actions"><a class="button button-purple" href="#${target}" id="show-stock">Xem sản phẩm</a></div>`)
      .querySelector("#show-stock").onclick = () => dialog.close();
  };
  menu.onclick=()=>setMenuOpen(!sidebar.classList.contains("open"));
  backdrop.onclick=()=>setMenuOpen(false,true);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&sidebar.classList.contains("open"))setMenuOpen(false,true);});
  media.addEventListener("change",()=>setMenuOpen(false));
  nav.addEventListener("click",e=>{if(e.target.closest("a[data-view]"))setMenuOpen(false);});
  dateRange.onchange = () => refresh().catch(error => openDialog(dialog, "Không tải được báo cáo", `<p role="alert">${escapeText(error.message)}</p>`));
  window.addEventListener("hashchange",()=>{window.scrollTo({top:0,behavior:"instant"});render();});
  window.addEventListener("resize", paintChart);
  try {
    await api("session");
    await start();
  } catch (error) {
    gate.hidden = false;
    gate.innerHTML = `<h1>Quản trị <span data-shop-name>code lỏ store</span></h1><p class="form-message" role="alert">${escapeText(error.message)}</p><a class="text-button" href="index.html">Về cửa hàng</a>`;
  }
}
