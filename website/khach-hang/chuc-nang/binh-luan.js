import { api,user,escapeText as e,showDate } from "../../dung-chung/js/core.js?v=29";
import { mountPager } from "../../dung-chung/js/phan-trang.js?v=29";

export async function mountComments(root,productId){
  if(!root)return;
  const account=user;
  root.innerHTML=`<div class="comments-head"><div><h2>Bình luận sản phẩm <span data-comment-count class="comment-count">0</span></h2><p>Đặt câu hỏi hoặc chia sẻ trải nghiệm về sản phẩm.</p></div></div>
    ${account?`<form class="shop-form comment-form"><label>Viết bình luận<textarea name="content" rows="3" maxlength="1000" required placeholder="Bạn muốn hỏi gì về sản phẩm?"></textarea></label><div class="comment-form-actions"><small data-char-count>0 / 1000</small><button class="button button-purple" type="submit">Gửi bình luận</button></div></form>`:
      `<div class="comment-login"><p><strong>Bạn muốn tham gia thảo luận?</strong><small>Đăng nhập để gửi bình luận.</small></p><a class="button button-purple" href="dang-nhap.html?tiep-tuc=san-pham&id=${productId}">Đăng nhập</a></div>`}
    <p class="comment-status" role="status" aria-live="polite"></p><div data-comments><p class="comment-empty">Đang tải bình luận…</p></div>
    <nav class="pagination-bar" data-comment-pager aria-label="Phân trang bình luận" hidden></nav>`;
  const list=root.querySelector("[data-comments]"),status=root.querySelector(".comment-status"),form=root.querySelector("form");
  let page=1,loading=false,request=0,mutating=false;
  const setStatus=(text,error=false)=>{status.textContent=text;status.classList.toggle("error",error);};
  async function load(next=1){
    const current=++request;loading=true;
    list.setAttribute("aria-busy","true");
    try{
      const result=await api("product-comments&product_id="+productId+"&page="+next);
      if(current!==request||!root.isConnected)return;
      page=result.page;root.querySelector("[data-comment-count]").textContent=result.total;
      list.innerHTML=result.comments.map(comment=>{
        const isAdmin=comment.role==="admin";
        const initial=e((comment.name||"?").trim().slice(0,1).toUpperCase());
        const avatarUrl=(comment.avatar||"").trim();
        const avatarHtml=avatarUrl
          ? `<img src="${e(avatarUrl)}" alt="${e(comment.name)}" loading="lazy" data-initial="${initial}">`
          : initial;
        return `<article class="product-comment${isAdmin?" is-admin":""}">
          <div class="comment-avatar" aria-hidden="true">${avatarHtml}</div>
          <div class="comment-main">
            <div class="comment-author"><strong data-no-i18n>${e(comment.name)}</strong>${isAdmin?'<span class="comment-admin">Quản trị viên</span>':""}<time>${e(showDate(comment.created_at))}</time></div>
            <p data-no-i18n>${e(comment.content)}</p>
            ${comment.can_delete?`<div class="comment-actions"><button class="text-button danger" data-delete-comment="${Number(comment.id)}" type="button">Xóa bình luận</button></div>`:""}
          </div>
        </article>`;
      }).join("")||'<p class="comment-empty">Chưa có bình luận. Hãy là người đầu tiên chia sẻ.</p>';
      list.querySelectorAll(".comment-avatar img").forEach((img)=>{
        img.addEventListener("error",()=>{
          const box=img.parentElement;
          if(box)box.textContent=img.dataset.initial||"?";
        },{once:true});
      });
      mountPager(root.querySelector("[data-comment-pager]"),{page,pages:result.pages,total:result.total,from:result.total?(page-1)*10+1:0,to:Math.min(page*10,result.total)},n=>load(n),"bình luận");
    }catch(error){if(current===request&&root.isConnected){list.innerHTML='<p class="comment-empty">Chưa tải được bình luận. <button type="button" class="text-button" data-retry>Thử lại</button></p>';setStatus(error.message,true);}}
    finally{if(current===request){loading=false;list.removeAttribute("aria-busy");}}
  }
  if(form){
    const textarea=form.elements.content,button=form.querySelector("button"),charCount=root.querySelector("[data-char-count]");
    textarea.oninput=()=>{
      const len=Array.from(textarea.value).length;
      charCount.textContent=len+" / 1000";
      charCount.classList.toggle("near-limit",len>=900);
    };
    form.onsubmit=async event=>{
      event.preventDefault();if(mutating)return;
      const content=textarea.value.trim();if(!content){setStatus("Vui lòng nhập bình luận.",true);return;}
      mutating=true;button.disabled=true;setStatus("Đang gửi bình luận…");
      try{await api("comment-create",{product_id:productId,content});textarea.value="";textarea.oninput();setStatus("Đã gửi bình luận.");await load(1);}
      catch(error){setStatus(error.message,true);}
      finally{mutating=false;button.disabled=false;}
    };
  }
  list.onclick=async event=>{
    if(event.target.closest("[data-retry]")){setStatus("");await load(page);return;}
    const button=event.target.closest("[data-delete-comment]");
    if(!button||mutating||loading||!confirm("Xóa bình luận này?"))return;
    mutating=true;button.disabled=true;setStatus("");
    try{await api("comment-delete",{id:Number(button.dataset.deleteComment)});setStatus("Đã xóa bình luận.");await load(page);}
    catch(error){setStatus(error.message,true);}
    finally{mutating=false;button.disabled=false;}
  };
  await load();
  if(location.hash==="#binh-luan")root.scrollIntoView({block:"start"});
}