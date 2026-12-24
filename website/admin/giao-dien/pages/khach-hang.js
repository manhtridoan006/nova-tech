import { escapeText, showDate } from "../../../dung-chung/js/core.js?v=29";

export default function render({ data, detail }) {
  detail.innerHTML = `<div class="panel-heading"><h2>Danh sách khách hàng</h2></div>
    ${data.customers.length ? `<div class="table-wrap"><table aria-label="Danh sách khách hàng"><thead><tr><th scope="col">Họ tên</th><th scope="col">Email</th><th scope="col">Ngày đăng ký</th></tr></thead>
    <tbody>${data.customers.map(item => `<tr><td>${escapeText(item.name)}</td><td>${escapeText(item.email)}</td><td>${showDate(item.created_at)}</td></tr>`).join("")}</tbody></table></div>` : '<p class="empty">Chưa có khách hàng đăng ký.</p>'}`;
}
