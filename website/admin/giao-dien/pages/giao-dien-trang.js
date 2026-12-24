import { api, escapeText as e, showIcons } from "../../../dung-chung/js/core.js?v=29";
import { applyPageAppearance, notifyAppearanceChange } from "../../../dung-chung/js/giao-dien-trang.js?v=29";

const clone=value=>JSON.parse(JSON.stringify(value));
const fields={
  login:[
    ["title","Tiêu đề form đăng nhập",100],
    ["description","Lời chào",400,true,true],
    ["hero_title","Tiêu đề khu vực giới thiệu",160,true],
    ["benefit_one","Lợi ích dòng 1",180,false,true],
    ["benefit_two","Lợi ích dòng 2",180,false,true]
  ],
  support:[
    ["title","Tiêu đề đầu trang",100],
    ["description","Mô tả đầu trang",400,true,true],
    ["faq_title","Tiêu đề khu vực câu hỏi",100],
    ["form_title","Tiêu đề khu vực gửi yêu cầu",100],
    ["form_description","Mô tả khu vực gửi yêu cầu",300,true,true]
  ]
};
const layouts={
  login:[["left","Ảnh bên trái"],["right","Ảnh bên phải"],["center","Form ở giữa"]],
  support:[["faq-first","Câu hỏi bên trái"],["form-first","Gửi yêu cầu bên trái"],["stacked","Một cột dọc"]]
};
const colors=[["color_start","Màu nền đầu"],["color_end","Màu nền cuối"],["accent","Màu nút / liên kết"]];
const presets=[
  ["Tím","#250c49","#5532aa","#6833eb"],
  ["Xanh dương","#0a265b","#1365a8","#1463d9"],
  ["Xanh ngọc","#073c40","#0f766e","#087e79"],
  ["Tối","#111827","#334155","#475569"]
];

function field([key,label,max,multiline,optional],value) {
  const attrs=`name="${key}" maxlength="${max}" ${optional?"":"required"}`;
  return `<label class="appearance-field">${label}${multiline
    ?`<textarea ${attrs} rows="2">${e(value??"")}</textarea>`
    :`<input ${attrs} value="${e(value??"")}">`}</label>`;
}
function faqRows(faq){
  return faq.map((row,i)=>`<article class="appearance-faq-row" data-faq-row>
      <div class="appearance-faq-head"><strong>Câu hỏi ${i+1}</strong>
        <div class="appearance-mini-actions">
          <button type="button" data-faq-op="up" data-index="${i}" ${i===0?"disabled":""} aria-label="Đưa câu hỏi lên">↑</button>
          <button type="button" data-faq-op="down" data-index="${i}" ${i===faq.length-1?"disabled":""} aria-label="Đưa câu hỏi xuống">↓</button>
          <button type="button" data-faq-op="delete" data-index="${i}" class="appearance-remove">Xóa</button>
        </div></div>
      <label class="appearance-field">Câu hỏi<input data-question maxlength="160" required value="${e(row.question)}"></label>
      <label class="appearance-field">Câu trả lời<textarea data-answer maxlength="800" required rows="3">${e(row.answer)}</textarea></label>
    </article>`).join("") || '<p class="appearance-muted">Chưa có câu hỏi. Bấm Thêm câu hỏi để tạo mới.</p>';
}
function mockField(label,placeholder) {
  return `<div class="appearance-mock-field"><small>${label}</small><span>${placeholder}</span></div>`;
}
function previewMarkup(kind,guest=true) {
  if(kind==="login")return `<div class="appearance-preview-page auth-page" data-page-appearance="login">
    <div class="auth-card">
      <aside class="auth-aside"><img data-appearance-image src="assets/account-hero.webp" alt="">
        <div class="auth-aside-copy">
          <span class="account-pill">THÀNH VIÊN <span data-shop-name>code lỏ store</span></span>
          <h2 data-appearance="hero_title"></h2>
          <ul><li><i data-icon="check"></i><span data-appearance="benefit_one"></span></li><li><i data-icon="check"></i><span data-appearance="benefit_two"></span></li></ul>
        </div>
      </aside>
      <div class="auth-side">
        <div class="auth-panel">
          <p class="eyebrow">Tài khoản khách hàng</p><h1 data-appearance="title"></h1>
          <p class="auth-description" data-appearance="description"></p>
          ${mockField("Email","ban@example.com")}${mockField("Mật khẩu","••••••••")}
          <div class="auth-form"><span class="text-button appearance-demo-forgot">Quên mật khẩu?</span><span class="button appearance-demo-button">Đăng nhập</span></div>
          <p class="auth-switch">Chưa có tài khoản? <a aria-disabled="true">Tạo tài khoản</a></p>
        </div>
      </div>
    </div></div>`;
  return `<div class="appearance-preview-page support-page" data-page-appearance="support">
    <section class="support-hero">
      <div><p class="eyebrow" data-shop-name>code lỏ store</p><h1 data-appearance="title"></h1><p data-appearance="description"></p></div>
      <div class="support-hero-icon"><i data-icon="headphones"></i><img data-appearance-image alt="" hidden></div>
    </section>
    <div class="support-grid">
      <section class="panel support-card" data-appearance-faq><h2 data-appearance="faq_title"></h2></section>
      <section class="panel support-card" data-appearance-form><h2 data-appearance="form_title"></h2>
      <p class="support-copy" data-appearance="form_description"></p>
      ${guest?'<p class="support-copy">Đăng nhập để gửi yêu cầu và xem phản hồi.</p><span class="button appearance-demo-button">Đăng nhập</span>':`
      ${mockField("Chủ đề","Đơn hàng")}${mockField("Đơn liên quan","Không chọn đơn")}${mockField("Tiêu đề","Cần đổi địa chỉ nhận hàng")}${mockField("Nội dung","Mô tả yêu cầu của bạn")}<span class="button appearance-demo-button">Gửi yêu cầu</span>`}
      </section>
    </div></div>`;
}

