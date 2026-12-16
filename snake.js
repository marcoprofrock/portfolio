// The type snake on the desktop home (Marco, 07.10.2026): "marco pröfrock" in Serie 57 Medium, white on a black band,
// in the empty right half. A mouse that sweeps across it knocks the cord away. The physics and drawing are taken
// unchanged from the snake lab (tmp/snake-lab/index.html), with Marco's settings from it; coordinates are those of the
// 1920 × 1080 home drawing.
(()=>{
const W=1920,H=1080;
// 16.12.2026: a little smaller (Marco) — size 188 instead of 209 (−10 %); band, letters and cord scale with it.
const S={text:'marco pröfrock',upper:false,font:'Serie57ArchiveMedium',size:188,tracking:0,bold:0.25,baseline:0.05,
 band:0.96,pad:0,contour:0,mode:'random',seed:232,curl:0,wave:4.2,x:868,y:110,w:1095,h:596,showRegion:false,avoid:true,drawn:null,
 hit:5,strength:0.7,ret:0,damp:0.97,friction:0.025,stick:0.15,keepGap:26.38,vmax:0.08,projRounds:12,walls:'page',bounce:0.21,solid:true,bend:1.69,iter:11,gravity:0,pin:'none'};
// The walls are the edges of the window, in drawing units: the drawing is 16:9, the window often is not.
let cv,ctx,svg,mouse=null,mprev=null,run=0,view=[0,0,W,H],origin=[0,0];
// ---------- layout of the type ----------
let glyphs=[],L=0,band=0,rest=[],P=[],Q=[],seg=4;
function font(){return `400 ${S.size}px ${S.font}`}
function layout(){
 ctx.font=font();const t=S.upper?S.text.toUpperCase():S.text,tr=S.tracking*S.size,pad=S.pad*S.size;glyphs=[];
 for(let i=0;i<t.length;i++){const x=ctx.measureText(t.slice(0,i)).width+tr*i,w=ctx.measureText(t[i]).width;glyphs.push({ch:t[i],s0:pad+x,s1:pad+x+w+tr,c:pad+x+w/2})}
 const textW=t.length?glyphs.at(-1).s1-tr:0;L=Math.max(textW+2*pad,band);
}
// seeded random
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function worm(r){
 const m=band/2+4,x0=S.x+m,y0=S.y+m,x1=S.x+S.w-m,y1=S.y+S.h-m,cx=(x0+x1)/2,cy=(y0+y1)/2;
 let x=x0+r()*(x1-x0),y=y0+r()*(y1-y0),a=r()*Math.PI*2;const pts=[[x,y]],n=Math.ceil(L/seg);
 const f1=1/(band*S.wave*0.6),f2=1/(band*S.wave*0.27),p1=r()*7,p2=r()*7,kmax=1/(band*0.62);
 for(let i=1;i<=n;i++){
  const s=i*seg;let k=S.curl*kmax*(0.7*Math.sin(s*f1+p1)+0.45*Math.sin(s*f2+p2));
  const lx=x+Math.cos(a)*band*1.6,ly=y+Math.sin(a)*band*1.6;
  if(lx<x0||lx>x1||ly<y0||ly>y1){const tx=cx-x,ty=cy-y,cr=Math.cos(a)*ty-Math.sin(a)*tx;k+=Math.sign(cr||1)*kmax*0.9}
  k=Math.max(-kmax,Math.min(kmax,k));a+=k*seg;x+=Math.cos(a)*seg;y+=Math.sin(a)*seg;pts.push([x,y]);
 }
 return pts;
}
function score(p){
 let s=0;const step=3,gap=Math.ceil(band*3/seg);
 for(const [x,y] of p){if(x<S.x||x>S.x+S.w||y<S.y||y>S.y+S.h)s+=3}
 if(S.avoid)for(let i=0;i<p.length;i+=step)for(let j=i+gap;j<p.length;j+=step){const dx=p[i][0]-p[j][0],dy=p[i][1]-p[j][1];if(dx*dx+dy*dy<band*band*1.1)s++}
 return s;
}
function resample(pts,len){
 const out=[pts[0].slice()];let acc=0,need=seg;
 for(let i=1;i<pts.length&&out.length*seg<len+seg;i++){
  let [ax,ay]=pts[i-1];const [bx,by]=pts[i];let d=Math.hypot(bx-ax,by-ay);
  while(d>=need){const t=need/d;ax+=(bx-ax)*t;ay+=(by-ay)*t;out.push([ax,ay]);d-=need;need=seg}
  need-=d;
 }
 while((out.length-1)*seg<len){const a=out.at(-2)||[out[0][0]-1,out[0][1]],b=out.at(-1),d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;out.push([b[0]+(b[0]-a[0])/d*seg,b[1]+(b[1]-a[1])/d*seg])}
 return out;
}
function build(){
 band=S.size*S.band;layout();
 if(S.mode==='drawn'&&S.drawn&&S.drawn.length>1)rest=resample(S.drawn,L);
 else{let best,bs=1e9;for(let c=0;c<(S.avoid?40:10);c++){const p=worm(rng(S.seed*977+c)),sc=score(p);if(sc<bs){bs=sc;best=p}if(!sc)break}rest=best}
 P=rest.map(p=>p.slice());Q=rest.map(p=>p.slice());calm=0;
}

// ---------- physics ----------
let calm=0,hitAt=-1;
function step(){
 const n=P.length,rad=band/2+S.hit;let mv=null,hit=false,hitD=0,hitI=-1;
 if(mouse&&mprev){mv=[mouse[0]-mprev[0],mouse[1]-mprev[1]];const l=Math.hypot(...mv),max=120;if(l>max){mv[0]*=max/l;mv[1]*=max/l}}
 // asleep once it has come to rest: nothing moves until the mouse hits it again
 if(calm>30&&!(mv&&(mv[0]||mv[1]))){mprev=mouse&&mouse.slice();return}
 const old=P.map(p=>p.slice());let energy=0;
 for(let i=0;i<n;i++){
  const p=P[i],q=Q[i],vx=(p[0]-q[0])*S.damp,vy=(p[1]-q[1])*S.damp;
  p[0]+=vx+(rest[i][0]-p[0])*S.ret;p[1]+=vy+(rest[i][1]-p[1])*S.ret+S.gravity*0.3;
  if(mv&&(mv[0]||mv[1])){const d=distSeg(p,mprev,mouse);if(d<rad){const f=S.strength*(1-d/rad)**0.7;p[0]+=mv[0]*f;p[1]+=mv[1]*f;if(!hit||d<hitD){hitD=d;hitI=i}hit=true}}
  energy+=(p[0]-old[i][0])**2+(p[1]-old[i][1])**2;
 }
 const pred=P.map(p=>p.slice()),pin=i=>(S.pin!=='none'&&i===0)||(S.pin==='both'&&i===n-1);
 const box=S.walls==='none'?null:(m=>S.walls==='region'?[S.x+m,S.y+m,S.x+S.w-m,S.y+S.h-m]:[view[0]+m,view[1]+m,view[2]-m,view[3]-m])(band/2);
 const walls=()=>{if(box)for(const p of P){p[0]=Math.max(box[0],Math.min(box[2],p[0]));p[1]=Math.max(box[1],Math.min(box[3],p[1]))}if(keep)for(const p of P)keepOut(p)};
 for(let it=0;it<S.iter;it++){
  for(let i=1;i<n;i++){const a=P[i-1],b=P[i],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1e-6,k=(d-seg)/d;
   const wa=pin(i-1)?0:pin(i)?1:.5,wb=1-wa;a[0]+=dx*k*wa;a[1]+=dy*k*wa;b[0]-=dx*k*wb;b[1]-=dy*k*wb}
  if(S.bend>0)stiffen(n,pin);
  if(S.solid)collide(n,pin);
  walls();
  for(let i=0;i<n;i++)if(pin(i)){P[i][0]=rest[i][0];P[i][1]=rest[i][1]}
 }
 // the cord never stretches: what project() leaves over is laid link by link, outwards from the point the mouse
 // touched last (the middle until it is touched, or a pinned start), so the rest follows it like a pulled rope
 if(hitI>=0)hitAt=hitI;const lead=hitAt>=0?hitAt:n>>1;
 const o=S.pin==='none'?lead:0,link=(i,j)=>{const a=P[j],b=P[i],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1e-6;b[0]=a[0]+dx/d*seg;b[1]=a[1]+dy/d*seg};
 const exact=()=>{for(let i=o+1;i<n;i++)link(i,i-1);for(let i=o-1;i>=0;i--)link(i,i+1)};
 // 16.12.2026 (Marco: "realistischer … wie wegschubsen, folgt dem Impuls und wird langsamer"):
 // - lengths: project() puts every link back to exactly 4 px with the smallest move of all points together; the rest
 //   (where the cord is squeezed hard) is then laid from the point the mouse touched last, not from the middle. Laying
 //   from the middle every frame had swung the ends like a whip, 40–70 px a frame — that was the endless twitching.
 // - speed comes from where the points really end up; the energy cap below keeps it from growing.
 // - softer push: strength 0.7 (was 1.1), top speed 0.08 band a frame (was 0.3), damping 0.97 (was 0.953), sliding
 //   friction 0.025, and a point slower than 0.15 a frame (≈ 9 px/s) sticks. A push glides out in about 1.6 s.
 // The snake as it was: tmp/before-archive-tiles-20261216/snake.js.
 project(n,pin);if(S.solid){collide(n,pin);project(n,pin)}exact();
 walls();
 let top=0;const vmax=band*S.vmax,vel=[];
 for(let i=0;i<n;i++){const p=P[i];let vx=p[0]-old[i][0],vy=p[1]-old[i][1];
  // at an edge: a hard hit bounces back, a slow one just stops there, and friction slows the sliding along it
  if(box){const lim=1.5+S.gravity;
   if(p[0]<=box[0]+.01||p[0]>=box[2]-.01){vx=Math.abs(vx)>lim?-vx*S.bounce:0;vy*=0.8}
   if(p[1]<=box[1]+.01||p[1]>=box[3]-.01){vy=Math.abs(vy)>lim?-vy*S.bounce:0;vx*=0.8}}
  const v=Math.hypot(vx,vy);if(v>vmax){vx*=vmax/v;vy*=vmax/v}vel.push([vx,vy])}
 // Realistic push (Marco, 16.12.2026): the rules (length, bend, solid, walls) may hand the momentum along the cord,
 // but never add to it — the snake only gains speed from the mouse. Their corrections had come back as speed and
 // set it twitching again seconds after a push. Then sliding friction takes a fixed amount off every point's speed,
 // like something shoved across a table: it follows the push, slows down and comes to a real stop.
 {let after=0;for(const [vx,vy] of vel)after+=vx*vx+vy*vy;if(after>energy&&after>0){const k=Math.sqrt(energy/after);for(const v of vel){v[0]*=k;v[1]*=k}}}
 for(let i=0;i<n;i++){const p=P[i];let [vx,vy]=vel[i];const v=Math.hypot(vx,vy),slow=v>S.friction&&v>=S.stick?(v-S.friction)/v:0;vx*=slow;vy*=slow;
  top=Math.max(top,v*slow);Q[i][0]=p[0]-vx;Q[i][1]=p[1]-vy}
 calm=hit||top>0.08?0:calm+1;
 // falling asleep: every link laid once at exactly its length (at rest the rules leave it a hair off, < 0.2 px)
 if(calm===30){exact();walls();for(let i=0;i<n;i++){Q[i][0]=P[i][0];Q[i][1]=P[i][1]}}
 mprev=mouse&&mouse.slice();
}
// The cord is solid: two stretches that are far apart along the cord keep at least one band width between their
// centre lines, so the snake can lie against itself but never across itself.
// The band cannot bend tighter than its own half width (× Biegesteifigkeit): two points a stretch s apart along the
// cord stay at least the chord of that smallest circle apart, checked over several distances so it holds at every scale.
function stiffen(n,pin){
 const r=band/2*S.bend,max=Math.floor(Math.PI*r/seg);
 for(let m=2;m<=max;m*=2){const c=2*r*Math.sin(m*seg/(2*r));
  for(let i=0;i+m<n;i++){const a=P[i],b=P[i+m],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1e-6;if(d>=c)continue;
   const k=(c-d)/d,wa=pin(i)?0:pin(i+m)?1:.5,wb=1-wa;a[0]-=dx*k*wa;a[1]-=dy*k*wa;b[0]+=dx*k*wb;b[1]+=dy*k*wb}}
}
function collide(n,pin){
 const cs=band,grid=new Map(),gap=Math.ceil(band*1.6/seg),min2=band*band;
 for(let i=0;i<n;i++){const k=Math.floor(P[i][0]/cs)+','+Math.floor(P[i][1]/cs);(grid.get(k)||grid.set(k,[]).get(k)).push(i)}
 for(let i=0;i<n;i++){const a=P[i],gx=Math.floor(a[0]/cs),gy=Math.floor(a[1]/cs);
  for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){const c=grid.get((gx+ox)+','+(gy+oy));if(!c)continue;
   for(const j of c){if(j<i+gap)continue;const b=P[j],dx=b[0]-a[0],dy=b[1]-a[1],d2=dx*dx+dy*dy;if(d2>=min2)continue;
    const d=Math.sqrt(d2)||1e-6,k=(band-d)/d,wa=pin(i)?0:pin(j)?1:.5,wb=1-wa;a[0]-=dx*k*wa;a[1]-=dy*k*wa;b[0]+=dx*k*wb;b[1]+=dy*k*wb}}}
}
// The intro text and the portrait lie in an invisible box the snake cannot enter (Marco, 16.12.2026: "eine unsichtbare
// box um text und bild … so dass das nie verdeckt wird"). Measured from the page itself on every frame: the portrait
// and every text no higher than 120 above it ("hi :)" at the top stays out). The band keeps half its width plus the
// page margin (26.38) from it; a point that gets in leaves by the nearest side, round at the corners like the band.
let keep=null;
function measureKeep(){
 const img=svg?.querySelector('image');if(!img){keep=null;return}
 const r0=svg.getBoundingClientRect(),k=r0.width/W,rect=n=>{const r=n.getBoundingClientRect();return[(r.left-r0.left)/k,(r.top-r0.top)/k,(r.right-r0.left)/k,(r.bottom-r0.top)/k]};
 const im=rect(img),parts=[im,...[...svg.querySelectorAll('text')].map(rect).filter(r=>r[2]>r[0]&&r[1]>=im[1]-120)];
 keep=[Math.min(...parts.map(r=>r[0])),Math.min(...parts.map(r=>r[1])),Math.max(...parts.map(r=>r[2])),Math.max(...parts.map(r=>r[3]))];
}
function keepOut(p){
 const R=band/2+S.keepGap,[x0,y0,x1,y1]=keep,cx=Math.max(x0,Math.min(x1,p[0])),cy=Math.max(y0,Math.min(y1,p[1]));
 const dx=p[0]-cx,dy=p[1]-cy,d=Math.hypot(dx,dy);if(d>=R)return;
 if(d>0){p[0]=cx+dx/d*R;p[1]=cy+dy/d*R;return}
 const l=p[0]-x0,r=x1-p[0],t=p[1]-y0,b=y1-p[1],m=Math.min(l,r,t,b);
 if(m===l)p[0]=x0-R;else if(m===r)p[0]=x1+R;else if(m===t)p[1]=y0-R;else p[1]=y1+R;
}
// Every link back to exactly its length with the smallest possible move of all points together (a few Newton rounds,
// each one tridiagonal system along the cord). Laying the links one after another from a single point instead swung
// the far ends like a whip: a hair of error near the start became 40–70 px at an end 1300 px away.
function project(n,pin){
 const m=n-1,u=new Float64Array(m*2),C=new Float64Array(m),a=new Float64Array(m),b=new Float64Array(m),c=new Float64Array(m),lam=new Float64Array(m),w=i=>pin(i)?0:1;
 for(let round=0;round<(S.projRounds||4);round++){
  let worst=0;
  for(let j=0;j<m;j++){const dx=P[j+1][0]-P[j][0],dy=P[j+1][1]-P[j][1],d=Math.hypot(dx,dy)||1e-6;u[2*j]=dx/d;u[2*j+1]=dy/d;C[j]=d-seg;worst=Math.max(worst,Math.abs(C[j]))}
  if(worst<1e-3)break;
  for(let j=0;j<m;j++){b[j]=w(j)+w(j+1)||1e-9;
   a[j]=j>0?-w(j)*(u[2*j-2]*u[2*j]+u[2*j-1]*u[2*j+1]):0;
   c[j]=j<m-1?-w(j+1)*(u[2*j]*u[2*j+2]+u[2*j+1]*u[2*j+3]):0}
  // Thomas algorithm
  for(let j=1;j<m;j++){const f=a[j]/b[j-1];b[j]-=f*c[j-1];C[j]-=f*C[j-1]}
  lam[m-1]=C[m-1]/b[m-1];for(let j=m-2;j>=0;j--)lam[j]=(C[j]-c[j]*lam[j+1])/b[j];
  const G=new Float64Array(n*2),base=P.map(p=>p.slice());
  for(let i=0;i<n;i++){const wi=w(i);if(!wi)continue;let gx=0,gy=0;
   if(i>0){gx+=lam[i-1]*u[2*i-2];gy+=lam[i-1]*u[2*i-1]}
   if(i<m){gx-=lam[i]*u[2*i];gy-=lam[i]*u[2*i+1]}
   G[2*i]=wi*gx;G[2*i+1]=wi*gy}
  // a full step can overshoot where the cord is squeezed hard: halve it until the worst link gets better
  for(let t=1,tries=0;;t/=2,tries++){
   for(let i=0;i<n;i++){P[i][0]=base[i][0]-G[2*i]*t;P[i][1]=base[i][1]-G[2*i+1]*t}
   let e=0;for(let j=0;j<m;j++)e=Math.max(e,Math.abs(Math.hypot(P[j+1][0]-P[j][0],P[j+1][1]-P[j][1])-seg));
   if(e<worst||tries>5)break}
 }
}
function distSeg(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t)}

