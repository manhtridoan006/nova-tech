// Hộp cắt hình vuông; ảnh đầu ra 512×512, không gửi ảnh gốc.
export function createAvatarCropper({root,t,onApply,signal}) {
  const dialog=document.createElement("dialog");
  dialog.className="avatar-crop-dialog";
  dialog.setAttribute("aria-labelledby","avatar-crop-title");
  dialog.innerHTML=`<div class="crop-heading"><h2 id="avatar-crop-title">${t("Cắt ảnh đại diện","Crop profile picture")}</h2><button type="button" data-cancel aria-label="${t("Đóng","Close")}">×</button></div>
    <p class="crop-help">${t("Kéo ảnh để chọn vùng, phóng to và xem trước trong khung tròn.","Drag to position, zoom and preview the circular crop.")}</p>
    <div class="crop-workspace"><canvas width="512" height="512" aria-label="${t("Vùng ảnh được cắt","Crop area")}" tabindex="0"></canvas><div class="crop-circle" aria-hidden="true"></div></div>
    <div class="crop-sliders"><label>${t("Thu phóng","Zoom")}<input data-zoom type="range" min="1" max="4" step=".01" value="1"></label>
      <label>${t("Ngang","Horizontal")}<input data-x type="range" min="-100" max="100" value="0"></label>
      <label>${t("Dọc","Vertical")}<input data-y type="range" min="-100" max="100" value="0"></label></div>
    <p class="crop-error" role="alert"></p><div class="crop-actions"><button class="button" type="button" data-cancel>${t("Hủy","Cancel")}</button><button class="button button-purple" type="button" data-apply>${t("Dùng ảnh này","Use this photo")}</button></div>`;
  root.append(dialog);
  const canvas=dialog.querySelector("canvas"),ctx=canvas.getContext("2d",{alpha:false});
  const zoom=dialog.querySelector("[data-zoom]"),x=dialog.querySelector("[data-x]"),y=dialog.querySelector("[data-y]");
  const apply=dialog.querySelector("[data-apply]"),error=dialog.querySelector(".crop-error");
  let image=null,source="",generation=0,drag=null;
  const dispose=()=>{if(source)URL.revokeObjectURL(source);source="";image=null;drag=null;};
  function geometry(){
    const side=512,scale=side/Math.min(image.naturalWidth,image.naturalHeight)*Number(zoom.value);
    const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
    return {w,h,dx:(side-w)/2+Number(x.value)/100*(w-side)/2,dy:(side-h)/2+Number(y.value)/100*(h-side)/2};
  }
  function draw(){
    if(!image)return;
    const {w,h,dx,dy}=geometry();
    ctx.fillStyle="#fff";ctx.fillRect(0,0,512,512);
    ctx.drawImage(image,dx,dy,w,h);
  }
  for(const input of [zoom,x,y])input.addEventListener("input",draw);
  canvas.onpointerdown=e=>{if(!image)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,cx:e.clientX,cy:e.clientY,x:Number(x.value),y:Number(y.value)};};
  canvas.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId||!image)return;
    const {w,h}=geometry(),ratio=512/canvas.clientWidth;
    if(w>512)x.value=Math.max(-100,Math.min(100,drag.x+(e.clientX-drag.cx)*ratio*200/(w-512)));
    if(h>512)y.value=Math.max(-100,Math.min(100,drag.y+(e.clientY-drag.cy)*ratio*200/(h-512)));
    draw();
  };
  canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};
  canvas.onkeydown=e=>{
    if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key))return;
    e.preventDefault();
    if(e.key==="ArrowLeft"||e.key==="ArrowRight")x.value=Number(x.value)+(e.key==="ArrowLeft"?-5:5);
    else y.value=Number(y.value)+(e.key==="ArrowUp"?-5:5);
    draw();
  };
  dialog.querySelectorAll("[data-cancel]").forEach(b=>b.onclick=()=>dialog.close());
  dialog.addEventListener("close",()=>{generation++;dispose();apply.disabled=false;});
  apply.onclick=()=>{
    if(!image||apply.disabled)return;
    apply.disabled=true;error.textContent="";
    const request=generation;
    canvas.toBlob(blob=>{
      if(request!==generation||signal?.aborted)return;
      if(!blob){error.textContent=t("Không thể tạo ảnh, thử file khác.","Unable to create image.");apply.disabled=false;return;}
      onApply(new File([blob],"avatar.jpg",{type:"image/jpeg"}));
      dialog.close();
    },"image/jpeg",.9);
  };
  signal?.addEventListener("abort",()=>{generation++;if(dialog.open)dialog.close();dispose();},{once:true});
  return async function open(file){
    generation++;const request=generation;dispose();
    if(!file||file.size>12*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error(t("Chọn JPG, PNG hoặc WebP tối đa 12 MB.","Choose JPG, PNG or WebP up to 12 MB."));
    source=URL.createObjectURL(file);
    const candidate=new Image();candidate.src=source;
    try{await candidate.decode();}catch{if(request===generation){dispose();throw new Error(t("Không đọc được ảnh.","Cannot decode image."));}return;}
    if(request!==generation||signal?.aborted)return;
    if(!candidate.naturalWidth||!candidate.naturalHeight||candidate.naturalWidth>6000||candidate.naturalHeight>6000||candidate.naturalWidth*candidate.naturalHeight>24000000){dispose();throw new Error(t("Ảnh tối đa 6000 px mỗi chiều và 24 triệu điểm ảnh.","Image must be at most 6000 px per side and 24 MP."));}
    image=candidate;zoom.value="1";x.value=y.value="0";error.textContent="";draw();dialog.showModal();
  };
}
