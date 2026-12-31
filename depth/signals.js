'use strict';
(()=>{
 const id=name=>document.getElementById(name),panel=id('signals');
 if(!panel)return;
 const nav=id('signal-pick'),choices=[...nav.querySelectorAll('[data-signal]')];
 const keys=choices.map(a=>a.dataset.signal),originals=[...panel.querySelectorAll('[data-frame]')];
 const load=id('signal-load'),retry=load.querySelector('button'),plate=id('signal-plate');
 const share=id('signal-share'),copy=id('signal-copy'),input=id('signal-url'),notice=copy.querySelector('span');
 let current='combined',pointer=null,dirty=false;
 const route=v=>'#signal-'+v;
 function availability(state){
  const waiting=state==='pending';
  plate.setAttribute('aria-busy',String(waiting));
  load.hidden=state==='ready';retry.hidden=state!=='missing';
  load.querySelector('span').textContent=waiting?'Loading 4K map…':load.hidden?'':'Map unavailable';
 }
 function choose(key,manual=false,again=false){
  const pos=keys.indexOf(key);if(pos<0)return;
  current=panel.dataset.signal=key;copy.hidden=true;
  choices.forEach((a,i)=>{if(pos===i)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
  const file=originals[pos];
  let img=file.querySelector('img');
  if(!img){
   img=new Image(4096,2048);
   img.alt=key==='23'?'A broad red stripe crosses the middle of the sky.':'The Milky Way appears as a narrower red stripe across the sky.';
   img.decoding='async';file.append(img);
  }
  const check=()=>{
   if(key!==current)return;
   const state=img.complete?(img.naturalWidth?'ready':'missing'):'pending';
   availability(state);img.hidden=state==='missing';
  };
  img.onload=img.onerror=check;
  if(!img.hasAttribute('src')||again){
   img.hidden=false;
   if(again)img.dataset.retry=String(1+Number(img.dataset.retry||0));
   img.src=again?file.getAttribute('href')+'?retry='+img.dataset.retry:file.getAttribute('href');
  }
  if(key==='combined'&&manual)img.loading='eager';
  check();
  if(!manual||location.hash===route(key))return;
  const inPanel=keys.some(k=>location.hash===route(k));
  try{history[inPanel?'replaceState':'pushState'](history.state,'',route(key))}
  catch{location.hash=route(key)}
 }
 function follow(){
  if(id('mw-dialog')?.open)return;
  const key=keys.find(k=>location.hash===route(k));
  if(key||location.hash==='#signals'||location.hash==='#limit')choose(key||'combined');
 }
 choices.forEach((link,pos)=>{
  const key=keys[pos];
  link.href=route(key);
  link.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
   e.preventDefault();choose(key,true);
  });
  link.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
   if(e.key===' '){e.preventDefault();choose(key,true);return}
   const n={Home:0,End:2,ArrowRight:(pos+1)%3,ArrowLeft:(pos+2)%3}[e.key];
   if(!Number.isInteger(n))return;
   e.preventDefault();choices[n].focus({preventScroll:true});choose(keys[n],true);
  });
 });
 retry.onclick=()=>{
  choose(current,false,true);choices[keys.indexOf(current)].focus({preventScroll:true});
 };
 // A swipe changes frequency. Let the browser handle vertical scroll and pinch.
 plate.addEventListener('touchstart',e=>{
  pointer=e.touches.length===1&&!e.target.closest('button')?e.touches[0]:null;dirty=false;
 },{passive:true});
 plate.addEventListener('touchcancel',()=>{pointer=null},{passive:true});
 plate.addEventListener('touchend',e=>{
  const a=pointer,b=e.changedTouches[0];pointer=null;
  if(!a||!b||e.touches.length)return;
  const dx=b.clientX-a.clientX;
  if(Math.abs(dx)<34||Math.abs(dx)<1.6*Math.abs(b.clientY-a.clientY))return;
  if(e.cancelable)e.preventDefault();
  dirty=true;choose(keys[(keys.indexOf(current)+(dx<0?1:2))%3],true);
 },{passive:false});
 plate.addEventListener('click',e=>{if(dirty&&e.detail){e.preventDefault();dirty=false}},true);
 function close(){copy.hidden=true;share.focus({preventScroll:true})}
 id('signal-close').onclick=close;
 input.onclick=()=>input.select();
 copy.onkeydown=e=>{if(e.key==='Escape')close()};
 copy.onsubmit=async e=>{
  e.preventDefault();input.focus();input.select();
  try{await navigator.clipboard.writeText(input.value);notice.textContent='Link copied'}
  catch{notice.textContent='Choose Copy on your device'}
 };
 share.onclick=async()=>{
  const u=new URL(location.protocol==='file:'?'https://www.voidastra.com/deep-field.html':location.href);
  u.search='';u.hash=route(current);
  if(navigator.share)try{await navigator.share({title:'WMAP · '+choices[keys.indexOf(current)].textContent,url:u.href});return}catch(e){if(e.name==='AbortError')return}
  copy.hidden=false;notice.textContent='';input.value=u.href;input.focus();input.select();
 };
 share.hidden=false;
 choose(keys.find(k=>location.hash===route(k))||'combined');
 window.addEventListener('hashchange',follow);
 window.addEventListener('pageshow',event=>{if(event.persisted)follow()});
