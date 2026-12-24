import { states, orderCode, showDate, formatMoney, escapeText } from "./core.js?v=29";

export function orderTable(rows) {
  if (!rows.length) return '<p class="empty">Chưa có đơn hàng phù hợp.</p>';
  return `<table aria-label="Danh sách đơn hàng">
    <thead><tr><th scope="col">Mã đơn</th><th scope="col">Người nhận</th><th scope="col">Số điện thoại</th><th scope="col">Ngày đặt</th><th scope="col">Tổng tiền</th><th scope="col">Trạng thái</th></tr></thead>
    <tbody>${rows.map(order => {
      const [label, color] = states[order.status];
      return `<tr><td><button type="button" class="order-link" data-order="${Number(order.id)}">#${orderCode(order.id)}</button></td><td>${escapeText(order.recipient)}</td><td>${escapeText(order.phone || "—")}</td><td>${showDate(order.created_at)}</td><td><strong>${formatMoney(order.total)}</strong></td><td><span class="pill ${color}">${label}</span></td></tr>`;
    }).join("")}</tbody>
  </table>`;
}

export function orderLabel(status, t = vi => vi) {
  const names = {pending:"Pending", confirmed:"Confirmed", shipping:"In transit", completed:"Completed", cancelled:"Cancelled"};
  return t(states[status][0], names[status]);
}

export function shippingDetails(order,t=vi=>vi){
  const tracking=order.tracking;
  const events=Array.isArray(order.events)?order.events.filter(x=>Object.hasOwn(states,x.status)&&typeof x.created_at==="string"):[];
  const history=events.map(x=>`<li><span>${escapeText(orderLabel(x.status,t))}</span><small>${escapeText(showDate(x.created_at))}</small></li>`).join("");
  return `<section class="f29-tracking"><h3>${t("Theo dõi vận chuyển","Shipment tracking")}</h3>
    ${tracking?`<dl><div><dt>${t("Đơn vị vận chuyển","Carrier")}</dt><dd>${escapeText(tracking.carrier)}</dd></div><div><dt>${t("Mã vận đơn","Tracking number")}</dt><dd data-no-i18n>${escapeText(tracking.tracking_code)}</dd></div><div><dt>${t("Dự kiến giao","Estimated delivery")}</dt><dd>${escapeText(tracking.estimated_date||"—")}</dd></div></dl>`:`<p>${t("Chưa có thông tin vận đơn.","No tracking information yet.")}</p>`}
    ${history?`<h4>${t("Lịch sử trạng thái","Status history")}</h4><ol class="f29-timeline">${history}</ol><p class="f29-note">${t("Chỉ hiển thị thời điểm đã được hệ thống ghi nhận. Thông tin vận đơn do cửa hàng cập nhật.","Only recorded times are shown. Tracking information is updated by the store.")}</p>`:""}
  </section>`;
}

export function orderDetails(order, t = vi => vi) {
  const [, color] = states[order.status];
  return `<div class="account-info">
    <p><strong>${t("Người nhận","Recipient")}</strong> ${escapeText(order.recipient)} · ${escapeText(order.phone)}</p>
    <p><strong>${t("Địa chỉ","Address")}</strong> ${escapeText(order.address)}</p>
    <p><strong>${t("Trạng thái","Status")}</strong> <span class="pill ${color}">${orderLabel(order.status,t)}</span></p>
    <ul class="cart-list">${order.items.map(item => `
      <li><span>${escapeText(item.product_name)} × ${Number(item.quantity)}</span><strong>${formatMoney(item.unit_price * item.quantity)}</strong></li>`).join("")}</ul>
    <p><strong>${t("Phí giao hàng","Shipping fee")}</strong> ${formatMoney(order.shipping)}</p>
    <p>Giảm giá: ${formatMoney(order.discount||0)}</p><p>Thanh toán: ${order.payment?escapeText(order.payment.provider)+" · "+escapeText(order.payment.status):"COD"}</p><div class="cart-total"><strong>${t("Tổng thanh toán","Total")}</strong><strong class="price">${formatMoney(order.total)}</strong></div>
  </div>${shippingDetails(order,t)}`;
}
