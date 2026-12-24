import {DICT,TEXT_EN} from "../../config/ngon-ngu.js?v=29";
const valid=x=>x==="vi"||x==="en";
const KEY="store:language:v22:"+new URL(".",location.href).pathname;
const legacy="site_lang";
let lang="vi";
try{const saved=localStorage.getItem(KEY)||localStorage.getItem(legacy);if(valid(saved))lang=saved;}catch{}
let started=false,observer=null;
const textState=new WeakMap(),attributeState=new WeakMap();
const SKIP='script,style,noscript,code,pre,[contenteditable],[translate="no"],[data-no-i18n],[data-shop-name],[data-shop-tagline],.product .name,.product .discount,.product-summary h1,.product-meta,.product-specifications dd,.product-specifications dt,.comment-main>p,.comment-author strong,.profile-identity,.music-title,.maintenance-message,.managed-banner-label .side-banner-title,.promo-copy>strong,.feature h1,.maker,.support-message-body,.support-message>p,.support-message strong,.support-subject strong,.support-thread-subject,.cart-product h3,.flash-pick strong,.notice-message,.notice-content,.return-reason';
const attrs=["placeholder","aria-label","title","alt"];
const isSkipped=el=>!el||Boolean(el.closest(SKIP));
// Only exact UI strings; dynamic patterns preserve original data and are restricted to UI contexts.
export function translateUI(original, target=lang, context=null){
  if(target!=="en"||typeof original!=="string")return original;
  const trim=original.trim();
  if(!trim)return original;
  let next=Object.prototype.hasOwnProperty.call(TEXT_EN,trim)?TEXT_EN[trim]:null;
  if(!next && context){
    let m;
    if(context.matches(".pager-count")&&(m=trim.match(/^Hiển thị (\d+–\d+) \/ (\d+) (sản phẩm|bình luận|đơn hàng|khách hàng)$/)))next="Showing "+m[1]+" / "+m[2]+" "+({"sản phẩm":"products","bình luận":"comments","đơn hàng":"orders","khách hàng":"customers"}[m[3]]);
    else if(context.matches("#found,.stock-text")&&(m=trim.match(/^(Còn )?(\d+) sản phẩm$/)))next=m[2]+" products"+(m[1]?" in stock":"");
    else if(context.matches("[data-page-number]")&&(m=trim.match(/^Trang (\d+)$/)))next="Page "+m[1];
    else if(context.matches("#title")&&trim.startsWith("Kết quả cho "))next="Results for "+trim.slice("Kết quả cho ".length);
    else if(context.matches(".season-current strong,.season-calendar-summary strong")&&(m=trim.match(/^(\d+\/\d+) ngày lễ được bật tự động$/)))next=m[1]+" holidays enabled automatically";
  }
  return next?original.replace(trim,next):original;
}
export const getLanguage=()=>lang;
function keyed(el,name){
  const key=el.getAttribute(name);
  if(key&&Object.prototype.hasOwnProperty.call(DICT.vi,key))return DICT[lang][key]??DICT.vi[key];
  return null;
}
function processText(n){
  const el=n.parentElement;
  if(isSkipped(el)||el.closest("textarea"))return;
  const current=n.nodeValue;
  let state=textState.get(n);
  if(!state||state.last!==current){state={source:current,last:current};textState.set(n,state);}
  // Explicit keys apply to leaf elements only, never remove icons/children.
  const key=el.childElementCount===0?keyed(el,"data-i18n"):null;
  const next=key!==null?key:translateUI(state.source,lang,el);
  if(next!==current){
    // An option without value inherits its text; preserve the original submitted value.
    if(el.tagName==="OPTION"&&!el.hasAttribute("value"))el.setAttribute("value",el.value);
    n.nodeValue=next;
  }
  state.last=next;
}
function processAttrs(el){
  if(isSkipped(el))return;
  let state=attributeState.get(el);
  if(!state){state={};attributeState.set(el,state);}
  for(const name of attrs){
    const current=el.getAttribute(name);
    if(current===null){delete state[name];continue;}
    let rec=state[name];
    if(!rec||rec.last!==current)rec=state[name]={source:current,last:current};
    const keyName=name==="placeholder"?"data-i18n-placeholder":name==="aria-label"?"data-i18n-aria":null;
    const value=(keyName?keyed(el,keyName):null)??translateUI(rec.source,lang,el);
    if(current!==value)el.setAttribute(name,value);
    rec.last=value;
  }
}
function processRoot(root){
  if(root.nodeType===3){processText(root);return;}
  if(root.nodeType!==1||isSkipped(root))return;
  processAttrs(root);
  // Prune whole data subtrees instead of revisiting every text node.
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{
    acceptNode:n=>n.nodeType===1&&isSkipped(n)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT
  });
  let n;while((n=walker.nextNode()))n.nodeType===3?processText(n):processAttrs(n);
}
function watch(){
  if(!observer||lang!=="en"||!document.body)return;
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
}
function mutations(records){
  if(lang!=="en")return;
  observer.disconnect();
  const roots=new Set(), attrRoots=new Set();
  for(const r of records){
    if(r.type==="attributes")attrRoots.add(r.target);
    else if(r.type==="characterData")roots.add(r.target);
    else for(const node of r.addedNodes)roots.add(node);
  }
  try{
    for(const r of roots){
      if(!r.isConnected)continue;
      let parent=r.parentElement,covered=false;
      while(parent){if(roots.has(parent)){covered=true;break;}parent=parent.parentElement;}
      if(!covered)processRoot(r);
    }
    for(const r of attrRoots)if(r.isConnected)processAttrs(r);
  }finally{watch();}
}
export function setLanguage(next=lang,{persist=true,force=false}={}){
  if(!valid(next))return false;
  const changed=next!==lang;lang=next;
  if(persist)try{localStorage.setItem(KEY,next);localStorage.setItem(legacy,next);}catch{}
  document.documentElement.lang=next;
  if(started&&(changed||force)){
    observer.disconnect();
    try{if(document.body)processRoot(document.body);}finally{watch();}
  }
  if(changed)window.dispatchEvent(new CustomEvent("site:language-changed",{detail:{lang}}));
  return changed;
}
export function initLanguage(){
  if(started)return;
  started=true;observer=new MutationObserver(mutations);
  if(lang==="en")setLanguage(lang,{force:true,persist:false});
  else document.documentElement.lang="vi";
  window.addEventListener("storage",event=>{if(event.key===KEY&&valid(event.newValue))setLanguage(event.newValue,{persist:false});});
}
// Compatibility with V18 integrations; modules should use exports instead.
window.getCurrentLang=getLanguage;
window.applyLanguage=next=>setLanguage(valid(next)?next:lang,{force:true});
window.t=(key,fallback="")=>Object.prototype.hasOwnProperty.call(DICT[lang],key)?DICT[lang][key]:fallback||key;
