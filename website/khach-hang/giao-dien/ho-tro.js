import { api, byId, connectForm, orderCode, user, escapeText } from "../../dung-chung/js/core.js?v=29";
import { supportCode, supportTable, supportError, openSupportThread } from "../../dung-chung/js/support.js?v=29";
import { readCart, updateCartBadge } from "../chuc-nang/luu-gio-hang.js?v=29";

export async function setupSupport() {
  const accountState = byId("support-auth-state");
  const form = byId("support-form");
  const history = byId("support-history");
  const items = byId("support-items");
  const dialog = byId("store-dialog");
  updateCartBadge(readCart());

  async function refreshList() {
    try {
      const { tickets } = await api("support-list&mine=1");
      items.innerHTML = supportTable(tickets, false);
    } catch (error) {
      supportError(items, error);
    }
  }

  try {
    await api("session");
  } catch (error) {
    supportError(accountState, error);
    return;
  }
  if (!user) {
    accountState.innerHTML = '<p class="support-copy">Đăng nhập để gửi yêu cầu và xem phản hồi.</p><a class="button button-purple" href="dang-nhap.html?tiep-tuc=ho-tro">Đăng nhập</a>';
    return;
  }
  if (["admin","staff"].includes(user.role)) {
    accountState.innerHTML = '<p class="support-copy">Tài khoản quản trị không sử dụng biểu mẫu gửi yêu cầu của khách hàng. Hãy vào trang quản lý để xem và phản hồi yêu cầu.</p><a class="button button-purple" href="quan-ly.html#ho-tro">Mở mục Hỗ trợ quản trị</a>';
    form.hidden = true;
    history.hidden = true;
    return;
  }
  accountState.textContent = "Gửi từ tài khoản " + user.name + ".";
  accountState.classList.add("support-copy");
  form.hidden = false;
  history.hidden = false;

  items.onclick = event => {
    const button = event.target.closest("[data-ticket]");
    if (button) openSupportThread(dialog, Number(button.dataset.ticket), false, refreshList);
  };
  let createdId;
  connectForm(form, async fields => {
    createdId = (await api("support-create", fields)).id;
  }, () => {
    form.reset();
    byId("support-notice").textContent = "Đã gửi yêu cầu #" + supportCode(createdId) + ".";
    refreshList();
    return openSupportThread(dialog, Number(createdId), false, refreshList);
  });

  await Promise.all([
    refreshList(),
    api("my-orders").then(({ orders }) => {
      for (const order of orders) {
        byId("support-order").add(new Option("#" + orderCode(order.id), String(order.id)));
      }
    }).catch(error => {
      const note = document.createElement("p");
      note.className = "support-copy";
      note.textContent = "Chưa tải được đơn hàng. " + error.message;
      byId("support-order").after(note);
    })
  ]);
}
