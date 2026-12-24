// Run: node deploy/test-thong-bao-mobile.mjs
// Real catalogue and notice modules using a small DOM/Storage fixture (no production DB).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const ids=new Map();
const documentEvents=new Map();
class Element {
  constructor(id=""){
    this.attrs=new Map();this.id=id;this._html="";this.children=[];this.hidden=false;this.open=false;this.isConnected=true;
    this.dataset={};this.style={setProperty(){},removeProperty(){}};
    this.classList={toggle(){},add(){},remove(){}};
    this.listeners=new Map();this.nodes=new Map();this.value="";
  }
  get innerHTML(){return this._html;}
  set innerHTML(html){if(this.failRender)throw new Error("Fixture notice failure");this._html=String(html);}
  addEventListener(ev,fn){const list=this.listeners.get(ev)||[];list.push(fn);this.listeners.set(ev,list);}
  dispatch(ev,event){for(const fn of this.listeners.get(ev)||[])fn(event);}
  setAttribute(k,v){this.attrs.set(k,v);if(k==="open")this.open=true;}
  hasAttribute(k){return k==="open"?this.open:this.attrs.has(k);}
  removeAttribute(k){this.attrs.delete(k);if(k==="open")this.open=false;} scrollIntoView(){} focus(){}
  replaceChildren(){this.innerHTML="";}
  append(el){el.parentElement=this;}
  querySelector(selector){
    if(selector==="video")return null;
    if(selector===".home-notice-shell")return this.innerHTML.includes("home-notice-shell")?this:null;
    if(selector===".home-notice-symbol")return this.innerHTML.includes("home-notice-symbol")?this.node(selector):null;
    if(selector===".product")return this.innerHTML.includes('class="card product"')?this:null;
    return this.node(selector);
  }
  node(s){if(!this.nodes.has(s))this.nodes.set(s,new Element(s));return this.nodes.get(s);}
  querySelectorAll(){return [];}
  showModal(){assert(!this.open);this.open=true;}
  close(){this.open=false;}
}
function make(id){const el=new Element(id);ids.set(id,el);return el;}
for(const id of ["home","home-notice","reopen-notice","q","back","price","order","title","found","filter-list","list","product-pagination","sale","sale-name","sale-label","deals","clock","slide","spot","dots","banner-controls","promos","banner-side-top","banner-side-bottom"])make(id);
ids.get("spot").parentElement=new Element("banner-section");
ids.get("banner-controls").parentElement=ids.get("spot");
const storage=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v))};};
globalThis.location={search:"?danh-muc=all",href:"http://localhost/shop/index.html?danh-muc=all",pathname:"/shop/index.html"};
globalThis.window={localStorage:storage(),sessionStorage:storage(),addEventListener(){}};
globalThis.localStorage=window.localStorage;
globalThis.sessionStorage=window.sessionStorage;
globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
globalThis.document={
  body:Object.assign(new Element("body"),{dataset:{page:"store"}}),hidden:false,
  createElement:()=>new Element(),
  getElementById:id=>ids.get(id)||null,
  querySelector:selector=>selector==="dialog[open]"?[...ids.values()].find(x=>x.open)||null:null,
  querySelectorAll:()=>[],
  addEventListener(ev,fn){const list=documentEvents.get(ev)||[];list.push(fn);documentEvents.set(ev,list);}
};
const base="../khach-hang/chuc-nang/";
const {state,params}=await import(base+"du-lieu-san-pham.js?v=29");
const {renderNotice,initNotice}=await import(base+"thong-bao-trang-chu.js?v=29");
const {storefront}=await import(base+"danh-muc.js?v=29");
const notice={title:"Thông báo",message:"<b>Văn bản</b>",updated:"2026-12-20 10:00:00",cards:[{title:"Test",text:"Nội dung"}],snooze:10,revision:"test",appearance:{}};
const products=Array.from({length:16},(_,i)=>({id:i+1,name:"Test product "+(i+1),brand:"Test",category:i<8?"Điện thoại":"Laptop",sku:"TEST-"+i,price:1000+i,stock:20}));
const home={notice,banner:{enabled:false},flash:{enabled:false},now:Date.now()/1000};
const cards=()=>[...ids.get("list").innerHTML.matchAll(/class="card product"/g)].length;
const dialog=ids.get("home-notice"), button=ids.get("reopen-notice");

