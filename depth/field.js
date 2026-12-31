'use strict';
(()=>{
 const $=id=>document.getElementById(id),canvas=$('glass'),ctx=canvas.getContext('2d');
 // The Library supplies a phrase, never a destination. Shared views omit it.
 const via=new URLSearchParams(location.search),term=via.get('q'),back=$('depth-return');
 const origin=via.get('from'),valid=term?.trim()&&term.length<=100&&!/[\u0000-\u001f\u007f]/.test(term);
 const reader=origin==='glow'?'read-cmb.html':origin==='bright'?'read-beyond-momz14-bright.html':null;
 const query=valid?'?q='+encodeURIComponent(term):'';
 const article=reader&&[...via].length===(term===null?1:2)&&(term===null||valid);
 const timed=origin==='time'&&[...via].length===1,search=valid&&[...via].length===1;
 // Only named views can return to Discover. Search words remain text.
 function discoverRoute(){
  if(origin!=='discover'||(term!==null&&!valid))return '';
  const sky=via.get('sky'),band=via.get('band'),kind=via.get('kind');
  if(sky!=='webb'&&sky!=='wmap')return '';
  if(kind!==null&&kind!=='Guide')return '';
  if(band!==null&&band!==(sky==='webb'?'Infrared':'Microwave'))return '';
  const state=new URLSearchParams();
  if(valid)state.set('q',term);
  if(band)state.set('band',band);
  if(kind)state.set('kind',kind);
  state.set('sky',sky);
  if([...state].length+1!==[...via].length)return '';
  return 'discover.html#'+state;
 }
 const discover=discoverRoute();
 if(back&&(discover||article||timed||search)){
  back.href=discover?discover:article?reader+query+'#sky-view':timed?'library.html#time-journey':'library.html'+query+'#chapters';
  back.textContent=discover?'← Discover':article?'← Article':timed?'← Times':'← Search';
  back.setAttribute('aria-label',discover?'Return to Discover':article?'Return to the Library article':timed?'Return to light and flight times':'Return to Library search');
  back.hidden=false;
  document.querySelector('header .logo').hidden=true;
  $('depth-home').hidden=false;
  for(const link of document.querySelectorAll('[data-depth-return]')){
   link.href=back.href;link.textContent=back.textContent;
   link.setAttribute('aria-label',back.getAttribute('aria-label'));link.hidden=false;
  }
 }
 if(!ctx||!window.PointerEvent)return;
 const stage=canvas.parentElement,body=document.body,caption=$('caption'),tools=$('tools');
 const sky=[24568,10240],spot=[14815.5,6367.5],motion=matchMedia('(prefers-reduced-motion: reduce)');
 const files={field:'weic2603c.jpg',portrait:'weic2603a.jpg',oldest:'wmap.png'};
 const images={fieldPreview:$('still')},busy=new Set();
 const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
 let w,h,pixel,pose,mode,layer,frame=0,flight=0,patch=null,patchBusy=false,patchError=false;
 const points=new Map();
 let mapFailed=false;
 const quick=$('map-image');
 function needSky(){
  if(layer!=='oldest'||mapFailed||images.oldest||busy.has('oldest'))return;
  // A fitted view uses the preview when it already covers every device pixel.
  // Request the full map on zoom, on a denser display or as a fallback.
  const frame=focal();
  if(mode==='free'||(quick.complete&&!quick.naturalWidth)||
     (quick.naturalWidth&&Math.min(frame.width,frame.height*2)*pixel>quick.naturalWidth))request('oldest');
 }
 quick.addEventListener('error',()=>{if(layer==='oldest'&&pose)needSky()});
 const labels={field:'Webb COSMOS field',galaxy:'Location of MoM-z14 in the COSMOS field',closeup:'ESA/Webb’s enlarged inset of MoM-z14',oldest:'The whole microwave sky, observed by WMAP',free:'Explore the image'};
 const show=(el,on)=>el.hidden=!on;
 function drawSoon(){if(!frame)frame=requestAnimationFrame(draw)}
 function issue(what,text){
  $('error').dataset.key=what;$('error').querySelector('span').textContent=text;show($('error'),true);
 }
 function request(kind){
  if(images[kind]||busy.has(kind))return;
  if(kind==='oldest')mapFailed=false;
  busy.add(kind);
  const img=kind==='oldest'?$('mw-full'):new Image();
  img.decoding='async';
  img.onload=()=>{
   if(kind==='oldest'){
    mapFailed=false;
    if($('error').dataset.key==='oldest')show($('error'),false);
   }
   busy.delete(kind);images[kind]=img;drawSoon();
  };
  img.onerror=()=>{
   busy.delete(kind);
   if(kind==='oldest')mapFailed=true;
   if(kind===layer)issue(kind,kind==='field'?'Field preview only.':kind==='oldest'&&quick.naturalWidth?'Microwave preview only.':'Observation unavailable.');
   drawSoon();
  };
  // Share the original combined map with the WMAP inspector.
  if(!img.hasAttribute('src'))img.src='depth/'+files[kind];
  else if(img.complete&&!img.naturalWidth)img.src='depth/'+files[kind]+'?retry='+Date.now();
  else if(img.complete)img.onload();
 }
 function tile(x,y){
  return new Promise((resolve,reject)=>{
   const image=new Image();
   image.onload=()=>resolve({image,x:x*256,y:y*256});
   image.onerror=reject;
   image.src='depth/detail/7-'+x+'-'+y+'.jpg';
  });
 }
 async function fine(){
  if(patchBusy||patch||patchError)return;
  patchBusy=true;
  try{
   const parts=[];
   for(let j=23;j<27;j++)for(let i=56;i<60;i++)parts.push(tile(i,j));
   patch=await Promise.all(parts);
  }catch{
   patchError=true;
   if(mode==='galaxy')issue('detail','Native detail unavailable.');
  }finally{patchBusy=false;drawSoon()}
 }
 $('error').querySelector('button').onclick=()=>{
  const key=$('error').dataset.key;
  show($('error'),false);canvas.focus({preventScroll:true});
  if(key==='detail'){patchError=false;fine()}else request(key);
 };
 function dimensions(){
  const old=layer==='oldest',W=old?4096:sky[0],H=old?2048:sky[1];
  const scale=Math.min(w/W,h/H)*pose.z;
  return {W,H,scale,sw:scale*W,sh:scale*H};
 }
 function clampPose(){
  pose.z=clamp(pose.z,1,layer==='oldest'?15:135);
  const {sw,sh}=dimensions();
  const x=Math.min(.5,w/(2*sw)),y=Math.min(.5,h/(2*sh));
  pose.x=clamp(pose.x,x,1-x);pose.y=clamp(pose.y,y,1-y);
 }
 function focal(){
  const wide=w>=900||(w>h&&w>=515);
  const top=stage.querySelector('.readout').offsetHeight-15;
  const bottom=wide?h-30:Math.max(top+132,h-caption.offsetHeight+31);
  const width=wide?w*.4:layer==='portrait'?w-48:w-84,height=Math.max(130,bottom-top);
  return {x:wide?w*.683:layer==='portrait'?w/2:w*.46,y:(top+bottom)/2,width,height,wide};
 }
 function preset(){
  const {x,y,width,height,wide}=focal();
  if(mode==='galaxy'){
   const scale=clamp((wide?Math.min(w*.6,h):w)/270,1.05,3.2);
   return {z:scale/Math.min(w/sky[0],h/sky[1]),x:(spot[0]-(x-w/2)/scale)/sky[0],y:(spot[1]-(y-h/2)/scale)/sky[1]};
  }
  if(mode==='field'){
   const unit=Math.max(w/sky[0],h/sky[1])*1.13;
   return {z:unit/Math.min(w/sky[0],h/sky[1]),x:wide?.514:.614,y:.482};
  }
  return {z:1,x:.5,y:.5};
 }
 function size(){
  const box=stage.getBoundingClientRect();
  if(!box.width||!box.height)return;
  w=box.width;h=box.height;pixel=Math.min(3,devicePixelRatio||1,4096/Math.max(w,h));
  if(canvas.width!==Math.round(w*pixel)||canvas.height!==Math.round(h*pixel)){
   canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel);
  }
  if(!focal().wide){
   const available=mode==='free'?h-102:h-caption.offsetHeight+25;
   const scaleText=$('span'),showBelow=scaleText.offsetTop+scaleText.offsetHeight+tools.offsetHeight/2+7;
   tools.style.top=Math.max(showBelow,clamp(available*.55,118,Math.max(118,available-tools.offsetHeight/2-8)))+'px';
  }else tools.style.removeProperty('top');
  if(mode!=='free'&&!flight)pose=preset();
  if(pose){clampPose();drawSoon()}
 }
 function draw(){
  frame=0;
  if(!pose||!w||!h)return;
  ctx.setTransform(pixel,0,0,pixel,0,0);ctx.fillStyle='#04070e';ctx.fillRect(0,0,w,h);
  const {x,y,width,height}=focal(),mark=$('reticle'),map=layer==='oldest';
  if(map)needSky();
  const img=images[layer]||(layer==='field'?images.fieldPreview:map?$('map-image'):$('guide-image'));
  show(mark,false);
  if(!img?.naturalWidth){
   if(img)img.loading='eager';
   $('span').textContent=busy.has(layer)?'Loading…':'';
   return;
  }
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality=flight||points.size?'low':'high';
  if(layer==='portrait'){
   const side=Math.min(width,height,550),s=img.naturalWidth/4000,t=img.naturalHeight/1667;
   ctx.drawImage(img,3048*s,781*t,731*s,731*t,x-side/2,y-side/2,side,side);
   $('span').textContent='Inset';return;
  }
  const {sw,sh,scale}=dimensions();
  let left=w/2-pose.x*sw,top=h/2-pose.y*sh;
  if(map){
   let W=sw,H=sh;
   if(mode==='oldest'){
    W=Math.min(width,height*2);H=W/2;left=x-W/2;top=y-H/2;
   }
   ctx.save();ctx.beginPath();ctx.ellipse(left+W/2,top+H/2,W*.4995,H*.4995,0,0,2*Math.PI);ctx.clip();
   ctx.drawImage(img,left,top,W,H);ctx.restore();
   $('span').textContent=mode==='oldest'?'All sky':pose.z.toFixed(1)+'×';
   return;
  }
  ctx.drawImage(img,left,top,sw,sh);
  const px=left+spot[0]*scale,py=top+spot[1]*scale;
  if(!pendingField&&scale*pixel>.19&&px>-550*scale&&px<w+550*scale&&py>-550*scale&&py<h+550*scale){
   if(!patch)fine();
   else for(const cell of patch){
    const x0=Math.round((left+cell.x*scale)*pixel),x1=Math.round((left+(cell.x+256)*scale)*pixel);
    const y0=Math.round((top+cell.y*scale)*pixel),y1=Math.round((top+(cell.y+256)*scale)*pixel);
    if(x0>canvas.width||y0>canvas.height||x1<0||y1<0)continue;
    ctx.drawImage(cell.image,x0/pixel,y0/pixel,(x1-x0)/pixel,(y1-y0)/pixel);
   }
  }
  const arc=16.36*Math.min(1,w/sw);
  $('span').textContent='≈ '+(arc<1?(arc*60).toFixed(1)+'″':arc.toFixed(2)+'′')+' wide';
  if(mode==='galaxy'&&!flight){
   mark.style.left=px+'px';mark.style.top=py+'px';show(mark,true);
   if(patchError)issue('detail','Native detail unavailable.');
  }
 }
 function stop(){cancelAnimationFrame(flight);flight=0}
 function fly(from,to){
  const start=performance.now();
  function step(now){
   const u=motion.matches?1:clamp((now-start)/1550,0,1),t=u*u*(3-2*u);
   const z=from.z*Math.pow(to.z/from.z,t);
   // Interpolate in screen space so the galaxy approaches the reticle continuously.
   pose={z,x:(from.x*from.z*(1-t)+to.x*to.z*t)/z,y:(from.y*from.z*(1-t)+to.y*to.z*t)/z};
   clampPose();
   if(u<1)flight=requestAnimationFrame(step);
   else{flight=0;pose=preset();clampPose()}
   drawSoon();
  }
  flight=requestAnimationFrame(step);
 }
 const nav=[...$('stops').querySelectorAll('a')];
 function select(next,manual=null,animate=false,previewOnly=false){
  const from=pose,previous=layer;
  stop();points.clear();show($('error'),false);show($('copy'),false);
  layer=next==='oldest'?'oldest':next==='closeup'?'portrait':'field';
  mode=manual?'free':next;body.dataset.mode=mode;
  const active=next==='closeup'?'galaxy':next;
  for(const item of nav)if(item.hash==='#'+active)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
  const panels={field:'intro',galaxy:'target',closeup:'portrait',oldest:'background',free:'free'};
  for(const id of Object.values(panels))show($(id),id===panels[mode]);
  show(tools,next!=='closeup');show($('webb'),layer!=='oldest');show($('nasa'),layer==='oldest');
  $('webb').firstElementChild.href='https://esawebb.org/images/'+(layer==='portrait'?'weic2603a':'weic2603c')+'/';
  $('help').textContent=next==='closeup'?'Published inset · Infrared filters shown in assigned colours':'Pinch to zoom · Drag to explore · Keyboard +, −, arrows and Home';
  $('camera').textContent=layer==='oldest'?'WMAP · Microwaves':'Webb · NIRCam';
  $('locate').href=layer==='oldest'?'#oldest':'#galaxy';
  $('locate').querySelector('span').textContent=layer==='oldest'?'See the whole sky':'Find MoM-z14';
  canvas.setAttribute('aria-label',labels[next]+'. '+$('help').textContent);
  $('status').textContent=labels[next];
  if(!previewOnly){
   pendingField=false;
   if(layer==='oldest'){
    quick.fetchPriority='high';quick.loading='eager';
    if(mapFailed)issue('oldest',quick.naturalWidth?'Microwave preview only.':'Observation unavailable.');
   }else request(layer);
  }
  if(next==='galaxy')fine();
  pose=manual||null;size();
  if(next==='galaxy'&&animate&&previous==='field'&&from&&!motion.matches)fly(from,pose);
  drawSoon();
 }
 function parse(){
  const [name,...rest]=location.hash.slice(1).split(',');
  if(!['field','galaxy','closeup','oldest'].includes(name))return null;
  if(!rest.length)return [name];
  if(!['field','oldest'].includes(name)||rest.length!==3||!rest.every(v=>/^\d{1,3}(\.\d{1,7})?$/.test(v)))return null;
  const [z,x,y]=rest.map(Number);
  if(z<1||z>(name==='oldest'?15:135)||x>1||y>1)return null;
  return [name,{z,x,y}];
 }
 const hash=()=>mode==='free'?'#'+layer+','+[pose.z,pose.x,pose.y].map(v=>Number(v.toFixed(7))).join(','):'#'+mode;
 function remember(){
  try{history.replaceState(history.state,'',hash())}catch{}
 }
 function route(){
  const pair=parse();if(!pair&&location.hash)return;
  select(...(pair||['field']));
  if(pair)window.scrollTo({top:0,behavior:'instant'});
 }
 function go(dest){
  if(dest!==location.hash)try{history.pushState(null,'',dest)}catch{location.hash=dest;return}
  const key=dest.slice(1);
  select(key,null,true);
  if(!stage.contains(document.activeElement)&&!$('stops').contains(document.activeElement))canvas.focus({preventScroll:true});
  if(scrollY>stage.offsetTop)window.scrollTo({top:0,behavior:'instant'});
 }
 $('seek').href='#galaxy';
 for(const a of [...nav,...caption.querySelectorAll('a')])a.addEventListener('click',e=>{
  if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.hash==='#limit')return;
  e.preventDefault();const onCaption=caption.contains(a);go(a.hash);
  if(onCaption)canvas.focus({preventScroll:true});
 });
 function explore(){
  if(layer==='portrait')return false;
  stop();
  if(mode!=='free'){
   mode=body.dataset.mode='free';show($('reticle'),false);
   for(const p of caption.children)show(p,p.id==='free');
   for(const a of nav)if(a.hash==='#'+layer)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');
   canvas.setAttribute('aria-label',labels[layer]+'. '+$('help').textContent);
  }
  return true;
 }
 function zoom(factor,px=w/2,py=h/2){
  if(!explore())return;
  const {sw,sh}=dimensions(),next=clamp(pose.z*factor,1,layer==='oldest'?15:135);
  pose.x+=(px-w/2)/sw*(1-pose.z/next);
  pose.y+=(py-h/2)/sh*(1-pose.z/next);
  pose.z=next;clampPose();drawSoon();remember();
 }
 function fit(){if(!explore())return;pose={z:1,x:.5,y:.5};drawSoon();remember()}
 $('plus').onclick=()=>zoom(1.8);$('minus').onclick=()=>zoom(1/1.8);$('fit').onclick=fit;
 canvas.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||layer==='portrait')return;
  const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
  if(dir){
   explore();const {sw,sh}=dimensions();pose.x+=dir[0]*w/sw*.12;pose.y+=dir[1]*h/sh*.12;clampPose();drawSoon();remember();
  }else if(['=','+','-','_'].includes(e.key))zoom(['+','='].includes(e.key)?1.6:.625);
  else if(e.key==='Home'||e.key==='0')fit();else return;
  e.preventDefault();
 });
 let base=null,lastTap=null,moved=false;
 function point(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 function pair(){
  const [a,b]=points.values();
  if(!a)return null;
  return {x:b?(a[0]+b[0])/2:a[0],y:b?(a[1]+b[1])/2:a[1],dist:b?Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])):1};
 }
 function begin(){const p=pair();base=p?{p,v:{...pose},g:dimensions()}:null}
 canvas.onpointerdown=e=>{
  if(e.button||layer==='portrait'||points.size>=2)return;
  if(!points.size)moved=false;
  points.set(e.pointerId,point(e));canvas.setPointerCapture(e.pointerId);
  if(points.size===2){lastTap=null;moved=true;explore()}
  if(flight)explore();
  begin();
 };
 canvas.onpointermove=e=>{
  if(!points.has(e.pointerId)||!base)return;
  points.set(e.pointerId,point(e));const m=pair(),{p,v,g}=base;
  if(!moved&&Math.hypot(m.x-p.x,m.y-p.y)<4)return;
  moved=true;explore();
  const z=clamp(v.z*m.dist/p.dist,1,layer==='oldest'?15:135);
  pose={z,x:v.x+(p.x-w/2)/g.sw-(m.x-w/2)/g.sw*v.z/z,y:v.y+(p.y-h/2)/g.sh-(m.y-h/2)/g.sh*v.z/z};
  clampPose();drawSoon();
 };
 function end(e){
  if(!points.delete(e.pointerId))return;
  if(!moved&&e.type==='pointerup'){
   const [x,y]=point(e),now=performance.now();
   if(lastTap&&now-lastTap.time<345&&Math.hypot(lastTap.x-x,lastTap.y-y)<28){zoom(2.1,x,y);lastTap=null}
   else lastTap={time:now,x,y};
  }else{lastTap=null;if(mode==='free')remember()}
  begin();
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,end);
 canvas.addEventListener('wheel',e=>{
  if(layer==='portrait'||(!e.ctrlKey&&!e.metaKey&&document.activeElement!==canvas))return;
  e.preventDefault();const [x,y]=point(e);zoom(Math.exp(clamp(-e.deltaY*.004,-.5,.5)),x,y);
 },{passive:false});
 const form=$('copy'),link=$('link');
 function hideCopy(){show(form,false);$('send').focus({preventScroll:true})}
 $('dismiss').onclick=hideCopy;
 form.onkeydown=e=>{if(e.key==='Escape')hideCopy()};
 link.onclick=()=>link.select();
 form.onsubmit=async e=>{
  e.preventDefault();link.select();
  try{await navigator.clipboard.writeText(link.value);$('confirmed').textContent='Link copied'}
  catch{link.focus();link.select();$('confirmed').textContent='Select Copy on your device'}
 };
 $('send').onclick=async()=>{
  const url=new URL(location.href);url.search='';url.hash=hash();
  if(url.protocol==='file:')url.href='https://www.voidastra.com/deep-field.html'+hash();
  if(navigator.share)try{await navigator.share({title:'VOID · '+labels[mode],url:url.href});return}catch(e){if(e.name==='AbortError')return}
  link.value=url.href;$('confirmed').textContent='';show(form,true);link.focus();link.select();
 };
 for(const id of ['guide-image','map-image','still'])$(id).addEventListener('load',drawSoon);
 for(const el of [canvas,$('send'),$('stops'),stage.querySelector('.readout')])show(el,true);
 show($('still'),false);
 for(const event of ['resize','pageshow'])window.addEventListener(event,size);
 if(window.ResizeObserver){const watcher=new ResizeObserver(size);watcher.observe(stage);watcher.observe(caption);watcher.observe(stage.querySelector('.readout'))}
 window.addEventListener('hashchange',route);
 const initial=parse();
 // An observation note can open below the telescope. Let the anchor
 // settle before deciding whether the 4K field is actually on screen.
 const entry=$(location.hash.slice(1));
 let pendingField=!!(entry&&($('evidence')?.contains(entry)||$('limit')?.contains(entry))&&'IntersectionObserver' in window);
 if(pendingField)select('field',null,false,true);
 else select(...(initial||['field']));
 if(pendingField){
  const appearance=new IntersectionObserver(entries=>{
   if(!entries.some(e=>e.isIntersecting))return;
   appearance.disconnect();
   if(!pendingField)return;
   pendingField=false;
   if(layer==='field'){request(layer);drawSoon()}
  },{rootMargin:'100px 0px'});
  window.addEventListener('pageshow',()=>requestAnimationFrame(()=>appearance.observe(stage)),{once:true});
 }
})();
