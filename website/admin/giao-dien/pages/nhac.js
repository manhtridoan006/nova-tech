import {api,escapeText as e} from "../../../dung-chung/js/core.js?v=29";
const size=n=>n>=1048576?(n/1048576).toFixed(1)+" MB":Math.round(n/1024)+" KB";
export default async function renderMusic({detail,signal}){
  let result=await api("admin-music");if(signal.aborted)return;
  let library=result.library||[],settings=result.settings,tracks=settings.tracks.map(t=>({...t})),busy=false,query="";
  const fileURL=f=>"assets/music/"+encodeURIComponent(f);
  detail.innerHTML=`<div class="music-admin"><section class="panel music-admin-card"><div class="music-admin-head"><div><h2>Nhạc nền cửa hàng</h2><p>Chọn playlist, âm lượng và quản lý tên bài nhạc.</p></div><label class="music-admin-enable"><input type="checkbox" data-enabled> Bật trình phát</label></div><div class="music-admin-metrics"><div><small>Thư viện</small><strong data-count></strong></div><div><small>Playlist</small><strong data-track-count></strong></div><div><small>Âm lượng mặc định</small><strong><output></output></strong><input type="range" min="0" max="100" data-volume aria-label="Âm lượng mặc định"></div></div><p role="status" aria-live="polite" data-status></p></section>
  <section class="panel music-admin-card"><div class="music-admin-head"><div><h3>Thư viện nhạc</h3><p>Tên bài được lưu ngay khi upload. Tệp vật lý vẫn dùng mã an toàn.</p></div><label class="button button-outline music-upload-label">Chọn MP3 / OGG<input type="file" accept=".mp3,.ogg,audio/mpeg,audio/ogg" data-upload></label><button class="button button-purple" data-upload-btn type="button">Tải lên</button></div><input data-search placeholder="Tìm bài hát hoặc tên tệp…" aria-label="Tìm bài hát"><div data-library></div><audio data-preview controls preload="none" hidden></audio><p class="module-hint">Tối đa 12 MB/file khi tải qua web. Chỉ dùng nhạc bạn sở hữu hoặc có quyền sử dụng. Có thể chép file hợp lệ vào assets/music.</p></section>
  <section class="panel music-admin-card"><div class="music-admin-head"><div><h3>Danh sách phát</h3><p>Tối đa 30 bài. Sắp xếp theo thứ tự phát.</p></div><button class="button button-purple" data-save type="button">Lưu cài đặt</button></div><div data-list></div></section></div>`;
  const q=s=>detail.querySelector(s),status=q("[data-status]"),volume=q("[data-volume]"),enabled=q("[data-enabled]"),preview=q("[data-preview]");
  enabled.checked=settings.enabled;volume.value=settings.volume;
  const msg=s=>{if(!signal.aborted)status.textContent=s;};
  function updateVolume(){q("output").textContent=volume.value+"%";}
  volume.oninput=updateVolume;updateVolume();
  function draw(){
    q("[data-count]").textContent=library.length+" bài";q("[data-track-count]").textContent=tracks.length+" / 30";
    const filtered=library.filter(f=>(f.title+" "+f.file).toLocaleLowerCase().includes(query.toLocaleLowerCase()));
    q("[data-library]").innerHTML=filtered.map(f=>{
      const added=tracks.some(t=>t.file===f.file);
      return `<article class="music-lib-row"><div class="music-lib-icon">♫</div><div class="music-lib-name"><strong data-no-i18n>${e(f.title)}</strong><small>${e(f.file)} · ${size(f.size)}</small></div><div class="music-lib-actions"><button type="button" class="button button-outline" data-preview-file="${e(f.file)}">Nghe thử</button><button type="button" class="button button-outline" data-rename="${e(f.file)}">Đổi tên</button><button type="button" class="button button-purple" data-add="${e(f.file)}" ${added?"disabled":""}>${added?"Đã thêm":"Thêm"}</button><button type="button" class="button button-outline" data-delete="${e(f.file)}" ${added?"disabled":""}>Xóa</button></div></article>`;
    }).join("")||'<p class="module-hint">Không có bài nhạc phù hợp.</p>';
    q("[data-list]").innerHTML=tracks.map((t,i)=>`<article class="music-playlist-row"><span>${i+1}</span><label><input data-title="${i}" aria-label="Tên bài ${i+1}" maxlength="100" value="${e(t.title)}"><small>${e(t.file)}</small></label><div class="music-lib-actions"><button type="button" class="button button-outline" data-up="${i}" ${i===0?"disabled":""}>↑</button><button type="button" class="button button-outline" data-down="${i}" ${i===tracks.length-1?"disabled":""}>↓</button><button type="button" class="button button-outline" data-remove="${i}">Bỏ bài</button></div></article>`).join("")||'<p class="module-hint">Chưa có bài nhạc. Thêm bài từ thư viện.</p>';
    q("[data-list]").querySelectorAll("[data-title]").forEach(el=>el.oninput=()=>tracks[+el.dataset.title].title=el.value);
  }
  async function run(button,operation){if(busy)return;busy=true;button.disabled=true;msg("Đang xử lý…");try{await operation();}catch(err){msg(err.message);}finally{busy=false;button.disabled=false;}}
  function apply(r){library=r.library||[];settings=r.settings;}
  function add(file){const t=library.find(f=>f.file===file);if(!t||tracks.some(x=>x.file===file))return;if(tracks.length>=30){msg("Tối đa 30 bài.");return;}tracks.push({file,title:t.title});draw();msg("Đã thêm, bấm Lưu cài đặt để áp dụng.");}
  q("[data-search]").oninput=ev=>{query=ev.target.value;draw();};
  q("[data-upload]").onchange=()=>{const f=q("[data-upload]").files[0];if(f)msg("Đã chọn "+f.name);};
  q("[data-upload-btn]").onclick=()=>run(q("[data-upload-btn]"),async()=>{
    const file=q("[data-upload]").files[0];if(!file||file.size>12*1024*1024)throw Error("Chọn tệp MP3/OGG tối đa 12 MB.");
    const form=new FormData();form.append("audio",file);
    const r=await api("admin-music",form);if(signal.aborted)return;
    apply(r);add(r.file);draw();q("[data-upload]").value="";msg("Đã tải và lưu tên bài. Bấm Lưu cài đặt để áp dụng playlist.");
  });
  q("[data-save]").onclick=()=>run(q("[data-save]"),async()=>{
    const r=await api("admin-music",{enabled:enabled.checked,volume:Number(volume.value),tracks});
    if(signal.aborted)return;apply(r);tracks=settings.tracks.map(t=>({...t}));draw();msg("Đã lưu cài đặt.");
  });
  q("[data-library]").onclick=event=>{
    const b=event.target.closest("button");if(!b||busy)return;
    if(b.dataset.add){add(b.dataset.add);return;}
    if(b.dataset.previewFile){preview.src=fileURL(b.dataset.previewFile);preview.hidden=false;preview.play().catch(()=>msg("Không phát được bản nghe thử."));return;}
    if(b.dataset.rename){
      const file=b.dataset.rename,t=library.find(f=>f.file===file);if(!t)return;
      const title=prompt("Tên hiển thị của bài nhạc",t.title);if(title===null)return;
      run(b,async()=>{const r=await api("admin-music",{op:"rename",file,title:title.trim()});if(signal.aborted)return;apply(r);const item=tracks.find(x=>x.file===file);if(item)item.title=title.trim();draw();msg("Đã lưu tên bài.");});return;
    }
    if(b.dataset.delete){
      const file=b.dataset.delete,t=library.find(f=>f.file===file);if(!t||!confirm("Xóa vĩnh viễn tệp "+t.title+" khỏi máy chủ?"))return;
      run(b,async()=>{if(preview.src.endsWith("/"+encodeURIComponent(file))){preview.pause();preview.removeAttribute("src");preview.load();preview.hidden=true;}const r=await api("admin-music",{op:"delete",file,confirm:true});if(signal.aborted)return;apply(r);draw();msg("Đã xóa tệp.");});
    }
  };
  q("[data-list]").onclick=event=>{const b=event.target.closest("button");if(!b||busy)return;
    if(b.hasAttribute("data-remove"))tracks.splice(+b.dataset.remove,1);
    else{const up=b.hasAttribute("data-up"),i=+(up?b.dataset.up:b.dataset.down),j=i+(up?-1:1);if(!Number.isInteger(i)||j<0||j>=tracks.length)return;[tracks[i],tracks[j]]=[tracks[j],tracks[i]];}draw();
  };
  signal.addEventListener("abort",()=>{preview.pause();preview.removeAttribute("src");preview.load();},{once:true});
  draw();
}
