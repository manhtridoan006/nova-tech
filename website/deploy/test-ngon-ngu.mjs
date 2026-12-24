// Unit test of reversible text and attribute transformation, using a small DOM adapter.
import assert from "node:assert/strict";
import fs from "node:fs";
const values=new Map([["site_lang","en"]]);
globalThis.location={href:"http://localhost/shop/index.html"};
globalThis.localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
globalThis.window={addEventListener(){},dispatchEvent(){}};
globalThis.CustomEvent=class{};
globalThis.NodeFilter={SHOW_ELEMENT:1,SHOW_TEXT:4,FILTER_ACCEPT:1,FILTER_REJECT:2};
let observer;
globalThis.MutationObserver=class{
 constructor(fn){this.fn=fn;observer=this;}
 observe(){this.active=true;}disconnect(){this.active=false;}
};
class Element{
 constructor(tag="div",a={}){this.tagName=tag.toUpperCase();this.nodeType=1;this.parentElement=null;this.children=[];this.attrs={...a};this.isConnected=true;}
 get childElementCount(){return this.children.filter(n=>n.nodeType===1).length;}
 append(...nodes){for(const n of nodes){n.parentElement=this;this.children.push(n);}}
 getAttribute(k){return Object.hasOwn(this.attrs,k)?this.attrs[k]:null;}
 hasAttribute(k){return Object.hasOwn(this.attrs,k);}
 setAttribute(k,v){this.attrs[k]=String(v);}
 get value(){return this.getAttribute("value")??this.children.map(n=>n.nodeValue||"").join("");}
 matches(sel){return sel.split(",").some(raw=>{const s=raw.trim();if(s.startsWith("[")&&s.endsWith("]")){const k=s.slice(1,-1);return this.hasAttribute(k);}return s===this.tagName.toLowerCase()||s==="#"+this.attrs.id||s==="."+this.attrs.class;});}
 closest(sel){return this.matches(sel)?this:this.parentElement?.closest(sel)||null;}
}
class Text {
 constructor(s){this.nodeValue=s;this.nodeType=3;this.parentElement=null;this.isConnected=true;}
}
const body=new Element("body");
const html={lang:"vi"};
globalThis.document={body,documentElement:html,createTreeWalker(root,_mask,{acceptNode}){
 const out=[];function walk(node){for(const n of node.children||[]){if(acceptNode(n)!==NodeFilter.FILTER_REJECT){out.push(n);walk(n);}}}walk(root);
 let i=0;return {nextNode:()=>out[i++]||null};
}};
const label=new Element("span",{"data-i18n":"header.cart"});const text=new Text("Giỏ hàng");label.append(text);
const button=new Element("button",{"aria-label":"Đóng"});const btnText=new Text("Tạm dừng");button.append(btnText);
const field=new Element("textarea",{placeholder:"Mô tả yêu cầu của bạn"});const userText=new Text("Hỗ trợ");field.append(userText);
const data=new Element("span",{"data-no-i18n":""});const dataText=new Text("Sản phẩm");data.append(dataText);
const option=new Element("option");const optText=new Text("Tất cả");option.append(optText);
body.append(label,button,field,data,option);
const asModule=s=>"data:text/javascript;base64,"+Buffer.from(s).toString("base64");
const dictionary=asModule(fs.readFileSync(new URL("../config/ngon-ngu.js",import.meta.url),"utf8"));
const engine=fs.readFileSync(new URL("../dung-chung/js/ngon-ngu.js",import.meta.url),"utf8").replace("../../config/ngon-ngu.js?v=29",dictionary);
const {initLanguage,setLanguage,translateUI,getLanguage}=await import(asModule(engine));
initLanguage();
assert.equal(getLanguage(),"en");
assert.equal(text.nodeValue,"Cart");assert.equal(btnText.nodeValue,"Pause");assert.equal(button.getAttribute("aria-label"),"Close");
assert.equal(field.getAttribute("placeholder"),"Describe your request");assert.equal(userText.nodeValue,"Hỗ trợ");
assert.equal(dataText.nodeValue,"Sản phẩm");assert.equal(optText.nodeValue,"All");assert.equal(option.value,"Tất cả");
const dynamic=new Element("button");const dynamicText=new Text("Phát");dynamic.append(dynamicText);body.append(dynamic);
observer.fn([{type:"childList",addedNodes:[dynamic]}]);assert.equal(dynamicText.nodeValue,"Play");
btnText.nodeValue="Tiếp tục";observer.fn([{type:"characterData",target:btnText}]);assert.equal(btnText.nodeValue,"Resume");
setLanguage("vi");
assert.equal(html.lang,"vi");assert.equal(text.nodeValue,"Giỏ hàng");assert.equal(btnText.nodeValue,"Tiếp tục");
assert.equal(button.getAttribute("aria-label"),"Đóng");assert.equal(dynamicText.nodeValue,"Phát");assert.equal(optText.nodeValue,"Tất cả");
assert.equal(field.getAttribute("placeholder"),"Mô tả yêu cầu của bạn");assert.equal(dataText.nodeValue,"Sản phẩm");
setLanguage("en");assert.equal(dynamicText.nodeValue,"Play");assert.equal(optText.nodeValue,"All");assert.equal(option.value,"Tất cả");
assert.equal(setLanguage("invalid"),false);assert.equal(translateUI("constructor","en"),"constructor");
assert.equal(translateUI("Sản phẩm","en"),"Product");assert.equal(translateUI("Cờ Việt Nam","en"),"Vietnamese flag");
console.log("PASS: V18 preference migration, bidirectional translation, dynamic content, fields/options preserved, UI data excluded, invalid language rejected");
