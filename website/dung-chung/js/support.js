import { api, connectForm, openDialog, escapeText, showDate, orderCode } from "./core.js?v=29";

const supportCategories = {
  order: "Đơn hàng",
  product: "Sản phẩm",
  account: "Tài khoản",
  other: "Khác"
};

const supportStatuses = {
  open: ["Chờ phản hồi", "amber"],
  answered: ["Đã phản hồi", "green"],
  closed: ["Đã đóng", "purple"]
};

function supportCode(id) {
  return "HT-" + String(id).padStart(4, "0");
}

function supportBadge(status, t = vi => vi) {
  const [label, color] = supportStatuses[status];
  const translations = {open:"Pending", answered:"Answered", closed:"Closed"};
  return `<span class="pill ${color}">${t(label,translations[status])}</span>`;
}

function supportTable(tickets, admin) {
  if (!tickets.length) return '<p class="empty">Chưa có yêu cầu hỗ trợ phù hợp.</p>';
  return `<div class="table-wrap"><table class="support-table" aria-label="Yêu cầu hỗ trợ">
    <thead><tr><th scope="col">Mã yêu cầu</th><th scope="col">Tiêu đề</th>${admin ? '<th scope="col">Khách hàng</th>' : ""}
      <th scope="col">Trạng thái</th><th scope="col">Cập nhật</th></tr></thead>
    <tbody>${tickets.map(ticket => `<tr>
      <td><button type="button" class="order-link" data-ticket="${Number(ticket.id)}">#${supportCode(ticket.id)}</button></td>
      <td class="support-subject"><strong data-no-i18n>${escapeText(ticket.subject)}</strong><small>${supportCategories[ticket.category]}</small></td>
      ${admin ? `<td data-no-i18n>${escapeText(ticket.customer)}</td>` : ""}
      <td>${supportBadge(ticket.status)}</td><td>${showDate(ticket.updated_at)}</td>
    </tr>`).join("")}</tbody>
  </table></div>`;
}

function supportError(target, error) {
  target.innerHTML = `<p class="form-message" role="alert">${escapeText(error.message)}</p>`;
}

let supportThreadRequest = 0;

async function openSupportThread(dialog, id, admin, refreshList, t = vi => vi) {
  const topics = {order:"Orders", product:"Products", account:"Account", other:"Other"};
  const request = ++supportThreadRequest;
  const body = openDialog(dialog, "#" + supportCode(id), `<p class="support-copy">${t("Đang tải trao đổi…","Loading conversation…")}</p>`);
  try {
    const { ticket } = await api("support-detail&id=" + id);
    if (!dialog.open || request !== supportThreadRequest) return;
    const closed = ticket.status === "closed";
    const order = ticket.order_id ? " · #" + orderCode(ticket.order_id) : "";
    const intro = `<p class="support-thread-subject" data-no-i18n>${escapeText(ticket.subject)}</p>
      <p class="support-thread-meta">${t(supportCategories[ticket.category],topics[ticket.category])}${order} ${supportBadge(ticket.status,t)}</p>`;
    const messages = `<ol class="support-messages">${ticket.messages.map(message => `
      <li class="support-message ${message.author_type === "admin" ? "staff-message" : ""}">
        <div><strong>${message.author_type === "admin" ? '<span data-shop-name>code lỏ store</span>' : escapeText(message.author)}</strong>
          <small>${showDate(message.created_at)}</small></div>
        <p data-no-i18n>${escapeText(message.message)}</p>
      </li>`).join("")}</ol>`;
    const reply = closed ? `<p class="support-copy">${t("Yêu cầu này đã đóng.","This ticket is closed.")}</p>` : `<form class="shop-form support-reply">
      <label>${admin ? "Phản hồi khách hàng" : t("Gửi thêm thông tin","Add a message")}<textarea name="message" maxlength="2500" required></textarea></label>
      <p class="form-message" role="alert"></p>
      <button type="submit" class="button button-purple">${admin ? "Gửi phản hồi" : t("Gửi nội dung","Send message")}</button>
    </form>`;
    const action = admin ? `<div class="support-status-controls"><button type="button" class="text-button" data-support-status="${closed ? "open" : "closed"}">${closed ? "Mở lại yêu cầu" : "Đóng yêu cầu"}</button>
      <p class="form-message" role="alert"></p></div>` : "";
    body.innerHTML = intro + messages + reply + action;

    function onUpdated() {
      refreshList();
      return openSupportThread(dialog, id, admin, refreshList, t);
    }

    const form = body.querySelector(".support-reply");
    if (form) {
      connectForm(form, fields => api("support-reply", { id, ...fields }), onUpdated);
    }
    const button = body.querySelector("[data-support-status]");
    if (button) button.onclick = async () => {
      const nextStatus = button.dataset.supportStatus;
      const actionLabel = nextStatus === "closed" ? "đóng" : "mở lại";
      if (!confirm("Bạn có chắc muốn " + actionLabel + " yêu cầu #" + supportCode(id) + "?")) return;
      const message = body.querySelector(".support-status-controls .form-message");
      message.textContent = "";
      button.disabled = true;
      try {
        await api("support-status", { id, status: nextStatus });
        await onUpdated();
      } catch (error) {
        message.textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
  } catch (error) {
    if (dialog.open && request === supportThreadRequest) supportError(body, error);
  }
}


export { supportCode, supportTable, supportError, openSupportThread };
