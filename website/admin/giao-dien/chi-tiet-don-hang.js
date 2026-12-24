import { api, states, openDialog, connectForm, orderCode, escapeText } from "../../dung-chung/js/core.js?v=29";
import { orderDetails } from "../../dung-chung/js/orders.js?v=29";

export async function openOrder(id, dialog, refresh) {
  const { order } = await api("order&id=" + id);
  const next = states[order.status][2];
  const form = next.length ? `<form class="shop-form" data-state-form>
    <label>Trạng thái tiếp theo<select name="status">${next.map(status => `<option value="${status}">${states[status][0]}</option>`).join("")}</select></label>
    <p class="form-message" role="alert"></p><button class="button button-purple" type="submit">Cập nhật đơn</button>
  </form>` : "";
  const tracking=order.tracking||{};
  const trackingForm=["confirmed","shipping"].includes(order.status)?`<form class="shop-form f29-tracking-form" data-tracking-form><h3>Cập nhật vận đơn</h3><input type="hidden" name="revision" value="${Number(tracking.revision||0)}"><label>Đơn vị vận chuyển<input name="carrier" maxlength="80" required value="${escapeText(tracking.carrier||"")}"></label><label>Mã vận đơn<input name="tracking_code" maxlength="100" required value="${escapeText(tracking.tracking_code||"")}"></label><label>Dự kiến giao<input type="date" name="estimated_date" min="2000-01-01" max="2100-12-31" value="${escapeText(tracking.estimated_date||"")}"></label><p class="form-message" role="alert"></p><button type="submit" class="button button-purple">Lưu vận đơn</button></form>`:"";
  const body = openDialog(dialog, "#" + orderCode(order.id), `<div class="v26-receipt"><h3>Phiếu đơn hàng #${orderCode(order.id)}</h3>${orderDetails(order)}</div><button type="button" class="button button-outline" data-print-order>In phiếu đơn hàng</button>` + trackingForm + form);
  body.querySelector("[data-print-order]").onclick=()=>{
    document.body.classList.add("v26-print-order");
    try{window.print();}finally{document.body.classList.remove("v26-print-order");}
  };
  const tf=body.querySelector("[data-tracking-form]");
  if(tf)connectForm(tf,fields=>api("admin-tracking",{id,...fields}),()=>openOrder(id,dialog,refresh));
  if (next.length) {
    connectForm(
      body.querySelector("[data-state-form]"),
      fields => api("order-status", { id, ...fields }),
      async () => {
        await refresh();
        await openOrder(id, dialog, refresh);
      },
      fields => 'Bạn có chắc muốn chuyển đơn #' + orderCode(id) + ' sang trạng thái "' + states[fields.status][0] + '"?'
    );
  }
}
