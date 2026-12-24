import { api } from "../../../dung-chung/js/core.js?v=29";
import { supportTable, openSupportThread, supportError } from "../../../dung-chung/js/support.js?v=29";

export default function renderSupport({ detail, dialog }) {
  detail.innerHTML = `<div class="panel-heading support-admin-heading">
      <h2>Yêu cầu hỗ trợ</h2>
      <label>Trạng thái
        <select id="support-filter">
          <option value="">Tất cả</option><option value="open">Chờ phản hồi</option>
          <option value="answered">Đã phản hồi</option><option value="closed">Đã đóng</option>
        </select>
      </label>
    </div><div class="support-admin-items"><p class="support-copy">Đang tải yêu cầu…</p></div>`;
  const items = detail.querySelector(".support-admin-items");
  const filter = detail.querySelector("#support-filter");
  let tickets = [];
  function render() {
    items.innerHTML = supportTable(tickets.filter(ticket => !filter.value || ticket.status === filter.value), true);
  }
  async function refreshList() {
    try {
      ({ tickets } = await api("support-list"));
      render();
    } catch (error) {
      supportError(items, error);
    }
  }
  filter.onchange = render;
  items.onclick = event => {
    const button = event.target.closest("[data-ticket]");
    if (button) openSupportThread(dialog, Number(button.dataset.ticket), true, refreshList);
  };
  refreshList();
}
