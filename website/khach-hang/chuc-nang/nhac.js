import {api} from "../../dung-chung/js/core.js?v=29";
import {fileOK,clamp,normalizeState,selectTrack,resumeTime,popActive,nextMusicIndex} from "./trang-thai-nhac.js?v=29";
const scope=new URL(".",location.href).pathname;
const stateKey="store:music-state:v23:"+scope;
const volumeKey="store:music-volume:"+scope;
const modeKey="store:music-modes:"+scope;
const tabKey="store:music-tab:v23:"+scope;
const read=(store,key)=>{try{return JSON.parse(store.getItem(key)||"null");}catch{return null;}};
const write=(store,key,value)=>{try{store.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
const validId=s=>typeof s==="string"&&/^[a-z0-9-]{12,80}$/i.test(s);
function tabID(){
  try{
    let id=sessionStorage.getItem(tabKey);
    if(!validId(id)){id=crypto.randomUUID?.()||("tab-"+Date.now()+"-"+Math.random().toString(36).slice(2));sessionStorage.setItem(tabKey,id);}
    return id;
  }catch{return "tab-"+Date.now()+"-"+Math.random().toString(36).slice(2);}
}

export async function initMusic({standalone=false}={}){
  const id=standalone?location.hash.slice(1):tabID();
  const bridge=validId(id)?"store:music-window:v23:"+scope+":"+id:null;
  const host=document.createElement("section");host.className="shop-music"+(standalone?" music-standalone":"");host.hidden=true;host.setAttribute("aria-label","Nhạc nền cửa hàng");
  host.innerHTML='<button class="music-open" type="button" aria-expanded="false">♫ Nhạc nền</button><div class="music-panel" hidden><strong>Nhạc cửa hàng</strong><button type="button" class="music-close" aria-label="Thu gọn">×</button><div class="music-now"><span aria-hidden="true">♫</span><div><small>Đang chọn</small><p class="music-title" data-no-i18n aria-live="polite"></p></div></div><div class="music-actions"><button type="button" data-prev aria-label="Bài trước">‹‹</button><button type="button" data-play>Phát</button><button type="button" data-next aria-label="Bài tiếp theo">››</button></div><label>Âm lượng <input type="range" min="0" max="100" aria-label="Âm lượng"></label><div class="music-progress"><input type="range" data-seek min="0" max="0" step="0.1" value="0" aria-label="Vị trí phát" disabled><small data-time>0:00 / 0:00</small></div><div class="music-modes"><button type="button" data-shuffle aria-pressed="false">Ngẫu nhiên: Tắt</button><button type="button" data-repeat>Lặp: Tất cả</button></div><label>Danh sách phát <select data-tracks aria-label="Chọn bài nhạc" data-no-i18n></select></label><button class="music-window" type="button" data-window>Nghe liên tục</button><p class="music-window-note">Mở cửa sổ nhạc riêng để nghe liên tục khi chuyển trang.</p><p class="music-msg" role="status"></p></div>';
  document.body.append(host);
  const q=s=>host.querySelector(s),panel=q(".music-panel"),open=q(".music-open"),play=q("[data-play]"),volume=q("input"),windowButton=q("[data-window]"),note=q(".music-window-note");
  const seek=q("[data-seek]"),select=q("[data-tracks]"),shuffleButton=q("[data-shuffle]"),repeatButton=q("[data-repeat]");
  let modes={shuffle:false,repeat:"all"},listSignature="",played=new Set();
  function syncModes(){const m=read(localStorage,modeKey);modes={shuffle:m?.shuffle===true,repeat:["all","one","off"].includes(m?.repeat)?m.repeat:"all"};modeLabels();}
  function modeLabels(){shuffleButton.textContent="Ngẫu nhiên: "+(modes.shuffle?"Bật":"Tắt");shuffleButton.setAttribute("aria-pressed",String(modes.shuffle));repeatButton.textContent="Lặp: "+({all:"Tất cả",one:"Một bài",off:"Tắt"}[modes.repeat]);}
  function saveModes(){write(localStorage,modeKey,modes);modeLabels();}
  syncModes();
  const audio=new Audio();audio.preload="none";
  let list=[],index=0,loaded="",chosenVolume=null,refreshing=false,leaving=false,external=false,enabled=false,first=true;
  let intent=false,pendingTime=0,lastSave=0,generation=0,popup=null;
  const bridgeRead=()=>bridge?read(localStorage,bridge):null;
  const initialRecord=standalone?bridgeRead():null;
  let saved=normalizeState(standalone?initialRecord?.state:read(sessionStorage,stateKey));
  if(!standalone){
    const transfer=bridgeRead();
    // A popup closed while this tab was navigating: prefer its newer stopped snapshot.
    const recent=normalizeState(transfer?.state);
    if(transfer?.status==="closed"&&recent&&(!saved||recent.updated>=saved.updated)){
      saved={...recent,playing:false};
      write(sessionStorage,stateKey,saved);
    }
  }
  // A session can be restored by the browser days later. Never autoplay stale intentions.
  if(saved&&Date.now()-saved.updated>12*60*60*1000)saved.playing=false;
  try{const stored=localStorage.getItem(volumeKey);if(stored!==null&&/^\d{1,3}$/.test(stored))chosenVolume=clamp(Number(stored),0,100);}catch{}
  if(saved)chosenVolume=saved.volume;
  function fmt(n){n=Math.floor(Math.max(0,Number(n)||0));return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");}
  function progress(){const valid=loaded===list[index]?.file&&Number.isFinite(audio.duration)&&audio.duration>0;
    const current=valid?audio.currentTime:pendingTime;seek.max=String(valid?audio.duration:0);seek.value=String(valid?current:0);seek.disabled=!valid||external||!enabled;
    q("[data-time]").textContent=fmt(current)+" / "+fmt(valid?audio.duration:0);}
  const safe=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function title(){q(".music-title").textContent=list[index]?.title||"Chưa có bài hát";
    const sig=JSON.stringify(list);if(sig!==listSignature){listSignature=sig;select.innerHTML=list.map((t,i)=>'<option value="'+i+'">'+(i+1)+'. '+safe(t.title)+'</option>').join("");}
    select.value=String(index);progress();
  }
  function expand(on){panel.hidden=!on;open.setAttribute("aria-expanded",String(on));}
  function controls(){
    play.textContent=external?"Mở cửa sổ nhạc":audio.paused?"Phát":"Tạm dừng";
    open.textContent=external?"♫ Nhạc đang mở":audio.paused?"♫ Nhạc nền":"♫ Đang phát";
    q("[data-prev]").disabled=q("[data-next]").disabled=volume.disabled=select.disabled=shuffleButton.disabled=repeatButton.disabled=external||!enabled;progress();
    windowButton.textContent=external?"Mở cửa sổ nhạc":"Nghe liên tục";
    if(!standalone)note.textContent=external?"Trình phát đang mở trong cửa sổ riêng.":"Mở cửa sổ nhạc riêng để nghe liên tục khi chuyển trang.";
  }
  function snapshot(playing=intent){
    const track=list[index];
    if(!track)return saved?{...saved,playing,updated:Date.now()}:null;
    const time=loaded===track.file&&Number.isFinite(audio.currentTime)?Math.max(audio.currentTime,pendingTime||0):pendingTime;
    return normalizeState({file:track.file,time,volume:Number(volume.value)||0,playing,updated:Date.now()});
  }
  function save(force=false,playing=intent){
    if(leaving&&!force||external&&!standalone)return;
    const now=Date.now();if(!force&&now-lastSave<1500)return;
    lastSave=now;const state=snapshot(playing);if(!state)return;saved=state;
    if(standalone){
      if(bridge)write(localStorage,bridge,{status:"open",at:now,state});
    }else write(sessionStorage,stateKey,state);
  }
  function stopMedia(){
    ++generation;audio.pause();audio.removeAttribute("src");audio.load();loaded="";
  }
  function disable(){
    intent=false;pendingTime=0;stopMedia();enabled=false;host.hidden=!standalone;
    if(standalone){q(".music-msg").textContent="Nhạc nền đang tắt.";play.disabled=true;q("[data-prev]").disabled=q("[data-next]").disabled=true;}
    save(true,false);controls();
  }
  function focusWindow(){
    if(!bridge)return;
    // Use the existing named window only after a genuine click; no auto-popups.
    try{
      if(!popup||popup.closed){
        if(external){
          popup=window.open("","store_music_"+id,"popup,width=430,height=550,resizable=yes");
          if(popup&&popup.location.href==="about:blank")popup.location.href="nhac.html#"+encodeURIComponent(id);
        }else popup=window.open("nhac.html#"+encodeURIComponent(id),"store_music_"+id,"popup,width=430,height=550,resizable=yes");
      }
      if(popup)popup.focus();
    }
    catch{}
    if(!popup)q(".music-msg").textContent="Trình duyệt đang chặn cửa sổ nhạc. Hãy cho phép cửa sổ bật lên.";
  }
  function openWindow(){
    if(external){focusWindow();return;}
    if(!bridge||!list.length)return;
    const state=snapshot();
    if(!write(localStorage,bridge,{status:"pending",at:Date.now(),state})){q(".music-msg").textContent="Không thể lưu trạng thái nhạc trên trình duyệt này.";return;}
    focusWindow();
    if(!popup){try{localStorage.removeItem(bridge);}catch{}return;}
    // The existing audio continues until the standalone player confirms it owns playback.
    q(".music-msg").textContent="Đang mở cửa sổ nhạc…";
  }
  function syncExternal(){
    if(standalone||!bridge)return;
    const record=bridgeRead(),active=popActive(record);
    if(active){
      if(!external){external=true;intent=false;stopMedia();q(".music-msg").textContent="";controls();}
      return;
    }
    if(external){
      external=false;intent=false;
      const last=normalizeState(record?.state);
      if(last){const sel=selectTrack(list,last);index=sel.index;pendingTime=sel.time;chosenVolume=last.volume;volume.value=String(last.volume);audio.volume=last.volume/100;title();}
      save(true,false);controls();
    }
  }
  async function start({resume=false}={}){
    const t=list[index];if(!t||!enabled||external)return;
    intent=true;const seq=++generation;
    if(loaded!==t.file){
      loaded=t.file;audio.src="assets/music/"+encodeURIComponent(t.file);
      if(pendingTime>0)try{audio.currentTime=resumeTime(pendingTime,audio.duration);}catch{}
    }
    q(".music-msg").textContent="";
    try{
      await audio.play();
      if(seq!==generation)return;
      save(true);
    }catch(error){
      if(seq!==generation)return;
      // Autoplay policy after full navigation: remember the position, allow an explicit click.
      if(error?.name==="NotAllowedError"&&resume){q(".music-msg").textContent="Bấm Phát để tiếp tục bài đang nghe.";save(true,true);}
      else{intent=false;q(".music-msg").textContent="Không phát được bài nhạc. Bạn có thể thử lại.";save(true,false);}
      controls();
    }
  }
  function choose(next,autoplay){
    if(!enabled||external||next<0||next>=list.length)return;
    intent=autoplay;pendingTime=0;stopMedia();index=next;title();save(true,autoplay);if(autoplay)start();
  }
  function move(delta,autoplay,ended=false){
    if(!list.length||external||!enabled)return;
    let next;
    if(modes.shuffle&&delta>0&&!(ended&&modes.repeat==="one")){
      played.add(list[index].file);
      let unused=list.map((t,i)=>({t,i})).filter(({t})=>!played.has(t.file));
      if(!unused.length){
        if(ended&&modes.repeat==="off")next=-1;
        else{played.clear();unused=list.map((t,i)=>({t,i})).filter(({i})=>i!==index);next=unused.length?unused[Math.floor(Math.random()*unused.length)].i:index;}
      }else next=unused[Math.floor(Math.random()*unused.length)].i;
    }else next=nextMusicIndex(index,list.length,delta,modes,ended);
    if(next<0){played.clear();intent=false;pendingTime=0;stopMedia();title();save(true,false);controls();return;}
    choose(next,autoplay);
  }
  select.onchange=()=>{played.clear();choose(Number(select.value),intent);};
  seek.oninput=()=>{if(!seek.disabled){pendingTime=0;audio.currentTime=clamp(Number(seek.value)||0,0,audio.duration);progress();save(true);}};
  shuffleButton.onclick=()=>{modes.shuffle=!modes.shuffle;played.clear();saveModes();};
  repeatButton.onclick=()=>{modes.repeat=({all:"one",one:"off",off:"all"})[modes.repeat];saveModes();};
  open.onclick=()=>expand(panel.hidden);
  q(".music-close").onclick=()=>expand(false);
  play.onclick=()=>{
    if(external){focusWindow();return;}
    if(audio.paused)start();
    else{intent=false;audio.pause();save(true,false);}
  };
  q("[data-prev]").onclick=()=>move(-1,intent);
  q("[data-next]").onclick=()=>move(1,intent);
  windowButton.onclick=openWindow;
  audio.addEventListener("loadedmetadata",()=>{
    if(pendingTime>0){try{audio.currentTime=resumeTime(pendingTime,audio.duration);pendingTime=0;}catch{}}
    progress();
  });
  audio.addEventListener("play",()=>{controls();save(true);});
  audio.addEventListener("pause",()=>controls());
  audio.addEventListener("timeupdate",()=>{progress();save();});
  audio.addEventListener("ended",()=>move(1,true,true));
  audio.addEventListener("error",()=>{if(loaded&&!leaving){q(".music-msg").textContent="Tệp nhạc không phát được.";intent=false;save(true,false);}});
  volume.oninput=()=>{chosenVolume=Number(volume.value);audio.volume=chosenVolume/100;try{localStorage.setItem(volumeKey,String(chosenVolume));}catch{}save(true);};
  if(standalone){
    host.hidden=false;expand(true);open.hidden=true;q(".music-close").hidden=true;windowButton.hidden=true;note.textContent="Giữ cửa sổ này mở khi mua sắm.";play.disabled=true;
    if(!bridge||!initialRecord||!["pending","open","closed"].includes(initialRecord.status)){q(".music-msg").textContent="Hãy mở cửa sổ nhạc từ cửa hàng.";return;}
    // Claim only the tab whose user opened this window.
    write(localStorage,bridge,{status:"open",at:Date.now(),state:saved});
    setInterval(()=>{if(!leaving&&bridge)write(localStorage,bridge,{status:"open",at:Date.now(),state:snapshot()});},5000);
  }else{
    syncExternal();
    
    setInterval(syncExternal,4000);
  }
  window.addEventListener("storage",event=>{if(event.key===bridge)syncExternal();if(event.key===modeKey)syncModes();});
  async function refresh(){
    if(refreshing||(!standalone&&document.hidden))return;refreshing=true;
    try{
      const {music}=await api("music");
      const tracks=Array.isArray(music?.tracks)?music.tracks.filter(t=>typeof t.title==="string"&&fileOK(t.file)):[];
      if(!music?.enabled||!tracks.length){disable();list=[];first=false;return;}
      enabled=true;host.hidden=false;play.disabled=false;
      if(first){
        first=false;list=tracks;
        const sel=selectTrack(list,saved);
        index=sel.index;pendingTime=sel.time;intent=sel.playing;
        volume.value=String(chosenVolume??clamp(Number(music.volume)||0,0,100));audio.volume=Number(volume.value)/100;
        title();controls();
        if(!external&&intent)start({resume:true});
      }else{
        const current=list[index]?.file;list=tracks;index=Math.max(0,list.findIndex(t=>t.file===current));
        if(current&&current!==list[index].file){stopMedia();intent=false;pendingTime=0;save(true,false);}
        volume.value=String(chosenVolume??clamp(Number(music.volume)||0,0,100));audio.volume=Number(volume.value)/100;
        title();controls();
      }
    }catch{disable();}finally{refreshing=false;}
  }
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){syncExternal();refresh();}else save(true);});
  document.addEventListener("store:maintenance",()=>{disable();});
  window.addEventListener("pagehide",()=>{
    if(standalone){if(bridge)write(localStorage,bridge,{status:"closed",at:Date.now(),state:snapshot(false)});}
    else save(true);
    leaving=true;audio.pause();
  });
  window.addEventListener("pageshow",event=>{if(event.persisted){leaving=false;syncExternal();if(intent&&!external&&enabled)start({resume:true});}});
  setInterval(refresh,standalone?15000:60000);await refresh();
}
