// Chuyển từ trail.js của Blue Double Helix V10 sang ES module cho website.
// Blue Double Helix V10. Distances use CSS pixels, timing uses milliseconds.
const MAX_POINTS = 300, LIFETIME = 1800, WAVE = .065, ROTATION = .003;
const clamp = x => Math.max(0, Math.min(1, x));
const stops = [[0,140,245,255],[.22,20,210,255],[.50,15,140,255],[.78,25,85,255],[1,20,35,210]];
const palette = Array.from({length:256}, (_,i) => {
  const f = i / 255;
  let j=0;
  while (j < stops.length-2 && f > stops[j+1][0]) j++;
  const a=stops[j], b=stops[j+1];
  let u=clamp((f-a[0])/(b[0]-a[0]));
  u=u*u*(3-2*u);
  return 'rgb('+a.slice(1).map((v,k)=>Math.round(v+(b[k+1]-v)*u)).join(',')+')';
});

// Both the toolbar preview and the on-page trail use the same two strands.
function draw(ctx, shape, opts, time, originX=0, originY=0) {
  if (shape.length<2) return;
  ctx.save();
  ctx.translate(-originX,-originY);
  ctx.globalCompositeOperation='lighter';
  ctx.lineCap='butt'; ctx.lineJoin='round';
  const line=[];
  for (const side of [1,-1]) {
    for (let i=0;i<shape.length;i++) {
      const p=shape[i], ease=1-Math.exp(-p.d/18);
      const offset=side*p.taper*(opts.width*.5*Math.sin(p.d*WAVE-time*ROTATION)*ease+opts.gap*.5*(1-ease));
      line[i]={x:p.x+p.nx*offset,y:p.y+p.ny*offset};
    }
    // Traverse small groups of cubic segments in a single path to avoid
    // bright dots at individual sample joins and reduce canvas draw calls.
    for (let start=0;start<line.length-1;start+=4) {
      const end=Math.min(start+4,line.length-1);
      const p=shape[start], q=shape[end], alpha=(p.alpha+q.alpha)*.5;
      if (alpha<.004) continue;
      const taper=(p.taper+q.taper)*.5;
      ctx.beginPath();
      ctx.moveTo(line[start].x,line[start].y);
      for (let i=start;i<end;i++) {
        const b=line[Math.max(0,i-1)],a=line[i],z=line[i+1],r=line[Math.min(line.length-1,i+2)];
        ctx.bezierCurveTo(a.x+(z.x-b.x)/6,a.y+(z.y-b.y)/6,
                          z.x-(r.x-a.x)/6,z.y-(r.y-a.y)/6,z.x,z.y);
      }
      ctx.strokeStyle=palette[Math.round((p.f+q.f)*127.5)];
      ctx.lineWidth=7*taper+.2; ctx.globalAlpha=alpha*.07; ctx.stroke();
      ctx.lineWidth=3.5*taper+.1; ctx.globalAlpha=alpha*.14; ctx.stroke();
      ctx.lineWidth=1.5*taper+.08; ctx.globalAlpha=alpha*.98; ctx.stroke();
    }
  }
  ctx.restore();
}

function createPath() {
  let points=[], head=null, distance=0, remainder=0;
  function clear() {
    head=null; points=[]; distance=0; remainder=0;
  }
  function add(x,y,t,length) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (!head || t-head.t>=LIFETIME) {
      clear(); head={x,y,t,s:0}; points=[head]; return;
    }
    const spacing=length/(MAX_POINTS-1);
    const dx=x-head.x, dy=y-head.y, len=Math.hypot(dx,dy);
    if (len<.01) return;
    const count=Math.floor((remainder+len)/spacing);
    for (let i=Math.max(0,count-MAX_POINTS);i<count;i++) {
      const d=(i+1)*spacing-remainder, f=d/len;
      points.push({x:head.x+dx*f,y:head.y+dy*f,t:head.t+(t-head.t)*f,s:distance+d});
    }
    remainder=(remainder+len)%spacing;
    distance+=len;
    head={x,y,t,s:distance};
    if (points.length>=MAX_POINTS) points.splice(0,points.length-MAX_POINTS+1);
  }
  function sample(time, length) {
    if (!head || time-head.t>=LIFETIME) { clear(); return []; }
    points=points.filter(p=>time-p.t<LIFETIME && distance-p.s<=length);
    const raw=[head,...points.filter(p=>distance-p.s>.05).reverse()];
    if (raw.length<2) return [];
    // Symmetric smoothing over the full trail, with an anchored end point.
    const smooth=raw.map((p,i)=>{
      if (!i) return p;
      let sx=0,sy=0,sw=0;
      for (let j=Math.max(0,i-6);j<=Math.min(raw.length-1,i+6);j++) {
        const q=raw[j], weight=Math.max(0,1-Math.abs(q.s-p.s)/13);
        sx+=q.x*weight; sy+=q.y*weight; sw+=weight;
      }
      const blend=clamp((distance-p.s)/12);
      return {...p,x:p.x+(sx/sw-p.x)*blend,y:p.y+(sy/sw-p.y)*blend};
    });
    const actual=distance-raw[raw.length-1].s;
    let nx=0,ny=1;
    return smooth.map((p,i)=>{
      const a=smooth[Math.max(0,i-5)], b=smooth[Math.min(smooth.length-1,i+5)];
      const dx=a.x-b.x,dy=a.y-b.y,l=Math.hypot(dx,dy);
      if (l>.1) {
        let ax=-dy/l,ay=dx/l;
        if (i && ax*nx+ay*ny<0) { ax=-ax; ay=-ay; }
        nx=ax; ny=ay;
      }
      const d=distance-p.s, f=clamp(d/length);
      const taper=Math.pow(1-f,1.2)*Math.pow(clamp((actual-d)/Math.min(60,actual)),.65);
      const alpha=Math.pow(clamp(1-(time-p.t)/LIFETIME),.8)*taper;
      return {x:p.x,y:p.y,nx,ny,d,f,taper,alpha};
    });
  }
  return {add, sample, clear};
}
export { createPath, draw, LIFETIME, MAX_POINTS };
