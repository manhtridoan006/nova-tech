import { api, openDialog, connectForm, escapeText, orderCode } from "../../dung-chung/js/core.js?v=29";
import { startPayment } from "../chuc-nang/thanh-toan-dich-vu.js?v=29";
import { orderTable, orderDetails, orderLabel } from "../../dung-chung/js/orders.js?v=29";

export function customerOrders(dialog, t = vi => vi) {
  async function showOrders() {
    const data = await api("my-orders");
    openDialog(dialog, "Đơn hàng của tôi", `<div class="table-wrap">${orderTable(data.orders)}</div>`);
  }

  async function openCustomerOrder(id) {
    const { order } = await api("order&id=" + id);
    const canModify = order.status === "pending";
    const controls = canModify
      ? `<p class="order-condition-note">${t("Đơn đang chờ xác nhận. Bạn có thể đổi địa chỉ giao hàng hoặc hủy đơn.","This order is pending. You can change the address or cancel the order.")}</p>
         <div class="dialog-actions">
           <button class="button button-purple" type="button" data-edit-address="${Number(order.id)}">${t("Đổi địa chỉ nhận hàng","Edit shipping address")}</button>
           <button class="button button-danger" type="button" data-cancel-order="${Number(order.id)}">${t("Hủy đơn hàng","Cancel order")}</button>
         </div>`
      : `<p class="order-condition-note"><strong>${orderLabel(order.status,t)}</strong> · ${t("Bạn không thể tự đổi địa chỉ hoặc hủy đơn ở trạng thái này.","Address changes and cancellation are unavailable at this stage.")}</p>`;
    const body=openDialog(dialog, "#" + orderCode(order.id), orderDetails(order,t) + controls + (canModify&&order.payment?.status==="pending"?'<button type="button" class="button button-purple" data-pay>Tiếp tục thanh toán</button>':"") +
      `<div class="dialog-actions"><button class="text-button" type="button" data-action="orders">${t("Về danh sách đơn","Back to orders")}</button></div>`);
    const pay=body.querySelector("[data-pay]");if(pay)pay.onclick=()=>startPayment(dialog,Number(order.id));
  }

  async function openEditAddress(id) {
    const { order } = await api("order&id=" + id);
    if (order.status !== "pending") {
      await openCustomerOrder(id);
      return;
    }
    const body = openDialog(dialog, t("Đổi địa chỉ đơn #","Change address for #") + orderCode(order.id), `
      <p class="order-condition-note">${t("Bạn có thể chỉnh sửa khi đơn còn chờ xác nhận.","You can edit the address while this order is pending.")}</p>
      <form class="shop-form">
        <label>${t("Người nhận","Recipient")}<input name="recipient" value="${escapeText(order.recipient)}" maxlength="100" required></label>
        <label>${t("Số điện thoại","Phone number")}<input name="phone" type="tel" value="${escapeText(order.phone)}" maxlength="24" required></label>
        <label>${t("Địa chỉ giao hàng mới","New address")}<textarea name="address" maxlength="255" required>${escapeText(order.address)}</textarea></label>
        <p class="form-message" role="alert"></p>
        <div class="dialog-actions">
          <button class="button button-purple" type="submit">${t("Lưu địa chỉ mới","Save address")}</button>
          <button class="text-button" type="button" data-order="${Number(order.id)}">${t("Quay lại đơn hàng","Back to order")}</button>
        </div>
      </form>`);
    connectForm(
      body.querySelector("form"),
      fields => api("update-order-address", { id, ...fields }),
      () => openCustomerOrder(id),
      t("Bạn có chắc muốn thay đổi địa chỉ nhận hàng cho đơn #","Change the address for order #") + orderCode(order.id) + "?"
    );
  }

  return { showOrders, openCustomerOrder, openEditAddress };
}
