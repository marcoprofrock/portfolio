// 16.12.2026 (Marco): the archive as tiles next to the list, with filters and a search.
// Desktop only. app.js calls archiveTiles(main) on the archive route; in the tile view it skips setupArchive.
// "work" is gone from the head: /work/ opens the archive on tiles + favorites (the default).
// Values not drawn by Marco, taken from what exists or set for this test:
//  - tile = the archive's hover frame, 595.77 × 398.81, three across 26.38–1893.62 (column gap 39.97)
//  - caption as on work: name 15 under the picture, [status] centred, “N honours” right; 60 from picture to next row
//  - toolbar on the baseline of the archive's intro line (148.66), replacing that line; pills as in the head
//    (19 px, 10 beside, 6 above and below, 10 apart), 40 between the groups
//  - grid from 194.5 (where the work grid sat above the archive on 14.10.)
(()=>{
 const KEY='archive-tiles',DEFAULT={view:'tiles',filter:'favorites',q:''};
 const state=Object.assign({},DEFAULT,JSON.parse(sessionStorage.getItem(KEY)||'{}'));
 const save=()=>sessionStorage.setItem(KEY,JSON.stringify(state));
 const fold=s=>(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
 const filters=[['favorites','marco’s favorites'],['published','published'],['spec work','spec work'],['all','all']];
 // Favourites = the six of the work page, in the order they stand there (top row, then bottom row).
 const works=()=>window.selectedWorkList||[];
 const favourites=()=>{const w=works(),cell=window.selectedWorkCells||w.map((_,i)=>[i,0]);
  return w.map((entry,i)=>[entry,cell[i]]).sort((a,b)=>a[1][1]-b[1][1]||a[1][0]-b[1][0]).map(([entry])=>entry)};
 const pick=(list,ordered)=>{
  // A search runs over every project, whatever filter is on (a project in another filter would read as missing);
  // while it runs no filter pill is lit, and a pill clears it.
  const q=fold(state.q).trim();
  if(q)return list.filter(p=>fold(p.title+' '+p.client).includes(q));
  // The password area (16.12.2026, Marco: “more soll hoch in die pillenleiste”): once open, its projects stand
  // under “confidential” and under “all” too (Marco), after the public ones; the other filters keep to the public.
  if(state.filter==='confidential'&&privateArea)return list.filter(sealed);
  if(state.filter==='all')return list;
  let out=list.filter(p=>!sealed(p));
  if(state.filter==='favorites'||state.filter==='confidential'){const urls=favourites().map(w=>w[1]);out=out.filter(p=>urls.includes(p.url));if(ordered)out.sort((a,b)=>urls.indexOf(a.url)-urls.indexOf(b.url))}
  else if(state.filter!=='all')out=out.filter(p=>p.status===state.filter);
  return out;
 };
 // The list view filters its rows through this (app.js, setupArchive).
 window.archiveFilter=list=>pick(list,false);
 window.archiveTilesView=()=>state.view;
 window.archiveTilesReset=()=>{Object.assign(state,DEFAULT);save()};
 const sealed=p=>!!privateArea?.routes.includes(p.url.slice(1));
 // “more” at the end of the filters: a click turns it into the password field (as under the list before), Enter
 // opens the area and its pill becomes the filter “confidential”, which is then on.
 const morePill=()=>{
  const pill=button('more',false,()=>{field.value='';field.placeholder='password';pill.replaceWith(field);field.focus()});
  const field=document.createElement('input');field.className='tiles-search tiles-password';
  Object.assign(field,{type:'password',placeholder:'password',autocomplete:'current-password',spellcheck:false});
  field.setAttribute('aria-label','password');field.setAttribute('autocapitalize','off');
  const back=()=>{if(!field.disabled&&field.isConnected)field.replaceWith(pill)};
  field.addEventListener('keydown',async event=>{
   if(event.key==='Escape'){back();return}
   if(event.key!=='Enter'||!field.value)return;
   event.preventDefault();
   const password=field.value;field.value='';field.placeholder='…';field.disabled=true;
   try{const area=await privateIndex();await openPrivate(await privateKey(password,area),area);state.filter='confidential';state.q='';save();render()}
   catch{field.disabled=false;field.placeholder='wrong password';field.focus()}
  });
  field.addEventListener('blur',()=>{if(!field.value)back()});
  return pill;
 };
 // Honours per project, counted from award_data in scripts/export_project_svgs.py (the badges of each project page,
 // with their multiples) and checked against the vita's list (16.12.2026). 500l/s counts the tdc annual and the
 // gdg exhibition as on work; vote2cop 2× honorable mention (Marco). Projects without any show nothing.
 const honoursOf={'#ngo-poster':1,'#plants-with-benefits':1,'#vote2cop':2,'#500ls':5,'#hope-in-action':1,'#u-turn':1,'#windkulturerbe':3,'#mediterainy-opera':10};
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const button=(label,on,act)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.className='tiles-pill'+(on?' on':'');b.setAttribute('aria-pressed',on);b.addEventListener('click',act);return b};
 const tile=project=>{
  const work=works().find(w=>w[1]===project.url);
  const film=work?.[2]?work[2]+'.mp4':project.preview_video||'',slides=work?.[4];
  const status=project.status,honours=honoursOf[project.url];
  const a=document.createElement('a');a.href=project.url;a.className='tile';
  a.innerHTML=`<span class="tile-frame"><img src="${project.preview}" alt="">${film?`<video src="${film}" muted loop playsinline preload="none" aria-hidden="true"></video>`:''}${slides?'<img class="tile-slide" alt="" aria-hidden="true">':''}</span><span class="tile-name"><span>${project.title}</span>${status?`<span class="tile-status">[${status}]</span>`:''}${honours?`<span class="tile-awards">${honours} ${honours===1?'honour':'honours'}</span>`:''}</span>`;
  const v=a.querySelector('video');let play=()=>{},stop=()=>{};
  if(v){v.muted=true;v.addEventListener('playing',()=>v.classList.add('ready'));
   play=()=>{if(reduced()||!v.paused)return;v.currentTime=0;v.play().catch(()=>{})};
   stop=()=>{v.pause();v.classList.remove('ready');v.currentTime=0}}
  else if(slides){const img=a.querySelector('.tile-slide');let timer=0,i=0;
   const show=()=>{img.src=slides[i%slides.length];img.classList.add('on');i++};
   play=()=>{if(reduced()||timer)return;slides.forEach(src=>{new Image().src=src});i=0;show();timer=setInterval(show,700)};
   stop=()=>{clearInterval(timer);timer=0;img.classList.remove('on')}}
  a.addEventListener('pointerenter',play);a.addEventListener('pointerleave',stop);a.addEventListener('focus',play);a.addEventListener('blur',stop);
  a.hoverOn=play;a.hoverOff=stop;
  return a;
 };
 window.archiveTiles=main=>{
  const svg=main.querySelector(':scope>svg');
  // The intro line makes room for the toolbar.
  svg?.querySelectorAll('text').forEach(t=>{if(t.textContent.startsWith('here you find'))t.remove()});
  const bar=document.createElement('div');bar.className='tiles-bar';
  // list | tiles as one switch (Marco, 16.12.2026): one outline round both words, the chosen one a black pill
  // filling the outline's height. A click anywhere on it switches to the other view.
  const views=document.createElement('button');views.type='button';views.className='tiles-switch';
  views.setAttribute('role','switch');views.setAttribute('aria-checked',state.view==='tiles');views.setAttribute('aria-label','tiles view');
  // Icons in place of the words (Marco, 16.12.2026): list = three rules like the list's, tiles = 2×2 filled squares 3 apart (Marco); 1 px
  // strokes like the pill outlines, 16 × 16, in the colour of the word they replace. The words stay for screen readers.
  const icon={list:'<path d="M0 3.5H16M0 8.5H16M0 13.5H16"/>',tiles:'<g class="fill"><rect x="0" y="0.5" width="6.5" height="6.5"/><rect x="9.5" y="0.5" width="6.5" height="6.5"/><rect x="0" y="10" width="6.5" height="6.5"/><rect x="9.5" y="10" width="6.5" height="6.5"/></g>'};
  views.innerHTML=['list','tiles'].map(v=>`<span class="${state.view===v?'on':''}" title="${v}"><svg viewBox="0 0 16 17" width="16" height="17" aria-hidden="true">${icon[v]}</svg><span class="tiles-hidden">${v}</span></span>`).join('');
  views.addEventListener('click',()=>{state.view=state.view==='tiles'?'list':'tiles';save();render()});
  const group=document.createElement('span');group.className='tiles-group';
  const shownFilters=privateArea?[...filters,['confidential','confidential']]:filters;
  if(state.filter==='confidential'&&!privateArea)state.filter=DEFAULT.filter;
  for(const [key,label] of shownFilters)group.append(button(label,state.filter===key&&!state.q.trim(),()=>{if(state.filter===key&&!state.q.trim())return;state.filter=key;state.q='';search.value='';save();refresh(true)}));
  if(!privateArea)group.append(morePill());
  const search=document.createElement('input');search.type='search';search.className='tiles-search';search.placeholder='search projects';search.setAttribute('aria-label','search projects by name or client');search.value=state.q;
  const count=document.createElement('span');count.className='tiles-count';
  bar.append(views,group,search,count);main.append(bar);
  // the count keeps the width of its longest label, so the search field next to it stays put when 12 becomes 3
  {let w=0;for(let n=0;n<=projects.length+20;n++){count.textContent=n+(n===1?' project':' projects');w=Math.max(w,count.getBoundingClientRect().width)}
   const z=parseFloat(getComputedStyle(main).zoom)||1;count.style.minWidth=Math.ceil(w/z*100)/100+'px';count.style.textAlign='right'}
  let grid=null,items=[];
  const refresh=full=>{
   // The list redraws through app.js; keep the search field's focus across it.
   if(state.view==='list'){const focused=document.activeElement===search;render();if(focused){const s=document.querySelector('.tiles-search');s.focus();s.setSelectionRange(s.value.length,s.value.length)}return}
   {group.querySelectorAll('.tiles-pill').forEach((b,i)=>{if(!shownFilters[i])return;const on=shownFilters[i][0]===state.filter&&!state.q.trim();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
   items.forEach(a=>a.hoverOff());
   const list=pick([...projects],true);items=list.map(tile);grid.replaceChildren(...items);
   if(!list.length){const none=document.createElement('p');none.className='tiles-none';none.textContent='no project found.';grid.append(none)}
   count.textContent=list.length+(list.length===1?' project':' projects');
  };
  search.addEventListener('input',()=>{state.q=search.value;save();refresh()});
  if(state.view==='list'){const n=pick([...projects],false).length;count.textContent=n+(n===1?' project':' projects');return}
  if(svg)svg.style.display='none';
  grid=document.createElement('div');grid.className='archive-tiles';main.append(grid);refresh();
  // Safari sends no pointerenter/pointerleave when the page scrolls under a resting pointer (as on work).
  let pointer=null,current=null,tick=0;
  const enter=e=>{const t=e.target.closest?.('.tile');if(t)current=t};
  const track=e=>{pointer=[e.clientX,e.clientY]};
  const recheck=()=>{tick=0;if(!pointer)return;
   const under=document.elementFromPoint(...pointer)?.closest('.tile')||null;
   if(under===current)return;current?.hoverOff?.();current=under;current?.hoverOn?.()};
  const scrolled=()=>{if(!tick)tick=requestAnimationFrame(recheck)};
  grid.addEventListener('pointerover',enter);
  window.addEventListener('pointermove',track,{passive:true});window.addEventListener('scroll',scrolled,{passive:true});
  const done=cleanupRoute;cleanupRoute=()=>{items.forEach(a=>a.hoverOff());window.removeEventListener('pointermove',track);window.removeEventListener('scroll',scrolled);cancelAnimationFrame(tick);done()};
 };
})();
