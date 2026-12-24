// Canvas nhẹ: không tạo hàng chục DOM node; sprite được vẽ một lần, giới hạn 30 FPS.
export function createSeasonParticles(){
  let canvas=null,ctx=null,frame=0,last=0,items=[],sprites=[],width=0,height=0,config=null;
  const small=matchMedia("(max-width: 700px)");
  const rand=(a,b)=>a+Math.random()*(b-a);
  let flagImage;
  function makeSprite(symbol,color){
    const sprite=document.createElement("canvas");sprite.width=sprite.height=48;
    const c=sprite.getContext("2d");if(!c)return sprite;
    // Cờ là asset riêng, không phụ thuộc font emoji của Windows.
    if(symbol==="🇻🇳"){
      // Vẽ dự phòng ngay, sau đó dùng ảnh PNG khi giải mã hoàn tất.
      c.fillStyle="#DA251D";c.fillRect(3,10,42,28);
      c.fillStyle="#FFFF00";c.beginPath();
      for(let i=0;i<10;i++){
        const angle=-Math.PI/2+i*Math.PI/5,r=i%2===0?8.4:8.4*(3-Math.sqrt(5))/2;
        const x=24+Math.cos(angle)*r,y=24+Math.sin(angle)*r;
        if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.closePath();c.fill();
      if(!flagImage){flagImage=new Image();flagImage.src="assets/brand/co-viet-nam.png";}
      const paint=()=>{if(flagImage.naturalWidth){c.clearRect(0,0,48,48);c.drawImage(flagImage,3,10,42,28);}};
      if(flagImage.complete)paint();else flagImage.addEventListener("load",paint,{once:true});
      return sprite;
    }
    c.font="30px system-ui, 'Segoe UI Emoji', sans-serif";c.textAlign="center";c.textBaseline="middle";c.fillStyle=color;c.fillText(symbol,24,24);
    return sprite;
  }
  function resize(){
    if(!canvas||!config)return;
    width=window.innerWidth;height=window.innerHeight;
    const dpr=Math.min(1.5,window.devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const count=Math.min(small.matches?18:40,Math.max(8,Math.floor(config.density)));
    items=Array.from({length:count},()=>particle(true));
  }
  function particle(initial){
    return {x:rand(0,width),y:initial?rand(0,height):-30,size:rand(13,28),vy:rand(19,56)*config.speed,vx:rand(-12,12),phase:rand(0,Math.PI*2),opacity:rand(.42,.9),sprite:sprites[Math.floor(Math.random()*sprites.length)]};
  }
  function tick(t){
    if(!canvas||!config)return;
    frame=requestAnimationFrame(tick);
    if(last&&t-last<32)return;
    const dt=last?Math.min(.08,(t-last)/1000):.033;last=t;
    ctx.clearRect(0,0,width,height);
    for(let i=0;i<items.length;i++){
      const p=items[i];p.y+=p.vy*dt;p.x+=(p.vx+Math.sin(t/1000+p.phase)*12)*dt;
      if(p.y>height+35)items[i]=particle(false);
      else {
        if(p.x>width+30)p.x=-25;if(p.x<-30)p.x=width+25;
        ctx.globalAlpha=p.opacity;ctx.drawImage(p.sprite,p.x,p.y,p.size,p.size);
      }
    }
    ctx.globalAlpha=1;
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;last=0;items=[];sprites=[];config=null;
    window.removeEventListener("resize",resize);canvas?.remove();canvas=ctx=null;
  }
  function start(options){
    stop();if(!options?.symbols?.length)return;
    config=options;canvas=document.createElement("canvas");canvas.className="season-canvas";canvas.setAttribute("aria-hidden","true");
    ctx=canvas.getContext("2d");if(!ctx){stop();return;}
    sprites=options.symbols.map(s=>makeSprite(s,options.color));
    document.body.append(canvas);resize();window.addEventListener("resize",resize,{passive:true});frame=requestAnimationFrame(tick);
  }
  return {start,stop};
}
