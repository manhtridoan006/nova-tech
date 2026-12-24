export function drawChart(canvas, report) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width <= 0 || height <= 0) return;

  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const fontSize = Math.max(10, rootSize * .67);
  ctx.font = fontSize + 'px "Segoe UI", Arial, sans-serif';

  const left = rootSize * 3.8;
  const right = width - rootSize * (width < 380 ? 1.9 : 6.4);
  const top = rootSize * .9;
  const bottom = height - rootSize * 2.7;
  const step = Math.max(1, Math.ceil(Math.max(...report.sales) / 3));
  const midY = value => bottom - (bottom - top) * value / (step * 3);
  const points = report.sales.map((value, index) => ({
    x: left + (right - left) * index / (report.sales.length - 1),
    y: midY(value)
  }));

  ctx.strokeStyle = "#eeebf3";
  ctx.fillStyle = "#666272";
  ctx.textBaseline = "middle";
  for (const value of [0, step, step * 2, step * 3]) {
    const y = midY(value);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.textAlign = "right";
    ctx.fillText(value.toLocaleString("vi-VN"), left - rootSize * 1.9, y);
  }

  ctx.textAlign = "center";
  points.forEach((point, index) => ctx.fillText(report.labels[index], point.x, bottom + rootSize * 1.25));

  const gradient = ctx.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, "#6c42d444");
  gradient.addColorStop(1, "#6c42d406");
  ctx.beginPath();
  points.forEach(point => ctx.lineTo(point.x, point.y));
  ctx.lineTo(right, bottom);
  ctx.lineTo(left, bottom);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  ctx.beginPath();
  points.forEach(point => ctx.lineTo(point.x, point.y));
  ctx.strokeStyle = "#6337ce";
  ctx.lineWidth = 2;
  ctx.stroke();
  for (const point of points) {
    ctx.beginPath();
    ctx.arc(point.x, point.y, rootSize * .23, 0, Math.PI * 2);
    ctx.fillStyle = "white";
    ctx.fill();
    ctx.stroke();
  }

  canvas.setAttribute("aria-label", "Doanh thu " + report.labels.map((label, index) =>
    label + " là " + report.sales[index].toLocaleString("vi-VN") + " triệu đồng").join(", "));
}