// ---------- drawing ----------
let cum=[];
function measure(){cum=[0];for(let i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]))}
function at(s){s=Math.max(0,Math.min(cum.at(-1),s));let lo=0,hi=cum.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(cum[m]<=s)lo=m;else hi=m}
 const t=(s-cum[lo])/((cum[hi]-cum[lo])||1),a=P[lo],b=P[hi];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0])]}
function path(s0,s1){ctx.beginPath();const a=at(s0);ctx.moveTo(a[0],a[1]);for(let i=0;i<cum.length;i++)if(cum[i]>s0&&cum[i]<s1)ctx.lineTo(P[i][0],P[i][1]);const b=at(s1);ctx.lineTo(b[0],b[1])}
function glyph(g){if(g.ch===' ')return;const [x,y,a]=at(g.c);ctx.save();ctx.translate(x,y);ctx.rotate(a);
 const off=capH/2+S.baseline*S.size;if(S.bold){ctx.lineWidth=S.bold;ctx.strokeText(g.ch,0,off)}ctx.fillText(g.ch,0,off);ctx.restore()}
let capH=0;
function draw(k){
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(k,0,0,k,origin[0],origin[1]);measure();const end=cum.at(-1);
 if(S.showRegion){ctx.save();ctx.setLineDash([8,8]);ctx.strokeStyle='#f0f';ctx.lineWidth=1;ctx.strokeRect(S.x,S.y,S.w,S.h);ctx.restore()}
 ctx.font=font();ctx.textAlign='center';ctx.lineCap=ctx.lineJoin='round';
 const t=S.upper?'H':'x';capH=ctx.measureText(t).actualBoundingBoxAscent;
 // chunk by chunk, so a later stretch of the snake lies on top of an earlier one where it crosses
 const b=[0,...glyphs.map(g=>g.s0).filter(s=>s>0),end],reach=band/2+S.contour+2;
 for(let k=0;k<b.length-1;k++){
  const s0=b[k],s1=b[k+1],back=Math.max(0,s0-reach);
  if(S.contour>0){ctx.strokeStyle='#fff';ctx.lineWidth=band+2*S.contour;path(s0,s1);ctx.stroke()}
  ctx.strokeStyle='#000';ctx.lineWidth=band;path(back,s1);ctx.stroke();
  ctx.fillStyle=ctx.strokeStyle='#fff';
  for(const g of glyphs)if(g.c>back-S.size&&g.c<s1+S.size*0.5&&g.s0<=s1)glyph(g);
 }
}

