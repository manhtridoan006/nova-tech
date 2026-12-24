import { api, escapeText as esc, showDate, formatMoney, orderCode, states, openDialog } from "../../dung-chung/js/core.js?v=29";
import { orderLabel } from "../../dung-chung/js/orders.js?v=29";
import { customerOrders } from "../giao-dien/don-hang.js?v=29";

export async function purchases({ root, dialog, signal, t, refresh, toast }) {
  const [{ orders }, { requests }] = await Promise.all([api("my-orders"), api("returns")]);
  if (signal.aborted) return;
  const registered = new Set(requests.filter(r=>r.status!=="rejected").map(r=>+r.order_id));
  const { openCustomerOrder, openEditAddress } = customerOrders(dialog, t);
  root.innerHTML = `<div class="profile-list">${orders.map(order => {
    const id = Number(order.id);
    const [,color] = states[order.status];
    return `<article class="profile-entry">
      <div class="profile-between">
        <h2>#${orderCode(id)}</h2>
        <span class="pill ${color}">${orderLabel(order.status,t)}</span>
      </div>
      <div class="profile-between"><small>${showDate(order.created_at)} · ${esc(order.recipient)}</small>
      <strong class="order-money">${formatMoney(order.total)}</strong></div>
      ${order.status==="shipping" ? `<p class="profile-note">${t("Hãy quay video khi khui hàng. Bạn sẽ cần video này nếu muốn đổi hoặc trả hàng.","Record the unboxing when your order arrives. A video is required for exchanges and returns.")}</p>` : ""}
      <div class="profile-controls">
        <button type="button" class="button" data-order="${id}">${t("Chi tiết đơn","Order details")}</button>
        ${order.status==="shipping" ? `<button type="button" class="button button-purple" data-receive="${id}">${t("Đã nhận hàng","Confirm receipt")}</button>` : ""}
        ${order.status==="completed" ? `<button type="button" class="button" data-return="${id}">${registered.has(id)?t("Xem yêu cầu","View request"):t("Yêu cầu đổi trả","Exchange or return")}</button>` : ""}
      </div>
    </article>`;
  }).join("") || `<p class="empty">${t("Bạn chưa có đơn hàng.","You have no orders yet.")}</p>`}</div>`;

  const handle = async event => {
    const btn = event.target.closest("button");
    if (!btn) return;
    const d = btn.dataset;
    try {
      if (d.order) await openCustomerOrder(+d.order);
      if (d.editAddress) await openEditAddress(+d.editAddress);
      if (d.action === "orders") dialog.close();
      if (d.cancelOrder && confirm(t("Hủy đơn hàng này?","Cancel this order?"))) {
        await api("cancel-order",{id:+d.cancelOrder});
        toast(t("Đã hủy đơn hàng.","Order cancelled."));
        await refresh();
      }
      if (d.receive && confirm(t("Bạn đã nhận đủ hàng của đơn #","Confirm receipt of order #")+orderCode(+d.receive)+"?")) {
        btn.disabled = true;
        await api("confirm-received",{id:+d.receive});
        toast(t("Đơn hàng đã hoàn tất.","Receipt confirmed. Order completed."));
        await refresh();
      }
      if (d.return) {
        history.replaceState(null,"","trang-ca-nhan.html#don-hang");
        location.assign("trang-ca-nhan.html?don=" + Number(d.return) + "#doi-tra");
      }
    } catch (error) {
      btn.disabled=false;
      openDialog(dialog,t("Không thực hiện được","Unable to proceed"),`<p role="alert">${esc(error.message)}</p>`);
    }
  };
  root.addEventListener("click",handle,{signal});
  dialog.addEventListener("click",handle,{signal});
}
