export const PRODUCT_PAGE_SIZE=10;
export function paginate(items,page,size=PRODUCT_PAGE_SIZE){
  const pages=Math.max(1,Math.ceil(items.length/size));
  const current=Math.min(pages,Math.max(1,Math.trunc(Number(page)||1)));
  const offset=(current-1)*size;
  return {items:items.slice(offset,offset+size),page:current,pages,total:items.length,from:items.length?offset+1:0,to:Math.min(offset+size,items.length)};
}
export function pageLinks(page,pages){
  if(pages<=7)return Array.from({length:pages},(_,i)=>i+1);
  const selected=[...new Set([1,pages,...Array.from({length:5},(_,i)=>page-2+i).filter(n=>n>=1&&n<=pages)])].sort((a,b)=>a-b);
  const out=[];
  for(const n of selected){if(out.length&&typeof out.at(-1)==="number"&&n>out.at(-1)+1)out.push("…");out.push(n);}
  return out;
}
export function pagerMarkup({page,pages,total,from,to},noun="sản phẩm"){
  if(!total)return "";
  const buttons=pages>1?`<div class="pager-buttons">
    <button type="button" data-page-number="${page-1}" aria-label="Trang trước" ${page===1?"disabled":""}>‹</button>
    ${pageLinks(page,pages).map(n=>n==="…"?"<span aria-hidden='true'>…</span>":`<button type="button" data-page-number="${n}" aria-label="Trang ${n}" ${n===page?'aria-current="page"':""}>${n}</button>`).join("")}
    <button type="button" data-page-number="${page+1}" aria-label="Trang sau" ${page===pages?"disabled":""}>›</button></div>`:"";
  return `<span class="pager-count">Hiển thị ${from}–${to} / ${total} ${noun}</span>${buttons}`;
}
export function mountPager(root,pagination,onPage,noun){
  root.innerHTML=pagerMarkup(pagination,noun);
  root.hidden=!pagination.total;
  root.onclick=event=>{
    const button=event.target.closest("[data-page-number]");
    if(button&&!button.disabled&&+button.dataset.pageNumber!==pagination.page)onPage(+button.dataset.pageNumber);
  };
}
