import { api, escapeText as esc, orderCode, connectForm, showDate } from "../../dung-chung/js/core.js?v=29";
import { openSupportThread } from "../../dung-chung/js/support.js?v=29";

export async function support({ root, t, dialog, toast }) {
  const { orders } = await api("my-orders");
  root.innerHTML=`<form class="shop-form">
    <div class="profile-two">
    <label>${t("Chủ đề","Topic")}<select name="category">
      <option value="order">${t("Đơn hàng","Orders")}</option>
      <option value="product">${t("Sản phẩm","Products")}</option>
      <option value="account">${t("Tài khoản","Account")}</option>
      <option value="other">${t("Khác","Other")}</option>
    </select></label>
    <label>${t("Đơn hàng liên quan","Related order")}<select name="order_id"><option value="">${t("Không chọn đơn","None")}</option>
      ${orders.map(o=>`<option value="${Number(o.id)}">#${orderCode(o.id)}</option>`).join("")}</select></label>
    </div>
    <label>${t("Tiêu đề","Subject")}<input name="subject" maxlength="140" required></label>
    <label>${t("Nội dung","Message")}<textarea name="message" rows="4" maxlength="2500" required></textarea></label>
    <p class="form-message" role="alert"></p>
    <div><button class="button button-purple" type="submit">${t("Tạo phiếu hỗ trợ","Create ticket")}</button></div>
  </form>
  <h2 class="profile-section-title">${t("Phiếu của tôi","My tickets")}</h2><div class="profile-list"></div>`;
  const form=root.querySelector("form");
  const list=root.querySelector(".profile-list");
  const status={open:t("Chờ phản hồi","Pending"),answered:t("Đã phản hồi","Answered"),closed:t("Đã đóng","Closed")};
  async function listTickets() {
    try {
      const { tickets }=await api("support-list&mine=1");
      list.innerHTML=tickets.map(ticket=>`<article class="profile-entry">
        <div class="profile-between"><button type="button" class="order-link" data-ticket="${Number(ticket.id)}">#HT-${String(ticket.id).padStart(4,"0")} · ${esc(ticket.subject)}</button>
        <span class="pill purple">${status[ticket.status]}</span></div>
        <small>${showDate(ticket.updated_at)}</small>
      </article>`).join("") || `<p class="empty">${t("Chưa có phiếu hỗ trợ.","No tickets yet.")}</p>`;
    } catch(error) { list.textContent=error.message; }
  }
  list.onclick=event=>{
    const btn=event.target.closest("[data-ticket]");
    if(btn) openSupportThread(dialog,+btn.dataset.ticket,false,listTickets,t);
  };
  connectForm(form,fields=>api("support-create",fields),async()=>{
    form.reset();toast(t("Đã gửi phiếu hỗ trợ.","Ticket submitted."));await listTickets();
  });
  await listTickets();
}