// Reproduce ordering from screenshot: catalog render precedes any explicit initNotice.
storefront.render(products,false,home);
assert.equal(cards(),10);
assert.equal(ids.get("found").textContent,"16 sản phẩm");
assert.match(ids.get("product-pagination").innerHTML,/1–10 \/ 16/);
assert.match(dialog.innerHTML,/&lt;b&gt;Văn bản&lt;\/b&gt;/);
assert.equal(dialog.open,false,"do not auto-open on catalogue page");
initNotice();initNotice();
assert.equal(dialog.listeners.get("click").length,1);
assert.equal(documentEvents.get("visibilitychange").length,1);
button.onclick();assert(dialog.open);
dialog.dispatch("click",{target:{closest:s=>s==="[data-snooze]"}});
assert(!dialog.open);assert(JSON.parse(localStorage.getItem("store-notice-snooze")).until>Date.now());
params.delete("danh-muc");ids.get("home").hidden=false;
renderNotice();assert(!dialog.open,"snooze honored");
button.onclick();assert(dialog.open);
dialog.dispatch("cancel",{preventDefault(){}});
assert(!dialog.open);assert.equal(sessionStorage.getItem("store-notice-closed"),"test");
renderNotice();assert(!dialog.open,"dismissal honored");

// Page two and sorting retain a valid list.
state.productPage=2;
storefront.render(products,false,home);
assert.equal(cards(),6);
assert.match(ids.get("product-pagination").innerHTML,/11–16 \/ 16/);
state.productPage=1;state.category="Điện thoại";
storefront.render(products,false,home);assert.equal(cards(),8);
state.category="";ids.get("order").value="desc";
storefront.render(products,false,home);assert.equal(cards(),10);
assert(ids.get("list").innerHTML.indexOf("Test product 16")<ids.get("list").innerHTML.indexOf("Test product 15"));

// Missing and re-created DOM, invalid timestamp/cards/appearance.
ids.delete("home-notice");dialog.isConnected=false;
storefront.render(products,false,home);assert.equal(cards(),10);assert(button.hidden);
const replacement=make("home-notice");
state.home={...home,notice:{...notice,revision:"new",updated:"invalid",cards:null,appearance:null}};
renderNotice();assert.match(replacement.innerHTML,/home-notice-shell/);assert(!replacement.innerHTML.includes("Cập nhật"));
assert.equal(replacement.listeners.get("click").length,1);
state.home={...home,notice:null};renderNotice();assert(button.hidden);assert(!replacement.open);

// Unexpected exception in the notice subsystem must not erase already-rendered products.
replacement.failRender=true;
const origWarn=console.warn;let warned=false;console.warn=()=>{warned=true;};
try{storefront.render(products,false,home);}finally{console.warn=origWarn;}
assert(warned);assert.equal(cards(),10);assert(button.hidden);
replacement.failRender=false;
renderNotice();assert.match(replacement.innerHTML,/home-notice-shell/);

// All import URLs (including dynamic imports and HTML entry points) must be on the same release.
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
for(const folder of ["admin","khach-hang","dung-chung","config"]){
  for(const file of walk(path.join(root,folder)).filter(f=>f.endsWith(".js"))){
    const src=fs.readFileSync(file,"utf8");
    for(const [,url] of src.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*)["'](\.{1,2}\/[^"'\s]+\.js(?:\?[^"'\s]+)?)["']/g)){
      assert(url.endsWith("?v=29"),file+" -> "+url);
      assert(fs.existsSync(path.resolve(path.dirname(file),url.split("?")[0])),url);
    }
    assert(!/\?v=2[0-3](?:["']|$)/.test(src),file);
  }
}
for(const file of walk(path.join(root,"views")).filter(f=>/\.(php|html)$/.test(f))){
  for(const [,url] of fs.readFileSync(file,"utf8").matchAll(/<script[^>]+src="([^"]+\.js(?:\?[^"]+)?)"/g))assert(url.endsWith("?v=29"),url);
}
assert.equal(fs.readFileSync(path.join(root,"dung-chung/js/ngon-ngu.js"),"utf8").includes('store:language:v22:'),true);
// Native modal unavailable on older mobile browser; manual open after snooze still works.
state.home={...home,notice:{...notice,revision:"fallback",updated:""}};
replacement.showModal=undefined;
renderNotice();assert(replacement.open);assert(replacement.hasAttribute("data-notice-fallback"));
replacement.dispatch("click",{target:{closest:s=>s==="[data-snooze]"}});
assert(!replacement.open);assert(!replacement.hasAttribute("data-notice-fallback"));
renderNotice();assert(!replacement.open);
button.onclick();assert(replacement.open);
replacement.dispatch("click",{target:{closest:s=>s==="[data-notice-close]"}});
assert(!replacement.open);
replacement.showModal=()=>{throw new Error("WebView modal unsupported")};
button.onclick();assert(replacement.open);assert(replacement.hasAttribute("data-notice-fallback"));
replacement.dispatch("keydown",{key:"Escape",preventDefault(){}});assert(!replacement.open);
console.log("PASS: native unavailable/throws, fallback open, snooze, manual reopen, close and Escape");
console.log("PASS: 16 products, pagination 10/6, filter/sort, early init, missing/replaced DOM, snooze/dismiss/reopen, safe content, optional failure, uniform resource versions.");
