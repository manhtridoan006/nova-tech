import {api,escapeText as e} from "../../../dung-chung/js/core.js?v=29";
const size=n=>{n=Number(n)||0;return n>=1073741824?(n/1073741824).toFixed(2)+" GB":n>=1048576?(n/1048576).toFixed(1)+" MB":n>=1024?(n/1024).toFixed(1)+" KB":n+" B";};
const date=n=>new Date(n*1000).toLocaleString("vi-VN");
const types={image:"Ảnh",video:"Video",audio:"Nhạc"};
const url=p=>p.split("/").map(encodeURIComponent).join("/");
export default async function renderSystem({detail,signal}){
  let tab="overview",page=1,kind="all",q="",busy=false,seq=0,data,selected=new Set();
  detail.innerHTML=`<div class="sys25"><section class="panel sys-head"><div><h2>Quản lý hệ thống</h2><p>Sao lưu website, kiểm tra dữ liệu và quản lý tệp từ một nơi.</p></div><button class="button button-purple" data-refresh type="button">Làm mới</button></section>
  <nav class="sys-tabs" aria-label="Quản lý hệ thống"><button data-tab="overview" type="button">Tổng quan</button><button data-tab="backup" type="button">Sao lưu & phục hồi</button><button data-tab="media" type="button">Thư viện tệp</button><button data-tab="integrity" type="button">Kiểm tra dữ liệu</button></nav>
  <p class="sys-message" role="status" aria-live="polite"></p><div data-view></div></div>`;
  const root=detail.querySelector(".sys25"),view=root.querySelector("[data-view]"),msg=root.querySelector(".sys-message");
  const say=(s,bad=false)=>{msg.textContent=s;msg.classList.toggle("error",bad);};
  const metric=(label,value,sub="")=>`<article class="panel sys-metric"><small>${e(label)}</small><strong>${e(value)}</strong>${sub?`<span>${e(sub)}</span>`:""}</article>`;
  function draw(){
    if(signal.aborted||!data)return;
    root.querySelectorAll("[data-tab]").forEach(b=>{b.classList.toggle("active",b.dataset.tab===tab);b.setAttribute("aria-pressed",String(b.dataset.tab===tab));});
    const issues=data.integrity.reduce((s,x)=>s+x.count,0);
    if(tab==="overview"){
      view.innerHTML=`<div class="sys-metrics">${metric("Kết nối MySQL","Hoạt động",data.db_ms+" ms · "+data.db_tables+" bảng")}${metric("Database",size(data.db_bytes),"Ước tính dữ liệu + chỉ mục")}${metric("Tệp đa phương tiện",size(data.media_bytes),Object.values(data.media_counts).reduce((a,b)=>a+b,0)+" tệp")}${metric("Sao lưu",data.storage.backups.length+" bản",data.storage.available?"Bộ nhớ riêng sẵn sàng":"Chưa sẵn sàng")}</div>
      <div class="sys-split"><section class="panel sys-card"><h3>Tình trạng hệ thống</h3><dl><div><dt>PHP</dt><dd>${e(data.php)}</dd></div><div><dt>Database</dt><dd>${e(data.database)}</dd></div><div><dt>Dung lượng trống</dt><dd>${data.storage.free===null?"Chưa xác định":size(data.storage.free)}</dd></div><div><dt>Thao tác quản trị lỗi (24 giờ)</dt><dd>${data.audit_errors_24h}</dd></div><div><dt>Kiểm tra dữ liệu</dt><dd class="${issues?"sys-warn":"sys-ok"}">${issues?issues+" vấn đề cần xem":"Không phát hiện lỗi trong các kiểm tra"}</dd></div></dl><button class="button" data-go="integrity">Chi tiết kiểm tra</button></section>
      <section class="panel sys-card"><h3>Sao lưu gần nhất</h3>${data.storage.backups.length?`<p class="sys-large">${e(date(data.storage.backups[0].created))}</p><p>${size(data.storage.backups[0].size)}</p>`:"<p>Chưa có bản sao lưu.</p>"}<button class="button button-purple" data-go="backup">Quản lý sao lưu</button><p class="sys-muted">Cập nhật: ${e(new Date(data.now).toLocaleString("vi-VN"))}</p></section></div>`;
    }else if(tab==="backup"){
      const storage=data.storage,policy=storage.policy,rows=storage.backups,locked=rows.filter(b=>b.protected).length;
      const available=new Set(rows.filter(b=>!b.protected).map(b=>b.id));
      selected=new Set([...selected].filter(id=>available.has(id)));
      const fmt=n=>n===null||n===undefined?"Chưa xác định":size(n);
      const used=storage.total>0&&storage.free!==null?Math.max(0,Math.min(100,100*(1-storage.free/storage.total))):null;
      view.innerHTML=`<div class="sys-metrics">${metric("Bản sao lưu",rows.length+" bản",locked+" bản được khóa")}${metric("Dung lượng sao lưu",fmt(storage.backup_bytes),"Tổng dung lượng các ZIP")}${metric("Ổ đĩa còn trống",fmt(storage.free),"Ổ chứa bản sao lưu")}${metric("Dung lượng ổ đĩa",fmt(storage.total),used===null?"Chưa xác định":used.toFixed(1)+"% đã sử dụng")}</div>
      ${storage.low_space?'<div class="sys-alert" role="alert"><strong>⚠ Dung lượng ổ đĩa thấp</strong><p>Còn dưới 1 GB hoặc 10% dung lượng. Hãy tải bản quan trọng về và giải phóng ổ đĩa trước khi sao lưu.</p></div>':""}
      <section class="panel sys-card"><div class="sys-line"><div><h3>Sao lưu toàn bộ</h3><p>Database SQL, mã nguồn, cấu hình và assets. Giới hạn dữ liệu mỗi bản: ${size(data.limit_bytes)}.</p></div><button type="button" class="button button-purple" data-create ${!storage.available||busy?"disabled":""}>Tạo bản sao lưu</button></div><p class="sys-muted">Bật bảo trì và dừng cập nhật dữ liệu trước khi sao lưu để đồng bộ SQL với tệp. ZIP có dữ liệu riêng tư, chỉ lưu ở nơi an toàn.</p>${!storage.available?"<p class='sys-warn'>Không truy cập được kho sao lưu hoặc cấu hình. Kiểm tra PHP, SQL và quyền ghi thư mục ngoài web root.</p>":""}</section>
      ${policy?`<section class="panel sys-card"><h3>Chính sách lưu trữ tự động</h3><p>${data.automatic_enabled?"Tác vụ CLI được cho phép":"Đã tắt tác vụ CLI"} · Cần cài lịch Task Scheduler hoặc cron.</p><form data-policy class="sys-policy"><label>Số bản không khóa giữ lại<input name="keep" type="number" required min="1" max="999" value="${policy.keep}"></label><label>Số ngày giữ lại (0 = không giới hạn)<input name="days" type="number" required min="0" max="3650" value="${policy.days}"></label><label class="sys-policy-check"><input type="checkbox" name="manual" ${policy.include_manual?"checked":""}> Cho phép tự dọn cả bản thủ công</label><button type="submit" class="button button-purple" ${busy?"disabled":""}>Lưu chính sách</button></form><p class="sys-muted">Sau khi một bản tự động mới được tạo thành công, hệ thống dọn bản vượt số lượng hoặc quá hạn. Không dọn bản đang khóa, luôn giữ bản mới vừa tạo. Mặc định chỉ áp dụng với bản tự động.</p></section>`:""}
      <section class="panel sys-card"><div class="sys-line"><div><h3>Lịch sử sao lưu</h3><p class="sys-muted">Tải ZIP về nơi an toàn trước khi xóa. Xóa khỏi kho không thể hoàn tác tại đây.</p></div><button class="button sys-danger" type="button" data-delete-selected disabled>Xóa đã chọn (0)</button></div>
      <div class="sys-table-wrap"><table class="sys-table sys-backup-table"><thead><tr><th><input type="checkbox" data-select-all aria-label="Chọn tối đa 100 bản không khóa" ${busy||!available.size?"disabled":""}></th><th>Thời gian</th><th>Loại / trạng thái</th><th>Dung lượng</th><th>Thao tác</th></tr></thead><tbody>${rows.map(b=>`<tr><td><input type="checkbox" data-select="${e(b.id)}" aria-label="Chọn bản ${e(date(b.created))}" ${b.protected||busy?"disabled":""} ${selected.has(b.id)?"checked":""}></td><td>${e(date(b.created))}<small class="sys-backup-id" title="${e(b.id)}">${e(b.id)}</small></td><td>${b.type==="auto"?"Tự động":"Thủ công"}<br><span class="${b.protected?"sys-badge-locked":"sys-muted"}">${b.protected?"🔒 Đã khóa":"Không khóa"}</span></td><td>${size(b.size)}</td><td><div class="sys-backup-actions"><a class="button button-outline" href="api.php?action=admin-system-download&amp;id=${encodeURIComponent(b.id)}" download>Tải ZIP</a><button type="button" class="button button-outline" data-protect="${e(b.id)}" data-protected="${b.protected}" ${busy?"disabled":""}>${b.protected?"Mở khóa":"Khóa"}</button><button type="button" class="button sys-danger" data-delete="${e(b.id)}" ${b.protected||busy?"disabled":""}>Xóa</button></div></td></tr>`).join("")||'<tr><td colspan="5">Chưa có bản sao lưu.</td></tr>'}</tbody></table></div></section>
      <section class="panel sys-card"><h3>Phục hồi</h3><p>Tải ZIP về, kiểm tra SHA-256 bằng công cụ CLI, giải nén vào thư mục mới rồi import database.sql vào database trống. Không ghi đè website đang chạy từ trình duyệt.</p></section>`;
      updateSelection();
    }else if(tab==="media"){
      view.innerHTML=`<div class="sys-metrics">${metric("Ảnh",data.media_counts.image)}${metric("Video",data.media_counts.video)}${metric("Nhạc",data.media_counts.audio)}${metric("Dung lượng",size(data.media_bytes))}</div>
      <section class="panel sys-card"><div class="sys-line"><h3>Thư viện tài nguyên</h3><div class="sys-links"><a href="#san-pham">Thêm ảnh sản phẩm</a><a href="#giao-dien/banner">Banner</a><a href="#nhac">Tải nhạc</a></div></div><form data-filter class="sys-filter"><input name="q" placeholder="Tìm tên tệp..." maxlength="100" value="${e(q)}" aria-label="Tìm tệp"><select name="kind" aria-label="Loại tệp">${Object.entries({all:"Tất cả",...types}).map(([k,v])=>`<option value="${k}" ${kind===k?"selected":""}>${v}</option>`).join("")}</select><button class="button button-purple">Tìm</button></form>
      <div class="sys-files">${data.media.map(f=>`<article class="sys-file"><div class="sys-thumb">${f.type==="image"?`<img loading="lazy" alt="" src="${e(url(f.path))}">`:`<span>${f.type==="audio"?"♫":"▶"}<small>${types[f.type]}</small></span>`}</div><div><strong title="${e(f.path)}">${e(f.path.split("/").pop())}</strong><small>${size(f.size)} · ${types[f.type]}</small><small class="${f.referenced?"sys-ok":"sys-muted"}">${f.referenced?"Có tham chiếu cấu hình":"Chưa thấy tham chiếu đã kiểm tra"}</small><div class="sys-links"><a href="${e(url(f.path))}" target="_blank" rel="noopener">Mở</a><a href="${e(url(f.path))}" download>Tải</a></div></div></article>`).join("")||"<p>Không tìm thấy tệp.</p>"}</div>
      <div class="sys-pager"><button class="button" data-prev ${data.page<=1?"disabled":""}>Trước</button><span>Trang ${data.page}/${data.pages} · ${data.media_total} tệp</span><button class="button" data-next ${data.page>=data.pages?"disabled":""}>Sau</button></div><p class="sys-muted">Không tự động xóa tệp: có thể vẫn được CSS hoặc chức năng khác sử dụng. Ảnh/video lưu trong SQL được tính riêng bên dưới.</p></section>
      <section class="panel sys-card"><h3>Dữ liệu đa phương tiện trong SQL</h3><dl>${data.blobs.map(b=>`<div><dt>${e(b.label)}</dt><dd>${b.count} · ${size(b.bytes)}</dd></div>`).join("")||"<p>Chưa có dữ liệu.</p>"}</dl></section>`;
    }else{
      view.innerHTML=`<section class="panel sys-card"><div class="sys-line"><h3>Kiểm tra tính toàn vẹn</h3><button data-refresh class="button" type="button">Kiểm tra lại</button></div><div class="sys-checks">${data.integrity.map(x=>`<div><span>${e(x.label)}</span><b class="${x.count?"sys-warn":"sys-ok"}">${x.count?x.count+" vấn đề":"Đạt"}</b></div>`).join("")}</div><p class="sys-muted">Chỉ đọc dữ liệu; không tự tạo đơn hàng, thay đổi giá hoặc xóa bản ghi.</p></section>${data.missing_media.length?`<section class="panel sys-card"><h3>Tệp bị thiếu (tối đa 100)</h3><ul>${data.missing_media.map(p=>`<li>${e(p)}</li>`).join("")}</ul><p>Khôi phục các tệp này từ thư mục assets của bản sao lưu.</p></section>`:""}`;
    }
  }
  function updateSelection(){
    const btn=view.querySelector("[data-delete-selected]"),all=view.querySelector("[data-select-all]");
    if(!btn||!all)return;
    const boxes=[...view.querySelectorAll("[data-select]:not(:disabled)")];
    for(const b of boxes)b.checked=selected.has(b.dataset.select);
    all.checked=boxes.length>0&&boxes.every(b=>b.checked);
    all.indeterminate=selected.size>0&&!all.checked;
    btn.disabled=busy||selected.size===0;btn.textContent="Xóa đã chọn ("+selected.size+")";
  }
  async function mutate(payload,success){
    if(busy||signal.aborted)return;busy=true;draw();say("Đang xử lý…");
    try{const r=await api("admin-system",payload);if(signal.aborted)return;
      selected.clear();const loaded=await load();
      if(!signal.aborted&&loaded)say(typeof success==="function"?success(r):success,Boolean(r.failed?.length));
    }catch(err){if(!signal.aborted)say(err.message,true);}
    finally{busy=false;if(!signal.aborted)draw();}
  }
  function deleteBackups(ids){
    if(busy||!ids.length)return;
    if(!confirm("Xóa vĩnh viễn "+ids.length+" bản sao lưu? Không ảnh hưởng database đang chạy nhưng sẽ mất điểm phục hồi này. Hãy tải bản quan trọng về trước."))return;
    return mutate({op:"backup-delete",ids,confirm:true},r=>"Đã xóa "+r.deleted.length+" bản."+(r.failed.length?" Không xóa được "+r.failed.length+" bản.":""));
  }
  root.addEventListener("change",event=>{
    const input=event.target;
    if(input.hasAttribute("data-select-all")){
      selected.clear();if(input.checked){const choices=[...view.querySelectorAll("[data-select]:not(:disabled)")];choices.slice(0,100).forEach(b=>selected.add(b.dataset.select));if(choices.length>100)say("Mỗi lượt chỉ được chọn tối đa 100 bản.");}updateSelection();
    }else if(input.hasAttribute("data-select")){
      const id=input.dataset.select;if(!input.checked)selected.delete(id);else if(selected.size<100)selected.add(id);else say("Mỗi lượt chỉ được chọn tối đa 100 bản.",true);updateSelection();
    }
  });
  async function load(){
    const id=++seq;say("Đang kiểm tra hệ thống…");
    try{const r=await api("admin-system&page="+page+"&kind="+encodeURIComponent(kind)+"&q="+encodeURIComponent(q));if(signal.aborted||id!==seq)return;data=r;page=data.page;draw();say("");return true;}
    catch(err){if(!signal.aborted&&id===seq)say(err.message,true);return false;}
  }
  root.addEventListener("click",async event=>{
    const b=event.target.closest("button");if(!b||signal.aborted)return;
    if(b.hasAttribute("data-delete-selected")){await deleteBackups([...selected]);return;}
    if(b.dataset.delete){await deleteBackups([b.dataset.delete]);return;}
    if(b.dataset.protect){const protect=b.dataset.protected!=="true";if(!protect&&!confirm("Mở khóa bản sao lưu này? Sau đó bản có thể bị xóa hoặc tự dọn theo chính sách."))return;await mutate({op:"backup-protect",id:b.dataset.protect,protected:protect},protect?"Đã khóa bản sao lưu.":"Đã mở khóa.");return;}
    if(b.hasAttribute("data-create")){
      if(busy||!confirm("Tạo bản sao lưu đầy đủ? Có thể mất vài phút. Nên bật bảo trì trước."))return;
      busy=true;b.disabled=true;say("Đang tạo sao lưu. Vui lòng không đóng trang…");
      try{await api("admin-system",{op:"backup"});if(!signal.aborted&&await load())say("Đã tạo bản sao lưu.");}
      catch(err){if(!signal.aborted)say(err.message,true);}finally{busy=false;if(!signal.aborted)draw();}
      return;
    }
    if(b.dataset.tab||b.dataset.go){tab=b.dataset.tab||b.dataset.go;draw();return;}
    if(b.hasAttribute("data-refresh")){await load();return;}
    if(b.hasAttribute("data-prev")||b.hasAttribute("data-next")){page+=b.hasAttribute("data-prev")?-1:1;await load();}
  });
  root.addEventListener("submit",async event=>{if(event.target.matches("[data-policy]")){
    event.preventDefault();if(busy)return;const f=new FormData(event.target),manual=f.has("manual");
    if(!confirm("Lưu chính sách? Bản không khóa vượt giới hạn số lượng hoặc số ngày sẽ bị xóa sau lần sao lưu tự động thành công tiếp theo"+(manual?", kể cả bản thủ công":"")+"."))return;
    await mutate({op:"backup-policy",keep:Number(f.get("keep")),days:Number(f.get("days")),include_manual:manual,confirm:true},"Đã lưu chính sách.");return;
  }if(!event.target.matches("[data-filter]"))return;event.preventDefault();const f=new FormData(event.target);q=String(f.get("q")||"").trim();kind=String(f.get("kind")||"all");page=1;await load();});
  await load();
}
