import { api,e,checked,submit } from "../marketing.js?v=29";
import { noticeBody } from "../../../dung-chung/js/noi-dung-thong-bao.js?v=29";
import { applyNoticeAppearance } from "../../../dung-chung/js/giao-dien-thong-bao.js?v=29";
export default async function showNotice({detail,signal}){
  let {notice,appearance}=await api("admin-notice");
  if(signal.aborted)return;
  function render(){
    detail.innerHTML=`<div class="marketing market-columns">
      <section class="panel marketing-panel">
        <div class="marketing-heading"><h2>Nội dung thông báo</h2><p>Khách vào trang chủ sẽ thấy cửa sổ này khi được bật.</p><a class="button button-outline" href="#giao-dien/thong-bao">Tùy chỉnh giao diện thông báo →</a></div>
        <form id="notice-editor" class="market-form">
          <label class="market-check"><input name="enabled" type="checkbox" ${checked(notice.enabled)}> Hiển thị trên trang chủ</label>
          <label>Tiêu đề<input name="title" required maxlength="100" value="${e(notice.title)}"></label>
          <label>Nội dung chung<textarea name="message" rows="5" maxlength="2400" placeholder="Lịch nghỉ, ưu đãi hoặc thông tin cửa hàng">${e(notice.message)}</textarea></label>
          <label>Tạm ẩn trong (phút)<input name="snooze" type="number" min="1" max="1440" required value="${notice.snooze}"></label>
          <div class="market-heading market-heading-inline"><h2>Thẻ thông tin</h2><button type="button" class="button" data-add-card>+ Thêm thẻ</button></div>
          <div data-card-list></div>
          <button type="submit" class="button button-purple">Lưu và áp dụng</button>
          <p data-feedback role="status" class="market-feedback"></p>
        </form>
      </section>
      <section class="panel marketing-panel notice-preview">
        <div class="marketing-heading"><h2>Xem trước</h2><p>Giao diện thích ứng theo kích thước màn hình.</p></div>
        <div class="home-notice-shell"><header class="home-notice-head"><span class="home-notice-symbol">✦</span><div><h2 data-preview-title></h2><small>Thông báo từ <span data-shop-name>code lỏ store</span></small></div></header>
          <div class="home-notice-content" data-preview-body></div>
          <footer class="home-notice-actions"><button type="button" tabindex="-1">Đóng</button><button type="button" tabindex="-1" data-snooze data-preview-delay></button></footer></div>
      </section></div>`;
    const form=detail.querySelector("#notice-editor"), list=form.querySelector("[data-card-list]");
    function addCard(row={title:"",text:""}){
      if(list.children.length>=12)return;
      const card=document.createElement("div");card.className="notice-card-editor";
      card.innerHTML=`<label>Tiêu đề thẻ<input data-title required maxlength="80" value="${e(row.title)}"></label><label>Nội dung thẻ<textarea data-text required rows="3" maxlength="420">${e(row.text)}</textarea></label><button type="button" class="market-delete">Bỏ thẻ</button>`;
      card.querySelector("button").onclick=()=>{card.remove();preview();};list.append(card);
    }
    function values(){return {enabled:form.elements.enabled.checked,title:form.elements.title.value,message:form.elements.message.value,snooze:form.elements.snooze.value,cards:[...list.children].map(c=>({title:c.querySelector("[data-title]").value,text:c.querySelector("[data-text]").value}))};}
    function preview(){const v=values();detail.querySelector("[data-preview-title]").textContent=v.title||"Thông báo cửa hàng";detail.querySelector("[data-preview-body]").innerHTML=noticeBody(v)||"<p>Chưa có nội dung.</p>";detail.querySelector("[data-preview-delay]").textContent="Tạm ẩn "+v.snooze+" phút";form.querySelector("[data-add-card]").disabled=list.children.length>=12;}
    applyNoticeAppearance(detail.querySelector(".home-notice-shell"),appearance);
    notice.cards.forEach(addCard);
    form.querySelector("[data-add-card]").onclick=()=>{addCard();preview();};
    form.oninput=preview;preview();
    form.onsubmit=event=>{event.preventDefault();submit(detail,signal,()=>api("admin-notice",values()),result=>{notice=result.notice;appearance=result.appearance;render();});};
  }
  render();
}