export default async function showAppearance({detail,signal,initialPage="login"}) {
  detail.innerHTML='<p class="empty">Đang tải cấu hình giao diện…</p>';
  const {appearances,defaults}=await api("admin-appearance");
  if(signal.aborted)return;
  const state=Object.fromEntries(["login","support"].map(key=>[key,{
    saved:clone(appearances[key]),draft:clone(appearances[key].settings),imageMode:"keep",file:null,objectUrl:null
  }]));
  let active="login",mobile=false,guest=true,saving=false;
  detail.innerHTML=`<div class="appearance-manager">
    <div class="appearance-tabs" aria-label="Chọn trang">
      <button type="button" data-appearance-tab="login" aria-pressed="true"><i data-icon="lock"></i>Đăng nhập / Đăng ký</button>
      <button type="button" data-appearance-tab="support" aria-pressed="false"><i data-icon="headphones"></i>Hỗ trợ khách hàng</button>
    </div>
    <div class="appearance-columns">
      <section class="appearance-editor" data-appearance-editor></section>
      <aside class="appearance-preview">
        <div class="appearance-preview-head"><div><h2>Xem trước</h2><p>Thay đổi hiển thị tại đây trước khi lưu.</p></div>
          <div class="appearance-view-modes" aria-label="Kích thước xem trước">
            <button type="button" data-size="desktop" aria-pressed="true">Máy tính</button>
            <button type="button" data-size="mobile" aria-pressed="false">Điện thoại</button>
          </div></div>
        <label class="appearance-preview-audience" hidden>Trạng thái tài khoản<select><option value="guest">Chưa đăng nhập</option><option value="signed">Đã đăng nhập</option></select></label>
        <div class="appearance-screen" data-preview-size="desktop"><div class="appearance-browser"><span></span><span></span><span></span><span data-preview-address>Đăng nhập</span></div><div data-appearance-preview></div></div>
        <a class="text-button" data-open-live href="dang-nhap.html" target="_blank" rel="noopener">Mở trang thật ↗</a><p class="appearance-muted" data-login-hint>Để kiểm tra trang đăng nhập, mở trong cửa sổ ẩn danh (Admin đã đăng nhập sẽ được chuyển về cửa hàng).</p>
      </aside>
    </div>
  </div>`;
  showIcons(detail);
  const editor=detail.querySelector("[data-appearance-editor]");
  const preview=detail.querySelector("[data-appearance-preview]");
  const audience=detail.querySelector(".appearance-preview-audience");
  let form,status;
  const releaseFile=s=>{
    if(s.objectUrl)URL.revokeObjectURL(s.objectUrl);
    s.objectUrl=null;s.file=null;
  };
  const imageFor=s=>s.imageMode==="upload"?s.objectUrl:s.imageMode==="remove"?defaults[active].image_url:s.saved.image_url;
  const current=()=>state[active];
  function collect() {
    if(!form)return;
    const s=current();
    const copy={...s.draft};
    for(const key of ["layout",...colors.map(x=>x[0]),...fields[active].map(x=>x[0])])copy[key]=form.elements.namedItem(key).value;
    if(active==="support")copy.faq=[...form.querySelectorAll("[data-faq-row]")].map(row=>({
      question:row.querySelector("[data-question]").value,
      answer:row.querySelector("[data-answer]").value
    }));
    s.draft=copy;
  }
  function feedback(message="",kind="") {
    status.textContent=message;status.dataset.kind=kind;
  }
  function renderPreview(reset=false) {
    if(reset) {
      preview.innerHTML=previewMarkup(active,guest);
      showIcons(preview);
    }
    const s=current();
    applyPageAppearance(preview.firstElementChild,{settings:s.draft,image_url:imageFor(s)});
  }
  function sync() {
    collect();
    const s=current();
    colors.forEach(([key])=>{form.querySelector(`[data-color-val="${key}"]`).textContent=s.draft[key];});
    form.querySelector("[data-image-status]").textContent=s.imageMode==="upload"?s.file.name:
      s.imageMode==="remove"?"Sẽ dùng ảnh mặc định":s.saved.has_image?"Đang dùng ảnh đã tải lên":active==="login"?"Đang dùng ảnh mặc định":"Đang dùng biểu tượng hỗ trợ";
    form.querySelector("[data-add-faq]")?.toggleAttribute("disabled",s.draft.faq.length>=15);
    const dirty=JSON.stringify(s.draft)!==JSON.stringify(s.saved.settings)||s.imageMode!=="keep";
    form.querySelector("[data-draft-status]").textContent=dirty?"Có thay đổi chưa lưu":"Đã đồng bộ";
    form.querySelector("[data-draft-status]").dataset.dirty=String(dirty);
    renderPreview(false);
  }
  function renderEditor(message="",kind="") {
    const s=current(),d=s.draft;
    editor.innerHTML=`<form class="appearance-form" id="appearance-form">
      <div class="appearance-editor-head"><div><h2>${active==="login"?"Giao diện tài khoản":"Giao diện hỗ trợ"}</h2><p>${active==="login"?"Ảnh, màu và bố cục cũng áp dụng cho đăng ký. Nội dung form đăng ký vẫn riêng.":"Chỉnh phần giới thiệu, bố cục và câu hỏi thường gặp."}</p></div><span class="appearance-draft" data-draft-status></span></div>
      <fieldset class="appearance-fields" ${saving?"disabled":""}>
        <section class="appearance-section"><h3>Bố cục và màu sắc</h3>
          <div class="appearance-layouts">${layouts[active].map(([value,label])=>`<label class="appearance-layout-option"><input type="radio" name="layout" value="${value}" ${d.layout===value?"checked":""} required><span>${label}</span></label>`).join("")}</div>
          <div class="appearance-color-grid">${colors.map(([key,label])=>`<label class="appearance-color"><span>${label}</span><div><input type="color" name="${key}" value="${e(d[key])}"><output data-color-val="${key}">${e(d[key])}</output></div></label>`).join("")}</div>
          <div class="appearance-presets" aria-label="Mẫu màu">${presets.map(([label,a,b,c],i)=>`<button type="button" data-preset="${i}"><span style="background:linear-gradient(130deg,${a},${b})"></span>${label}</button>`).join("")}</div>
        </section>
        <section class="appearance-section"><h3>${active==="login"?"Ảnh giới thiệu":"Ảnh minh họa đầu trang"}</h3>
          <div class="appearance-upload"><label class="appearance-field">Tải ảnh mới<input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/gif"></label><p class="appearance-muted">JPG, PNG, WebP, GIF · tối đa 2 MB.</p>
          <div class="appearance-image-actions"><small data-image-status></small><button type="button" data-remove-image class="text-button">Dùng ảnh mặc định</button></div></div>
        </section>
        <section class="appearance-section"><h3>Nội dung</h3><p class="appearance-muted">Dùng {shop} để tự chèn tên shop hiện tại. Chỉ hỗ trợ văn bản thuần.</p>
          ${fields[active].map(f=>field(f,d[f[0]])).join("")}
        </section>
        ${active==="support"?`<section class="appearance-section"><div class="appearance-faq-head"><h3>Câu hỏi thường gặp</h3><button type="button" class="button appearance-outline" data-add-faq>+ Thêm câu hỏi</button></div><p class="appearance-muted">Tối đa 15 câu · dùng ↑ ↓ để đổi thứ tự.</p><div class="appearance-faq-list">${faqRows(d.faq)}</div></section>`:""}
        <div class="appearance-save-actions">
          <button type="submit" class="button button-purple">Lưu giao diện</button>
          <button type="button" class="button appearance-outline" data-undo>Hoàn tác</button>
          <button type="button" class="text-button" data-default>Khôi phục mặc định</button>
        </div>
      </fieldset><p class="appearance-feedback" role="status"></p>
    </form>`;
    form=editor.querySelector("form");status=form.querySelector("[role=status]");
    form.addEventListener("input",sync);
    form.elements.image.addEventListener("change",()=>{
      const file=form.elements.image.files?.[0];
      if(!file)return;
      if(!file.size||file.size>2*1024*1024||!(/^(image\/(jpeg|png|webp|gif))$/i.test(file.type)||(!file.type&&/\.(jpe?g|png|webp|gif)$/i.test(file.name)))) {
        form.elements.image.value="";feedback("Ảnh phải là JPG, PNG, WebP hoặc GIF và không quá 2 MB.","error");return;
      }
      releaseFile(s);
      s.file=file;s.objectUrl=URL.createObjectURL(file);s.imageMode="upload";
      feedback();sync();
    });
    form.addEventListener("click",event=>{
      const b=event.target.closest("button");if(!b||saving)return;
      collect();
      if(b.hasAttribute("data-preset")) {
        const [,a,c,d]=presets[Number(b.dataset.preset)];
        form.elements.color_start.value=a;form.elements.color_end.value=c;form.elements.accent.value=d;sync();
      }
      else if(b.hasAttribute("data-remove-image")) {
        releaseFile(s);s.imageMode="remove";form.elements.image.value="";feedback();sync();
      } else if(b.hasAttribute("data-undo")) {
        releaseFile(s);s.imageMode="keep";s.draft=clone(s.saved.settings);renderEditor("Đã hoàn tác các thay đổi chưa lưu.");
      } else if(b.hasAttribute("data-default")) {
        releaseFile(s);s.imageMode="remove";s.draft=clone(defaults[active].settings);
        renderEditor("Đã nạp cấu hình mặc định vào bản nháp. Bấm Lưu giao diện để áp dụng.");
      } else if(b.hasAttribute("data-add-faq")) {
        if(s.draft.faq.length>=15)return;s.draft.faq.push({question:"",answer:""});renderEditor();
        form.querySelector(".appearance-faq-row:last-child [data-question]")?.focus();
      } else if(b.dataset.faqOp) {
        const i=Number(b.dataset.index),faq=s.draft.faq;
        if(b.dataset.faqOp==="delete")faq.splice(i,1);
        else {
          const j=i+(b.dataset.faqOp==="up"?-1:1);
          if(j>=0&&j<faq.length)[faq[i],faq[j]]=[faq[j],faq[i]];
        }
        renderEditor();
      }
    });
    form.addEventListener("submit",async event=>{
      event.preventDefault();if(saving)return;
      collect();
      if(!form.reportValidity())return;
      const page=active;
      const payload=new FormData();
      payload.set("page",page);
      payload.set("config",JSON.stringify(s.draft));
      payload.set("image_action",s.imageMode);
      if(s.imageMode==="upload")payload.append("image",s.file);
      saving=true;form.querySelector("fieldset").disabled=true;
      detail.querySelectorAll("[data-appearance-tab]").forEach(b=>b.disabled=true);
      feedback("Đang lưu giao diện…");
      try {
        const {appearance}=await api("admin-appearance",payload);
        notifyAppearanceChange();
        releaseFile(s);s.saved=clone(appearance);s.draft=clone(appearance.settings);s.imageMode="keep";
        if(!signal.aborted&&active===page)feedback("Đã lưu giao diện. Khách sẽ thấy bản mới khi mở hoặc làm mới trang.","success");
      } catch(error) {
        if(!signal.aborted)feedback(error.message||"Không lưu được giao diện.","error");
      } finally {
        saving=false;
        if(!signal.aborted) {
          const msg=status.textContent,k=status.dataset.kind;
          detail.querySelectorAll("[data-appearance-tab]").forEach(b=>b.disabled=false);
          renderEditor(msg,k);
        }
      }
    });
    feedback(message,kind);
    sync();
  }
  function selectPage(page) {
    if(saving||!state[page])return;
    collect();active=page;
    detail.querySelectorAll("[data-appearance-tab]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.appearanceTab===page)));
    audience.hidden=page!=="support";
    detail.querySelector("[data-login-hint]").hidden=page!=="login";
    detail.querySelector("[data-open-live]").href=page==="login"?"dang-nhap.html":"ho-tro.html";
    detail.querySelector("[data-preview-address]").textContent=page==="login"?"Đăng nhập":"Hỗ trợ khách hàng";
    renderPreview(true);
    form=null;renderEditor();
  }
  detail.querySelectorAll("[data-appearance-tab]").forEach(b=>b.onclick=()=>selectPage(b.dataset.appearanceTab));
  detail.querySelectorAll("[data-size]").forEach(b=>b.onclick=()=>{
    mobile=b.dataset.size==="mobile";
    detail.querySelector(".appearance-screen").dataset.previewSize=mobile?"mobile":"desktop";
    detail.querySelectorAll("[data-size]").forEach(n=>n.setAttribute("aria-pressed",String(n===b)));
  });
  audience.querySelector("select").onchange=event=>{guest=event.target.value==="guest";renderPreview(true);};
  signal.addEventListener("abort",()=>Object.values(state).forEach(releaseFile),{once:true});
  selectPage(initialPage === "support" ? "support" : "login");
}