// The snake as it lies right now, as an SVG of the visible window (Marco, 08.10., for the page /marco/): the band
// chunk by chunk and each letter as an outline, in the same order the canvas paints them. glyphPath(ch,y) returns
// the outline of one letter centred on its spot, with its baseline at y.
window.homeSnakeSVG=glyphPath=>{
 measure();const end=cum.at(-1),f=n=>+n.toFixed(2),[x0,y0,x1,y1]=view;
 const line=(s0,s1)=>{const a=at(s0),b=at(s1),pts=[[a[0],a[1]]];for(let i=0;i<cum.length;i++)if(cum[i]>s0&&cum[i]<s1)pts.push(P[i]);pts.push([b[0],b[1]]);
  return 'M'+pts.map(p=>f(p[0])+' '+f(p[1])).join('L')};
 const off=capH/2+S.baseline*S.size,out=[],bounds=[0,...glyphs.map(g=>g.s0).filter(s=>s>0),end],reach=band/2+S.contour+2;
 for(let k=0;k<bounds.length-1;k++){
  const s0=bounds[k],s1=bounds[k+1],back=Math.max(0,s0-reach);
  out.push(`<path d="${line(back,s1)}" fill="none" stroke="#000" stroke-width="${f(band)}" stroke-linecap="round" stroke-linejoin="round"/>`);
  for(const g of glyphs)if(g.ch!==' '&&g.c>back-S.size&&g.c<s1+S.size*0.5&&g.s0<=s1){const [x,y,a]=at(g.c);
   out.push(`<path transform="translate(${f(x)} ${f(y)}) rotate(${f(a*180/Math.PI)})" d="${glyphPath(g.ch,off)}" fill="#fff" stroke="#fff" stroke-width="${S.bold}"/>`)}
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(x0)} ${f(y0)} ${f(x1-x0)} ${f(y1-y0)}" width="${f(x1-x0)}" height="${f(y1-y0)}">\n${out.join('\n')}\n</svg>\n`;
};
// The bare geometry of the snake as it lies now, for /marco/ to build one cut-out path from: the centre line, the
// band width, and where each letter sits (centre, angle) with the baseline offset the canvas uses.
window.homeSnakeShape=()=>{
 measure();
 return {view:view.slice(),band,size:S.size,bold:S.bold,off:capH/2+S.baseline*S.size,line:P.map(p=>p.slice()),
  letters:glyphs.filter(g=>g.ch!==' ').map(g=>{const [x,y,a]=at(g.c);return {ch:g.ch,x,y,a}})};
};
const onMove=e=>{if(!svg)return;const r=svg.getBoundingClientRect(),k=r.width/W;mouse=[(e.clientX-r.left)/k,(e.clientY-r.top)/k]};
const onLeave=()=>{mouse=null;mprev=null};
// Mounted by app.js on the desktop home (and by /marco/); returns the clean-up that runs when the route changes.
window.homeSnake=target=>{
 if(!target)return()=>{};
 svg=target;cv=document.createElement('canvas');cv.className='home-snake';cv.setAttribute('aria-hidden','true');ctx=cv.getContext('2d');
 // On the body, not in main: main carries the page zoom, which shrank the canvas below the window.
 document.body.append(cv);const id=++run;let last=performance.now(),acc=0;
 document.fonts.load(`400 ${S.size}px ${S.font}`).finally(()=>{if(id!==run)return;build();
  const loop=now=>{if(id!==run)return;acc=Math.min(acc+(now-last),100);last=now;measureKeep();while(acc>=1000/60){step();acc-=1000/60}
   const r=svg.getBoundingClientRect(),d=devicePixelRatio||1,vw=innerWidth,vh=innerHeight,s=r.width/W,w=Math.round(vw*d),h=Math.round(vh*d);
   view=[-r.left/s,-r.top/s,(vw-r.left)/s,(vh-r.top)/s];origin=[r.left*d,r.top*d];
   Object.assign(cv.style,{left:'0px',top:'0px',width:vw+'px',height:vh+'px'});
   if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
   draw(r.width/W*d);requestAnimationFrame(loop)};
  requestAnimationFrame(loop)});
 addEventListener('pointermove',onMove);document.addEventListener('pointerleave',onLeave);
 return()=>{run++;cv.remove();svg=null;mouse=mprev=null;removeEventListener('pointermove',onMove);document.removeEventListener('pointerleave',onLeave)};
};
})();