// Inspect the published sky map without handing navigation to the image viewer.
function inspection(){
 const box=id('mw-dialog'),glass=id('mw-glass'),overview=id('mw-index'),openButton=id('signal-inspect');
 if(!box?.showModal||!window.PointerEvent||!glass.getContext('2d')||!overview.getContext('2d'))return;
 const controls=[...box.querySelectorAll('[data-mw]')],minus=id('mw-minus'),plus=id('mw-plus'),fit=id('mw-fit'),total=id('mw-ratio');
 const waiting=id('mw-wait'),repeat=waiting.querySelector('button'),note=id('mw-note');
 const [credit,original]=box.querySelectorAll('#mw-credit a');
 const full=id('mw-full'),bounds=(n,a,b)=>Math.min(b,Math.max(a,n)),touches=new Map();
 const guide={
  '23':['K band','The broad red stripe is microwave emission from the Milky Way.'],
  '94':['W band','The Milky Way appears narrower here. Its signal is still present.'],
  combined:['Five bands','Less Galactic glow reveals the oldest light. Detail varies by band.']
 };
 // Reserve the tallest caption so a new band never nudges the view.
 const captions=keys.map(k=>{
  const line=document.createElement('span'),label=document.createElement('strong');
  label.textContent=guide[k][0]+'. ';line.append(label,guide[k][1]);note.append(line);return line;
 });
 let pos,frame=0,opening,owner,picture,gesture,moved,navEntry=false,leaving=false;
 const active=()=>originals[keys.indexOf(current)];
 const start=()=>({x:.5,y:.5,z:1});
 // Share a location on the published image, never a physical sky coordinate.
 const sendView=id('mw-share'),sheet=id('mw-link'),snapshot=id('mw-print');
 const address=id('mw-url'),result=id('mw-message'),copyButton=id('mw-copy');
 let linked=null,session=0;
 function readView(){
  const key=keys.find(k=>route(k)===location.hash);
  if(!key||location.search.length>78)return;
  const raw=location.search.replace(/%2c/ig,',');
  if(!/^\?skyview=\d{1,2}(?:\.\d{1,7})?(?:,[01](?:\.\d{1,7})?){2}$/.test(raw))return;
  const [z,x,y]=raw.slice(9).split(',').map(Number);
  const edge=.5/z-1e-7;
  if(z<1||z>15||Math.min(x,1-x,y,1-y)<edge||Math.hypot(x-.5,y-.5)>.5000001)return;
  return {key,z,x,y};
 }
 function viewLink(){
  const target=new URL('deep-field.html',location.protocol==='file:'?'https://www.voidastra.com/':location.href);
  target.search='?skyview='+[pos.z,pos.x,pos.y].map(n=>Number(n.toFixed(7))).join(',');
  target.hash=route(current);
  return target.href;
 }
 function leaveLink(){
  if(!sheet.open)return;
  sheet.close();snapshot.width=1;snapshot.height=1;
  address.value='';result.textContent='';sendView.focus({preventScroll:true});
 }
 sheet.addEventListener('keydown',e=>{
  if(e.key!=='Tab'||e.metaKey||e.ctrlKey)return;
  const last=id('mw-return');
  if(e.shiftKey&&(e.target===address||e.target===sheet)){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&e.target===last){e.preventDefault();address.focus()}
 });
 sheet.addEventListener('cancel',e=>{e.preventDefault();leaveLink()});
 id('mw-return').onclick=leaveLink;
 address.onclick=()=>address.select();
 sheet.querySelector('form').onsubmit=async e=>{
  e.preventDefault();
  const text=address.value;
  const manual=()=>{address.focus();address.select();result.textContent='Select Copy on your device.'};
  if(!navigator.clipboard?.writeText){manual();return}
  try{
   await navigator.clipboard.writeText(text);
   if(sheet.open&&address.value===text)result.textContent='Link copied.';
  }catch{if(sheet.open&&address.value===text)manual()}
 };
 sendView.onclick=async()=>{
  if(!box.open||sheet.open||box.dataset.ready!=='full')return;
  if(frame){cancelAnimationFrame(frame);render()}
  const saved=session,url=viewLink();
  const title='WMAP · '+choices[keys.indexOf(current)].textContent+' · '+total.textContent;
  if(navigator.share)try{await navigator.share({title,url});return}catch(e){if(e.name==='AbortError')return}
  if(!box.open||sheet.open||saved!==session||url!==viewLink())return;
  const ratio=Math.min(1,900/Math.max(glass.width,glass.height));
  snapshot.width=Math.max(1,Math.round(glass.width*ratio));
  snapshot.height=Math.max(1,Math.round(glass.height*ratio));
  snapshot.getContext('2d').drawImage(glass,0,0,snapshot.width,snapshot.height);
  id('mw-by').textContent=credit.textContent;
  id('mw-link-key').textContent=title;
  address.value=url;result.textContent='';
  sheet.showModal();sheet.scrollTop=0;copyButton.focus({preventScroll:true});
 };
 function present(){
  if(frame||!box.open)return;
  frame=requestAnimationFrame(render);
 }
 function view(){
  const rect=glass.getBoundingClientRect();
  const w=rect.width,h=rect.height,base=Math.min(w,h*2),sw=base*pos.z,sh=sw/2;
  return {w,h,base,sw,sh,rect};
 }
 function limit(){
  const {w,h,sw,sh}=view();
  if(!sw)return;
  // Keep the centre in the published oval, even near the map corners.
  // Allow the original centre to remain visible on a differently shaped screen.
  const margin=(v,axis)=>linked?Math.max(.5/pos.z,Math.min(v,linked[axis],1-linked[axis])):Math.min(.5,v);
  const x=margin(w/(2*sw),'x'),y=margin(h/(2*sh),'y');
  pos.x=bounds(pos.x,x,1-x);pos.y=bounds(pos.y,y,1-y);
  const r=2*Math.hypot(pos.x-.5,pos.y-.5);
  if(r>1){pos.x=(pos.x-.5)/r+.5;pos.y=(pos.y-.5)/r+.5}
 }
 function draw(target,w,h,x,y,sw,sh){
  const pixel=Math.min(devicePixelRatio||1,3,4096/w,4096/h);
  const pw=Math.max(2,Math.round(w*pixel/2)*2),ph=target===overview?pw/2:Math.max(1,Math.round(h*pixel));
  if(target.width!==pw)target.width=pw;
  if(target.height!==ph)target.height=ph;
  const ctx=target.getContext('2d');
  ctx.setTransform(pw/w,0,0,ph/h,0,0);
  ctx.clearRect(0,0,w,h);
  if(picture?.naturalWidth&&picture.complete){
   // Mask only the paper outside the sky, as on the main telescope.
   ctx.save();ctx.beginPath();ctx.ellipse(x+sw/2,y+sh/2,sw*.4995,sh*.4995,0,0,Math.PI*2);ctx.clip();
   ctx.drawImage(picture,x,y,sw,sh);ctx.restore();
  }
  return ctx;
 }
 function render(){
  frame=0;if(!box.open)return;
  const {w,h,base,sw,sh}=view();if(!base)return;
  limit();
  const left=w/2-pos.x*sw,top=h/2-pos.y*sh;
  draw(glass,w,h,left,top,sw,sh);
  const mw=overview.clientWidth,mh=mw/2;
  if(mw){
   const ctx=draw(overview,mw,mh,0,0,mw,mh);
   if(picture?.naturalWidth){
    const rect=[Math.max(1,-left/sw*mw),Math.max(1,-top/sh*mh),Math.min(mw-2,w/sw*mw),Math.min(mh-2,h/sh*mh)];
    ctx.strokeStyle='#020715';ctx.lineWidth=3.5;ctx.strokeRect(...rect);
    ctx.strokeStyle='#fff2ce';ctx.lineWidth=1.6;ctx.strokeRect(...rect);
   }
  }
  const z=Number(pos.z.toFixed(1))+'×';
  total.textContent=z;
  glass.setAttribute('aria-label','WMAP '+guide[current][0]+', '+z+' relative to the fitted map');
  minus.disabled=pos.z<=1;plus.disabled=pos.z>=15;
 }
 function status(){
  if(!box.open)return;
  const ok=picture.complete&&picture.naturalWidth>0,failed=picture.complete&&!ok;
  sendView.disabled=!ok;
  box.dataset.ready=ok?'full':failed?'failed':'loading';
  glass.setAttribute('aria-busy',String(!picture.complete));
  waiting.hidden=ok;repeat.hidden=!failed;
  waiting.querySelector('span').textContent=ok?'':failed?'Map unavailable':'Loading 4K map…';
  present();
 }
 function select(key,again=false){
  if(!keys.includes(key))return;
  touches.clear();gesture=null;
  if(picture){picture.removeEventListener('load',status);picture.removeEventListener('error',status)}
  choose(key,false,again&&key!=='combined');
  const combined=key==='combined';
  picture=combined?full:active().querySelector('img');
  picture.addEventListener('load',status);picture.addEventListener('error',status);
  if(combined&&(!full.hasAttribute('src')||again||full.complete&&!full.naturalWidth)){
   full.src=active().getAttribute('href')+(full.hasAttribute('src')?'?retry='+Date.now():'');
  }
  const author=panel.querySelector('[data-source="'+(combined?'combined':'band')+'"] a');
  credit.href=author.href;credit.textContent=author.textContent;
  original.href=active().href;
  original.setAttribute('aria-label','Original 4K map · '+guide[key][0]);
  captions.forEach((line,i)=>{line.style.visibility=keys[i]===key?'visible':'hidden'});
  controls.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mw===key)));
  if(navEntry&&history.state?.mwInspect!==key)try{history.replaceState({...history.state,mwInspect:key},'')}catch{}
  status();
 }
 function show(trigger,key=current,reopen=false,crop=null){
  if(box.open)return;
  owner=trigger;opening=current;leaving=false;linked=crop;session++;
  box.showModal();document.documentElement.classList.add('mw-active');
  navEntry=reopen;
  if(!reopen&&!linked)try{history.pushState({...history.state,mwInspect:key,mwButton:trigger===openButton},'');navEntry=true}catch{}
  pos=start();select(key);
  const {base,h}=view();
  if(linked)pos={x:linked.x,y:linked.y,z:linked.z};
  else pos.z=bounds(1.93*h/Math.max(1,base),1.65,2.55);
  present();id('mw-done').focus({preventScroll:true});
 }
 function hide(){
  if(!box.open)return;
  leaving=false;navEntry=false;touches.clear();gesture=null;
  leaveLink();session++;
  box.close();document.documentElement.classList.remove('mw-active');
  if(frame)cancelAnimationFrame(frame);frame=0;
  // Free the large backing store while retaining the already loaded originals.
  glass.width=1;glass.height=1;
  if(linked){
   linked=null;
   if(readView()){
    const to=new URL(location.href);to.search='';to.hash=route(current);
    try{history.replaceState(history.state,'',to.href)}
    catch{location.replace(to.href);return}
   }
  }else if(current!==opening)try{history.replaceState(history.state,'',route(current))}catch{}
  const focus=owner===openButton?openButton:active();
  // Some browsers clear focus after completing same-document history traversal.
  requestAnimationFrame(()=>{
   if(!box.open&&[document.body,panel].includes(document.activeElement)&&focus.getClientRects().length)focus.focus({preventScroll:true});
  });
  focus.focus({preventScroll:true});
  const r=focus.getBoundingClientRect();
  if(r.bottom<4||r.top>=innerHeight)focus.scrollIntoView({block:'center',behavior:'instant'});
 }
 function exit(){
  if(leaving||!box.open)return;
  if(navEntry&&history.state?.mwInspect){
   leaving=true;
   try{history.back();return}catch{}
  }
  hide();
 }
 function checkHistory(){
  const crop=readView();
  if(crop){
   if(!box.open)show(openButton,crop.key,false,crop);
   // Initial fragment navigation can clear the dialog's autofocus.
   requestAnimationFrame(()=>{
    if(linked&&box.open&&!sheet.open&&!box.contains(document.activeElement))
     id('mw-done').focus({preventScroll:true});
   });
   return;
  }
  const key=history.state?.mwInspect;
  if(keys.includes(key)){if(!box.open)show(history.state.mwButton?openButton:active(),key,true)}
  else if(box.open)hide();
 }
 box.addEventListener('cancel',e=>{e.preventDefault();exit()});
 id('mw-done').onclick=exit;
 window.addEventListener('popstate',checkHistory);
 window.addEventListener('pageshow',checkHistory);
 // Let the visitor change band or leave even while the original downloads.
 if(readView()){
  panel.scrollIntoView({block:'start',behavior:'instant'});
  checkHistory();
  document.addEventListener('DOMContentLoaded',checkHistory,{once:true});
 }
 window.addEventListener('resize',present);
 if(window.ResizeObserver){const size=new ResizeObserver(present);size.observe(glass);size.observe(overview)}
 if(matchMedia('(pointer:fine)').matches)id('mw-help').firstChild.textContent='Drag to pan · Click or use + and − to zoom';
 openButton.hidden=false;openButton.onclick=()=>show(openButton);
 originals.forEach((link,i)=>{
  link.setAttribute('aria-haspopup','dialog');
  link.setAttribute('aria-label','Inspect the '+guide[keys[i]][0]+' map in 4K');
  link.onclick=e=>{
   if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
   e.preventDefault();show(link);
  };
 });
 controls.forEach((el,i)=>{
  el.onclick=()=>select(keys[i]);
  el.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   const n={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
   if(!Number.isInteger(n))return;
   e.preventDefault();controls[n].focus();select(keys[n]);
  };
 });
 repeat.onclick=()=>{select(current,true);controls[keys.indexOf(current)].focus()};
 function shift(x,y,z){
  pos={x,y,z};limit();present();
 }
 function magnify(mult,x=0,y=0){
  const {sw,sh}=view(),z=bounds(pos.z*mult,1,15);
  if(sw)shift(pos.x+x/sw*(1-pos.z/z),pos.y+y/sh*(1-pos.z/z),z);
 }
 minus.onclick=()=>magnify(1/1.65);
 plus.onclick=()=>magnify(1.65);
 fit.onclick=()=>shift(.5,.5,1);
 glass.onkeydown=e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},step=arrows[e.key];
  if(step){
   const {w,h,sw,sh}=view();shift(pos.x+.16*step[0]*w/sw,pos.y+.16*step[1]*h/sh,pos.z);
  }else if(['+','='].includes(e.key))plus.click();
  else if(['-','_'].includes(e.key))minus.click();
  else if(e.key==='Home'||e.key==='0')fit.click();
  else return;
  e.preventDefault();
 };
 const point=e=>{const r=glass.getBoundingClientRect();return [e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2]};
 function pair(){
  const [a,b]=touches.values();
  return !b?{x:a[0],y:a[1],d:1}:{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))};
 }
 function begin(){gesture=touches.size?{...pos,pt:pair(),sw:view().sw}:null}
 glass.onpointerdown=e=>{
  if(e.button||touches.size>=2)return;
  touches.set(e.pointerId,point(e));moved=touches.size>1;
  try{glass.setPointerCapture(e.pointerId)}catch{}
  begin();
 };
 glass.onpointermove=e=>{
  if(!gesture||!touches.has(e.pointerId))return;
  touches.set(e.pointerId,point(e));
  const p=pair(),{pt,x,y,z,sw}=gesture;
  if(!moved&&Math.hypot(p.x-pt.x,p.y-pt.y)<4)return;
  moved=true;
  const zoom=bounds(z*p.d/pt.d,1,15);
  shift(x+(pt.x-p.x*z/zoom)/sw,y+2*(pt.y-p.y*z/zoom)/sw,zoom);
 };
 function end(e){
  if(!touches.delete(e.pointerId))return;
  if(!moved&&e.type==='pointerup')magnify(1.85,...point(e));
  begin();
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])glass.addEventListener(type,end);
 glass.addEventListener('wheel',e=>{
  if(!e.ctrlKey&&!e.metaKey&&document.activeElement!==glass)return;
  e.preventDefault();magnify(Math.exp(bounds(-e.deltaY*.004,-.5,.5)),...point(e));
 },{passive:false});
 function locate(e){
  const r=overview.getBoundingClientRect(),w=Math.min(r.width,2*r.height);
  if(w)shift(.5+(e.clientX-r.left-r.width/2)/w,.5+2*(e.clientY-r.top-r.height/2)/w,Math.max(pos.z,2.5));
 }
 overview.onpointerdown=e=>{if(e.button)return;try{overview.setPointerCapture(e.pointerId)}catch{}locate(e)};
 overview.onpointermove=e=>{if(overview.hasPointerCapture(e.pointerId))locate(e)};
}
inspection();
})();
