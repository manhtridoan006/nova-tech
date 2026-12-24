import assert from 'node:assert/strict';
import fs from 'node:fs';
const moduleUrl=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const core=moduleUrl('export const api=(...args)=>globalThis.fakeApi(...args),escapeText=s=>String(s),showDate=s=>s,formatMoney=s=>String(s),orderCode=s=>String(s);');
const source=fs.readFileSync(new URL('../khach-hang/ca-nhan/doi-tra.js',import.meta.url),'utf8').replace('../../dung-chung/js/core.js?v=29',core);
const {returns}=await import(moduleUrl(source));
globalThis.location={search:''};
class Form {
 constructor(){this.elements={video:{files:[new Blob([new Uint8Array(1200000)])],disabled:false},[Symbol.iterator]:function*(){yield this.video;}};this.button={disabled:false};this.alert={textContent:''};this.status={hidden:true};this.progress={value:0,hidden:true};}
 querySelector(s){return {'video':{},'progress':this.progress,'[role="status"]':this.status,'[role="alert"]':this.alert,'button':this.button}[s];}
}
globalThis.FormData=class {constructor(form){this.map=new Map(form?[['order_id','5'],['kind','return'],['reason','test'],['video',form.elements.video.files[0]]]:[])}set(k,v){this.map.set(k,v)}[Symbol.iterator](){return this.map[Symbol.iterator]()}};
async function run(failure=false){
 const form=new Form(),root={querySelector:s=>s==='form'?form:null};
 const sizes=[];let complete=false,refreshed=false,uploaded=0;
 globalThis.fakeApi=async (action,data)=>{
 if(action==='my-orders')return {orders:[{id:5,status:'completed',total:1}]};
 if(action==='returns')return {requests:[]};
 if(action==='return-start'){if(failure)throw new Error('DB-1054');return {id:99,chunkSize:524288};}
 if(action==='return-part'){const bytes=data.map.get('video').size;sizes.push(bytes);assert.equal(data.map.get('part'),sizes.length-1);uploaded+=bytes;return {uploaded,complete:uploaded===1200000};}
 throw Error(action);
 };
 await returns({root,signal:new AbortController().signal,t:x=>x,toast:()=>complete=true,refresh:()=>{refreshed=true}});
 await form.onsubmit({preventDefault(){}});
 if(failure){assert.match(form.alert.textContent,/DB-1054.*return-start/);assert.equal(form.elements.video.disabled,false);}
 else{assert.deepEqual(sizes,[524288,524288,151424]);assert.equal(complete,true);assert.equal(refreshed,true);}
}
await run();await run(true);
console.log('PASS: negotiated 512 KiB upload, final short chunk, refresh, start-stage error and retry controls.');
