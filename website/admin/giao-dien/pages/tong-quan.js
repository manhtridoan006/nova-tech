import { byId, escapeText, formatMoney, showIcons } from "../../../dung-chung/js/core.js?v=29";
import { orderTable } from "../../../dung-chung/js/orders.js?v=29";

export default function render({ data, overview, lowStock, paintChart }) {
  overview.innerHTML = `
  <section class="stats" aria-label="Chỉ số kinh doanh" id="stats"></section>
  <div class="dashboard-row">
    <section class="panel revenue">
      <div class="panel-heading"><div><h2>Doanh thu theo ngày</h2><p>Tổng doanh thu · Đơn vị triệu đ</p></div><span class="pill purple">7 ngày</span></div>
      <canvas id="sales-chart" role="img" aria-label="Biểu đồ doanh thu theo ngày"></canvas>
    </section>
    <section class="panel inventory">
      <div class="panel-heading"><div><h2>Tồn kho cần chú ý</h2><p>Sản phẩm còn dưới 5 chiếc</p></div><span class="pill amber" id="inventory-count"></span></div>
      <ul class="inventory-list" id="inventory-list"></ul>
    </section>
  </div>
  <section class="panel orders">
    <div class="panel-heading"><div><h2>Đơn hàng gần đây</h2><p>5 đơn hàng mới nhất từ cửa hàng trực tuyến</p></div><a href="#don-hang" class="text-button">Xem tất cả <i data-icon="arrow"></i></a></div>
    <div class="table-wrap" id="recent-orders"></div>
  </section>`;
  const report = data.report;
  const inventory = lowStock();
  const revenue = report.sales.reduce((a, b) => a + Number(b), 0);
  byId("stats").innerHTML = [
    ["money", "Doanh thu", formatMoney(revenue), "Đơn hoàn tất"],
    ["bag", "Đơn hàng", report.orders, "Đơn đặt trong kỳ"],
    ["users", "Khách hàng mới", report.customers, "Đăng ký trong kỳ"],
    ["box", "Sản phẩm sắp hết", inventory.length, "Tồn kho dưới 5"]
  ].map(([icon, label, value, note]) => `
    <article class="stat"><div class="stat-label"><span class="soft-icon"><i data-icon="${icon}"></i></span>${label}</div>
    <strong class="stat-value">${value}</strong><p class="stat-note">${note}</p></article>`).join("");
  byId("inventory-count").textContent = inventory.length + " SKU";
  byId("inventory-list").innerHTML = inventory.slice(0, 5).map(item => `
    <li><span><strong>${escapeText(item.name)}</strong><small>${escapeText(item.sku)}</small></span>
    <span class="pill amber">${Number(item.stock)} còn lại</span></li>`).join("") || '<li>Chưa có sản phẩm cần bổ sung.</li>';
  byId("recent-orders").innerHTML = orderTable(data.orders.slice(0, 5));
  showIcons(overview);
  paintChart();
}
