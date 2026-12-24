// Simulate page navigation, media policy, and pop-up ownership without downloading audio.
import assert from "node:assert/strict";
import fs from "node:fs";
const moduleURL=s=>"data:text/javascript;base64,"+Buffer.from(s).toString("base64");
const helper=moduleURL(fs.readFileSync(new URL("../khach-hang/chuc-nang/trang-thai-nhac.js",import.meta.url),"utf8"));
const api=moduleURL("export const api=async()=>({music:globalThis.testMusic})");
const source=fs.readFileSync(new URL("../khach-hang/chuc-nang/nhac.js",import.meta.url),"utf8").replace("../../dung-chung/js/core.js?v=29",api).replace("./trang-thai-nhac.js?v=29",helper);
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)}};
globalThis.localStorage=storage();globalThis.sessionStorage=storage();
sessionStorage.setItem("store:music-tab:v23:/shop/","12345678-1234-4234-8234-123456789abc");
globalThis.setInterval=()=>0;
globalThis.testMusic={enabled:true,volume:35,tracks:[{file:"demo-minh-thong.mp3",title:"Demo"},{file:"two.ogg",title:"Two"}]};
let events={},docEvents={},lastAudio,elems,playCount=0,block=false,popupCount=0,opened=null;
const fakePopup={closed:false,location:{href:"http://localhost/shop/nhac.html"},focus(){}};
function reset(path="index.html",hash=""){
  events={};docEvents={};
  globalThis.location={href:"http://localhost/shop/"+path+hash,pathname:"/shop/"+path,hash};
  globalThis.window={addEventListener:(n,cb)=>events[n]=cb,open:(url)=>{popupCount++;opened=url;return fakePopup;}};
  elems=new Map();const element=()=>({hidden:false,disabled:false,value:"35",textContent:"",setAttribute(){},querySelector:s=>{if(!elems.has(s))elems.set(s,element());return elems.get(s);}});
  globalThis.document={hidden:false,createElement:element,body:{append(){}},addEventListener:(n,cb)=>docEvents[n]=cb};
  globalThis.Audio=class{
    constructor(){lastAudio=this;this.handlers={};this.paused=true;this.duration=120;this.currentTime=0;this.volume=1;this.src="";}
    addEventListener(n,cb){this.handlers[n]=cb;}
    removeAttribute(name){if(name==="src")this.src="";}
    load(){this.currentTime=0;}
    pause(){this.paused=true;this.handlers.pause?.();}
    play(){playCount++;if(block)return Promise.reject(Object.assign(Error("blocked"),{name:"NotAllowedError"}));this.paused=false;this.handlers.play?.();return Promise.resolve();}
  };
}
let counter=0;
async function boot(path,hash="",standalone=false){
 reset(path,hash);
 const {initMusic}=await import(moduleURL(source+"\n// page "+(++counter)));
 await initMusic({standalone});await Promise.resolve();
}
const stateKey="store:music-state:v23:/shop/";
const id="12345678-1234-4234-8234-123456789abc";
const bridge="store:music-window:v23:/shop/:"+id;
await boot("index.html");
assert.equal(playCount,0,"fresh visitors must not autoplay");
elems.get("[data-play]").onclick();await Promise.resolve();
assert.equal(lastAudio.paused,false);lastAudio.currentTime=42.5;
elems.get("input").value="64";elems.get("input").oninput();
events.pagehide();
let state=JSON.parse(sessionStorage.getItem(stateKey));
assert.equal(state.time,42.5);assert.equal(state.playing,true);assert.equal(state.volume,64);
await boot("san-pham.html");
assert.equal(lastAudio.paused,false,"should resume when policy allows");
assert.equal(lastAudio.currentTime,42.5);assert.equal(lastAudio.volume,.64);
elems.get("[data-play]").onclick();events.pagehide();
await boot("gio-hang.html");
assert.equal(lastAudio.paused,true,"manual pause persists");
assert.equal(lastAudio.src,"","no audio request while paused");
elems.get("[data-play]").onclick();await Promise.resolve();lastAudio.currentTime=51;
events.pagehide();
block=true;
await boot("ho-tro.html");await Promise.resolve();
assert.equal(lastAudio.paused,true);
assert.equal(elems.get(".music-msg").textContent,"Bấm Phát để tiếp tục bài đang nghe.");
assert.equal(JSON.parse(sessionStorage.getItem(stateKey)).playing,true);
block=false;elems.get("[data-play]").onclick();await Promise.resolve();assert.equal(lastAudio.paused,false);
lastAudio.currentTime=63;
elems.get("[data-window]").onclick();
assert.equal(opened,"nhac.html#"+id);
const pending=JSON.parse(localStorage.getItem(bridge));assert.equal(pending.status,"pending");assert.equal(pending.state.time,63);
localStorage.setItem(bridge,JSON.stringify({status:"open",at:Date.now(),state:pending.state}));
events.storage({key:bridge});
assert.equal(lastAudio.paused,true,"inline stops on popup claim");
events.pagehide();
await boot("index.html");assert.equal(lastAudio.paused,true,"new page must not duplicate popup playback");
assert.equal(elems.get("[data-play]").textContent,"Mở cửa sổ nhạc");
await boot("nhac.html","#"+id,true);assert.equal(lastAudio.paused,false);assert.equal(lastAudio.currentTime,63);
lastAudio.currentTime=80;
events.pagehide();
assert.equal(JSON.parse(localStorage.getItem(bridge)).status,"closed");
assert.equal(JSON.parse(localStorage.getItem(bridge)).state.playing,false);
await boot("gio-hang.html");
assert.equal(lastAudio.paused,true,"closed popup must not restart music");
console.log("PASS: save/restore track, time, volume, intentional pause, blocked autoplay fallback, popup handover and no duplicate on navigation");
sessionStorage.removeItem(stateKey);localStorage.removeItem(bridge);
await boot("index.html");
assert.equal(lastAudio.src,"");
elems.get("[data-tracks]").value="1";elems.get("[data-tracks]").onchange();
assert.equal(elems.get(".music-title").textContent,"Two");assert.equal(lastAudio.src,"");
elems.get("[data-play]").onclick();await Promise.resolve();
elems.get("[data-seek]").value="35.5";elems.get("[data-seek]").oninput();
assert.equal(lastAudio.currentTime,35.5);assert.equal(elems.get("[data-time]").textContent,"0:35 / 2:00");
elems.get("[data-repeat]").onclick();lastAudio.handlers.ended();await Promise.resolve();
assert.equal(elems.get(".music-title").textContent,"Two");assert.equal(lastAudio.currentTime,0);
elems.get("[data-repeat]").onclick();lastAudio.handlers.ended();assert.equal(lastAudio.paused,true);
elems.get("[data-repeat]").onclick();elems.get("[data-shuffle]").onclick();elems.get("[data-next]").onclick();
assert.equal(elems.get(".music-title").textContent,"Demo");
events.pagehide();await boot("gio-hang.html");
assert.equal(elems.get("[data-shuffle]").textContent,"Ngẫu nhiên: Bật");
console.log("PASS: select song, seek, repeat one, stop at end, shuffle and persisted preferences");
