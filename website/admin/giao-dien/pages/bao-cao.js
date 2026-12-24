export default function render({ detail, paintChart }) {
  detail.innerHTML = '<div class="panel-heading"><div><h2>Doanh thu theo ngày</h2><p>Đơn vị triệu đồng</p></div></div><canvas id="report-chart" role="img" aria-label="Biểu đồ doanh thu theo ngày"></canvas>';
  paintChart();
}
