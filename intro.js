// Intro on the desktop home (07.12.2026, built in tmp/intro-lab, README there). Marco's choices:
//  · Black behind everything; the head lies on it and stays black. The page (white, with the content) rises from
//    below up to the head, never over it.
//  · “marco pröfrock” floats large in its pill in the middle of the window, room on every side, and only scales (and
//    travels) into the head's pill top left.
//  · The small pills top right appear once the pill has arrived in the corner.
//  · The snake comes later, once the content is there: it falls into the window from above.
//  · The cookie question comes after all this (app.js waits for the event 'intro-done').
//  · Once per visit (tab), desktop only.
// Timing from Lürzer's Archive (luerzersarchive.com, their AnimatedLogo.js and the logo's Lottie file):
//   hold   1.7 s  full logo before anything moves — here 1.2 s (Marco: “nen tacken kürzer”, the 0.5 cut is mine)
//   logo   0.5 s  their letters fade (here the name just waits), then 1.0 s move, cubic-bezier(.84,0,.16,1)
//   page   from 0.8 s, 2.0 s, power3.out
// Mine, for Marco to nudge (README): pill 60 % of the window wide, in the window's middle; outline scales with it;
// small pills come down from above once the pill is in the corner (Marco), 1.5 s power1.out = Lürzer's head; snake falls 1.0 s, power2.in (a fall from rest), right after the page is up; hold 1.2 s.
// ?intro plays it again regardless of the visit; &t=2.3 holds it still at 2.3 s (checking).
(()=>{
 const q=new URLSearchParams(location.search),force=q.has('intro'),still=q.has('t')?+q.get('t'):null;
 const home=location.pathname==='/'||location.pathname==='/index.html';
 const desktop=Math.min(document.documentElement.clientWidth||innerWidth,innerWidth)>768;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let seen=false;try{seen=sessionStorage.getItem('marco-intro')==='1'}catch{}
 if(!home||!desktop||(!force&&(seen||reduced)))return;
 try{sessionStorage.setItem('marco-intro','1')}catch{}

 const T={hold:1.2,logoDelay:0.5,logo:1.0,pageDelay:0.8,page:2.0,snake:1.0,width:0.6,nav:1.5};
 const power3out=t=>1-Math.pow(1-t,4),power2in=t=>t*t,power1out=t=>1-(1-t)*(1-t);
 const bezier=(x1,y1,x2,y2)=>t=>{ // cubic-bezier, solved for x by Newton then bisection
  const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
  const X=s=>((ax*s+bx)*s+cx)*s,Y=s=>((ay*s+by)*s+cy)*s,dX=s=>(3*ax*s+2*bx)*s+cx;
  let s=t;for(let i=0;i<8;i++){const e=X(s)-t,d=dX(s);if(Math.abs(e)<1e-6)return Y(s);if(Math.abs(d)<1e-6)break;s-=e/d}
  let lo=0,hi=1;s=t;while(hi-lo>1e-6){X(s)<t?lo=s:hi=s;s=(lo+hi)/2}return Y(s)};
 const lottie=bezier(.84,0,.16,1);
 const part=(t,delay,dur,ease)=>ease(Math.min(1,Math.max(0,(t-delay)/dur)));
 const logoEnd=T.hold+T.logoDelay+T.logo,pageEnd=T.hold+T.pageDelay+T.page,end=Math.max(pageEnd+T.snake,logoEnd+T.nav);

 // Before the page paints: black behind, the page (white) and footer below the window, the snake above it, the
 // head's own pills hidden.
 const root=document.documentElement;root.classList.add('intro-on');
 const style=document.createElement('style');
 style.textContent=`.intro-on,.intro-on body{background:#000}
.intro-on main{background:#fff;transform:translateY(100vh)}
.intro-on footer{transform:translateY(100vh)}
.intro-on .home-snake{transform:translateY(-100vh)}
.intro-on header a{visibility:hidden}
.intro-on.intro-nav header a:not([href="#home"]){visibility:visible}
.intro-name{position:fixed;inset:0;z-index:13;pointer-events:none}
.intro-name svg{position:absolute;overflow:visible}
.intro-name g{transform-box:fill-box;transform-origin:0 0}`;
 document.head.append(style);

 const page=()=>[document.querySelector('main'),document.querySelector('footer')].filter(Boolean);
 const snakes=()=>[...document.querySelectorAll('.home-snake')];
 const navs=()=>[...document.querySelectorAll('header svg a:not([href="#home"])')];
 const finish=()=>{root.classList.remove('intro-on','intro-nav');for(const n of [...page(),...snakes(),...navs()])n.style.transform='';
  document.querySelectorAll('.intro-name').forEach(n=>n.remove());dispatchEvent(new Event('intro-done'))};
 // Should the head never appear (an error elsewhere), the page is not left covered.
 const bail=setTimeout(finish,10000);

 const ready=()=>new Promise(res=>{const tick=()=>{const p=document.querySelector('header svg a[href="#home"] .look-pill');
  p?res():requestAnimationFrame(tick)};document.fonts.ready.then(tick)});
 ready().then(()=>{
  const header=document.querySelector('header'),hsvg=header.querySelector('svg'),link=hsvg.querySelector('a[href="#home"]');
  const pill=link.querySelector('.look-pill'),box=pill.getBoundingClientRect(),sbox=hsvg.getBoundingClientRect();
  const W=document.documentElement.clientWidth,H=innerHeight,headBottom=header.getBoundingClientRect().bottom;
  const unit=sbox.width/hsvg.viewBox.baseVal.width; // screen px per unit of the head's drawing
  // Large: 60 % of the window wide, its middle on the window's middle.
  const big=T.width*W/box.width,dx=(W-box.width*big)/2-box.left,dy=(H-box.height*big)/2-box.top;
  // Two copies of pill and name: white over the black, black where the rising page already is.
  const layer=colour=>{const div=document.createElement('div');div.className='intro-name';
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox',hsvg.getAttribute('viewBox'));
   Object.assign(svg.style,{left:sbox.left+'px',top:sbox.top+'px',width:sbox.width+'px',height:sbox.height+'px'});
   const g=document.createElementNS('http://www.w3.org/2000/svg','g');
   const r=pill.cloneNode(true);r.removeAttribute('class');r.setAttribute('stroke',colour);r.setAttribute('fill','none');
   const t=link.querySelector('text').cloneNode(true);t.removeAttribute('class');t.style.fill=colour;t.setAttribute('fill',colour);
   g.append(r,t);svg.append(g);div.append(svg);document.body.append(div);return {div,g}};
  const white=layer('#fff'),black=layer('#000');
  const zoom=parseFloat(getComputedStyle(document.querySelector('main')).zoom)||1;
  const frame=t=>{
   const away=1-part(t,T.hold+T.logoDelay,T.logo,lottie),s=1+(big-1)*away;
   const y=H*(1-part(t,T.hold+T.pageDelay,T.page,power3out));
   const fall=-H*(1-part(t,pageEnd,T.snake,power2in));
   // main is zoomed: a translate inside it counts in its own units.
   for(const n of page())n.style.transform=`translateY(${(n.tagName==='MAIN'?y/zoom:y).toFixed(2)}px)`;
   for(const n of snakes())n.style.transform=`translateY(${fall.toFixed(2)}px)`;
   for(const c of [white,black])c.g.style.transform=`translate(${(dx*away/unit).toFixed(3)}px,${(dy*away/unit).toFixed(3)}px) scale(${s})`;
   // The small pills top right come down from above the head, in the head's own units.
   const drop=-hsvg.viewBox.baseVal.height*(1-part(t,logoEnd,T.nav,power1out));
   for(const n of navs())n.style.transform=`translateY(${drop.toFixed(2)}px)`;
   root.classList.toggle('intro-nav',t>=logoEnd);
   // The head stays black: white on it whatever the page does below.
   const edge=Math.max(headBottom,y);
   white.div.style.clipPath=`inset(0 0 ${Math.max(0,H-edge)}px 0)`;
   black.div.style.clipPath=`inset(${edge}px 0 0 0)`;
  };
  if(still!==null){clearTimeout(bail);frame(Math.min(still,end));return}
  frame(0);const t0=performance.now();
  const loop=now=>{const t=(now-t0)/1000;frame(Math.min(t,end));t<end?requestAnimationFrame(loop):(clearTimeout(bail),finish())};
  requestAnimationFrame(loop);
 });
})();
