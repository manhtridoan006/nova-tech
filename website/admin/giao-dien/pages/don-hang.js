import { api, byId, escapeText } from "../../../dung-chung/js/core.js?v=29";
import { orderTable } from "../../../dung-chung/js/orders.js?v=29";

const orderQuery = { page: 1, limit: 10, status: "", q: "", from: "", to: "", sort: "newest" };

export default function render({ detail, signal }) {
  let searchTimer, ordersRequest = 0;
  signal.addEventListener("abort", () => {
    clearTimeout(searchTimer);
    ordersRequest++;
  });
  function buildPageNumbers(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [1];
    if (current > 3) pages.push("...");
    for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) pages.push(p);
    if (current < total - 2) pages.push("...");
    pages.push(total);
    return pages;
  }

  async function loadAdminOrders() {
    const rowsEl = byId("order-rows");
    const pagEl = byId("order-pagination");
    if (signal.aborted || !rowsEl || !pagEl) return;
    const req = ++ordersRequest;
    const qs = new URLSearchParams({
      page: String(orderQuery.page),
      limit: String(orderQuery.limit),
      status: orderQuery.status,
      q: orderQuery.q,
      from: orderQuery.from,
      to: orderQuery.to,
      sort: orderQuery.sort
    });
    rowsEl.innerHTML = '<p class="empty">Đang tải danh sách đơn hàng…</p>';
    try {
      const res = await api("admin-orders&" + qs.toString());
      if (req !== ordersRequest) return;
      orderQuery.page = res.page;

      const tabsEl = byId("order-status-tabs");
      if (tabsEl && res.counts) {
        const tabDefs = [
          ["", "Tất cả", res.counts.all],
          ["pending", "Chờ xác nhận", res.counts.pending],
          ["confirmed", "Đã xác nhận", res.counts.confirmed],
          ["shipping", "Đang giao", res.counts.shipping],
          ["completed", "Hoàn tất", res.counts.completed],
          ["cancelled", "Đã hủy", res.counts.cancelled]
        ];
        tabsEl.innerHTML = tabDefs.map(([key, label, count]) => `
          <button type="button" class="order-tab" data-order-status="${key}" aria-pressed="${String(orderQuery.status === key)}">
            ${label} <span class="tab-count">${Number(count || 0)}</span>
          </button>`).join("");
      }

      rowsEl.innerHTML = orderTable(res.orders);

      const pageItems = buildPageNumbers(res.page, res.pages);
      pagEl.innerHTML = `
        <span class="pagination-info">Trang <strong>${res.page}</strong> / ${res.pages} · Tổng <strong>${res.total}</strong> đơn phù hợp</span>
        <div class="pagination-controls">
          <button type="button" class="page-btn" data-page="${res.page - 1}" ${res.page <= 1 ? "disabled" : ""}>← Trước</button>
          ${pageItems.map(item => item === "..."
            ? '<span class="page-ellipsis">…</span>'
            : `<button type="button" class="page-btn" data-page="${item}" ${item === res.page ? 'aria-current="page"' : ""}>${item}</button>`).join("")}
          <button type="button" class="page-btn" data-page="${res.page + 1}" ${res.page >= res.pages ? "disabled" : ""}>Sau →</button>
        </div>`;
    } catch (error) {
      if (req === ordersRequest) {
        rowsEl.innerHTML = `<p class="empty form-message" role="alert">${escapeText(error.message)}</p>`;
        pagEl.innerHTML = "";
      }
    }
  }

  function renderAdminOrdersView() {
    detail.innerHTML = `
      <div class="panel-heading">
        <div>
          <h2>Danh sách đơn hàng</h2>
          <p>Hỗ trợ phân trang, lọc trạng thái, tìm theo mã đơn / tên / SĐT và lọc khoảng ngày</p>
        </div>
      </div>
      <div class="order-tabs" id="order-status-tabs" role="group" aria-label="Lọc theo trạng thái đơn hàng"></div>
      <div class="order-toolbar">
        <input type="search" id="filter-orders" aria-label="Tìm đơn hàng" placeholder="Mã đơn, tên người nhận hoặc SĐT…" value="${escapeText(orderQuery.q)}">
        <label>Từ ngày<input type="date" id="order-from" value="${escapeText(orderQuery.from)}"></label>
        <label>Đến ngày<input type="date" id="order-to" value="${escapeText(orderQuery.to)}"></label>
        <label>Sắp xếp
          <select id="order-sort">
            <option value="newest" ${orderQuery.sort === "newest" ? "selected" : ""}>Mới nhất trước</option>
            <option value="oldest" ${orderQuery.sort === "oldest" ? "selected" : ""}>Cũ nhất trước</option>
            <option value="total_desc" ${orderQuery.sort === "total_desc" ? "selected" : ""}>Giá trị cao → thấp</option>
            <option value="total_asc" ${orderQuery.sort === "total_asc" ? "selected" : ""}>Giá trị thấp → cao</option>
          </select>
        </label>
        <label>Hiển thị
          <select id="order-limit">
            <option value="10" ${orderQuery.limit === 10 ? "selected" : ""}>10 đơn / trang</option>
            <option value="20" ${orderQuery.limit === 20 ? "selected" : ""}>20 đơn / trang</option>
            <option value="50" ${orderQuery.limit === 50 ? "selected" : ""}>50 đơn / trang</option>
          </select>
        </label>
        <button type="button" class="text-button" id="order-reset-filter">Đặt lại</button>
      </div>
      <div class="table-wrap" id="order-rows"></div>
      <div class="pagination" id="order-pagination"></div>`;

    byId("filter-orders").oninput = event => {
      orderQuery.q = event.target.value.trim();
      orderQuery.page = 1;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(loadAdminOrders, 250);
    };
    byId("order-from").onchange = event => {
      orderQuery.from = event.target.value;
      orderQuery.page = 1;
      loadAdminOrders();
    };
    byId("order-to").onchange = event => {
      orderQuery.to = event.target.value;
      orderQuery.page = 1;
      loadAdminOrders();
    };
    byId("order-sort").onchange = event => {
      orderQuery.sort = event.target.value;
      orderQuery.page = 1;
      loadAdminOrders();
    };
    byId("order-limit").onchange = event => {
      orderQuery.limit = Number(event.target.value);
      orderQuery.page = 1;
      loadAdminOrders();
    };
    byId("order-reset-filter").onclick = () => {
      orderQuery.page = 1;
      orderQuery.limit = 10;
      orderQuery.status = "";
      orderQuery.q = "";
      orderQuery.from = "";
      orderQuery.to = "";
      orderQuery.sort = "newest";
      renderAdminOrdersView();
    };
    byId("order-status-tabs").onclick = event => {
      const btn = event.target.closest("[data-order-status]");
      if (!btn) return;
      orderQuery.status = btn.dataset.orderStatus;
      orderQuery.page = 1;
      loadAdminOrders();
    };
    byId("order-pagination").onclick = event => {
      const btn = event.target.closest("[data-page]");
      if (!btn || btn.disabled) return;
      orderQuery.page = Number(btn.dataset.page);
      loadAdminOrders();
    };

    loadAdminOrders();
  }

  renderAdminOrdersView();
}
