import { api, escapeText as esc, showDate, formatMoney, orderCode } from "../../dung-chung/js/core.js?v=29";

export async function returns({ root, signal, t, toast, refresh }) {
  const [{ orders }, { requests }] = await Promise.all([api("my-orders"), api("returns")]);
  const selected = Number(new URLSearchParams(location.search).get("don"));
  const excluded = new Set(requests.filter(r=>r.status!=="rejected").map(r=>+r.order_id));
  const eligible = orders.filter(o=>o.status==="completed" && !excluded.has(+o.id));
  const statuses = {
    pending:t("Chờ duyệt","Pending"), approved:t("Đã duyệt","Approved"),
    rejected:t("Từ chối","Declined"), resolved:t("Đã xử lý","Resolved")
  };
  const history = requests.map(r=>`<article class="profile-entry" id="case-${Number(r.order_id)}-${Number(r.id)}">
    <div class="profile-between"><h3>${r.kind==="return"?t("Trả hàng","Return"):t("Đổi hàng","Exchange")} · #${orderCode(r.order_id)}</h3>
    <span class="pill purple">${statuses[r.status]}</span></div>
    <small>${showDate(r.created_at)} · #${Number(r.id)}</small>
    <p>${esc(r.reason)}</p>
    ${r.reply ? `<p class="profile-note">${t("Cửa hàng","Store")} · ${esc(r.reply)}</p>` : ""}
    <a class="order-link" href="api.php?action=return-video&amp;id=${Number(r.id)}" target="_blank" rel="noopener">${t("Xem video đã gửi","View unboxing video")}</a>
  </article>`).join("");
  root.innerHTML = `<p class="profile-note">${t("Vui lòng quay video từ khi kiện hàng còn nguyên đến khi mở hộp và kiểm tra sản phẩm. Đính kèm video này khi yêu cầu đổi hoặc trả hàng.","Record the sealed package, opening and product inspection in one video. Attach the video to your request.")}</p>
    ${eligible.length ? `<form class="shop-form">
      <div class="profile-two">
        <label>${t("Đơn đã nhận","Delivered order")}<select name="order_id" required><option value="">${t("Chọn đơn hàng","Choose an order")}</option>
        ${eligible.map(o=>`<option value="${Number(o.id)}" ${+o.id===selected?"selected":""}>#${orderCode(o.id)} · ${formatMoney(o.total)}</option>`).join("")}
        </select></label>
        <label>${t("Loại yêu cầu","Request type")}<select name="kind"><option value="exchange">${t("Đổi hàng","Exchange")}</option><option value="return">${t("Trả hàng","Return")}</option></select></label>
      </div>
      <label>${t("Sản phẩm và lý do","Product and reason")}<textarea required name="reason" maxlength="2000" rows="4" placeholder="${t("Tên sản phẩm, số lượng và vấn đề gặp phải","Item, quantity and what happened")}"></textarea></label>
      <label>${t("Video khui hàng (bắt buộc)","Unboxing video (required)")}<input type="file" name="video" required accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"></label>
      <small>MP4, MOV, WebM · ${t("Tối đa 100 MB. Chỉ bạn và quản trị viên được xem.","Up to 100 MB. Visible only to you and administrators.")}</small>
      <video playsinline controls preload="metadata" hidden></video>
      <progress value="0" max="100" hidden></progress>
      <p role="status" class="profile-subtle" hidden></p><p class="form-message" role="alert"></p>
      <div><button type="submit" class="button button-purple">${t("Gửi yêu cầu","Submit request")}</button></div>
    </form>` : `<p class="empty">${t("Chưa có đơn hoàn tất đủ điều kiện gửi thêm yêu cầu.","No completed order is available for a new request.")} <a class="order-link" href="#don-hang">${t("Xem đơn hàng","My orders")}</a></p>`}
    <h2 class="profile-section-title">${t("Yêu cầu đã gửi","My requests")}</h2>
    <div class="profile-list">${history || `<p class="empty">${t("Chưa có yêu cầu nào.","No requests yet.")}</p>`}</div>`;
  if (signal.aborted) return;
  if (excluded.has(selected)) root.querySelector(`[id^="case-${selected}-"]`)?.scrollIntoView({block:"center"});
  const form = root.querySelector("form");
  if (!form) return;
  const fileInput = form.elements.video;
  const preview = form.querySelector("video");
  const progress = form.querySelector("progress");
  const status = form.querySelector('[role="status"]');
  const alert = form.querySelector('[role="alert"]');
  const submit = form.querySelector("button");
  let src;
  signal.addEventListener("abort",()=>{ if(src) URL.revokeObjectURL(src); });
  fileInput.onchange = () => {
    if (src) URL.revokeObjectURL(src);
    const file = fileInput.files[0];
    preview.hidden = true;
    alert.textContent = "";
    if (!file) return;
    if (!file.size || file.size>100*1024*1024) {
      fileInput.value="";
      alert.textContent=t("Chọn video có dung lượng tối đa 100 MB.","Choose a video up to 100 MB.");
      return;
    }
    src = URL.createObjectURL(file);
    preview.src=src;
    preview.hidden=false;
  };
  form.onsubmit = async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const file=fileInput.files[0];
    if (!file) return;
    const fields = Object.fromEntries(new FormData(form));
    delete fields.video;
    alert.textContent="";
    const controls = [...form.elements].filter(el=>"disabled" in el);
    controls.forEach(el=>el.disabled=true);
    progress.hidden=status.hidden=false;
    progress.value=0;
    status.textContent=t("Đang tải, vui lòng giữ trang này mở…","Uploading, keep this page open…");
    let stage="return-start";
    try {
      const { id,chunkSize }=await api("return-start",{...fields,size:file.size});
      if(!Number.isSafeInteger(chunkSize)||chunkSize<131072||chunkSize>1048576||!Number.isSafeInteger(id)||id<1) {
        throw new Error(t("Máy chủ trả thông tin phiên tải video không hợp lệ.","Invalid video upload session."));
      }
      stage="return-part";
      let done=false;
      for(let offset=0;offset<file.size;offset+=chunkSize) {
        if (signal.aborted) return;
        const data=new FormData();
        data.set("id",id);
        data.set("part",offset/chunkSize);
        data.set("video",file.slice(offset,offset+chunkSize),"part.bin");
        // Chỉ thử lại nếu bộ giới hạn trả về trước khi xử lý phần video.
        // Không tự gửi lại khi mạng lỗi hay phiên upload đã thay đổi.
        let result;
        for(let attempt=0;;attempt++) {
          try {result=await api("return-part",data);break;}
          catch(error) {
            if(!error.guardLimited||attempt>=4)throw error;
            status.textContent=t("Đợi giới hạn truy cập, sẽ tiếp tục sau ","Waiting for request limit, resuming in ")+error.retryAfter+"s";
            if(signal.aborted)return;
            await new Promise(resolve=>{
              const finish=()=>{clearTimeout(timer);signal.removeEventListener("abort",finish);resolve();};
              const timer=setTimeout(finish,(error.retryAfter+1)*1000);
              signal.addEventListener("abort",finish,{once:true});
            });
            if(signal.aborted)return;
          }
        }
        if(result.uploaded!==Math.min(file.size,offset+chunkSize))throw new Error(t("Máy chủ xác nhận dung lượng video không khớp.","Server upload size mismatch."));
        done=result.complete;
        progress.value=100*result.uploaded/file.size;
        status.textContent=t("Đang tải video","Uploading video")+" · "+Math.floor(progress.value)+"%";
      }
      if(!done) throw new Error(t("Chưa tải hết video.","Upload incomplete."));
      toast(t("Đã gửi yêu cầu đổi trả.","Request submitted."));
      await refresh();
    } catch(error) {
      alert.textContent=error.message + " ["+stage+"]" + (progress.value>0 ? t(" · Đã tải "+Math.floor(progress.value)+"%. Hãy gửi lại yêu cầu."," · Upload reached "+Math.floor(progress.value)+"%. Submit again.") : "");
      controls.forEach(el=>el.disabled=false);
      progress.hidden=status.hidden=true;
    }
  };
}
