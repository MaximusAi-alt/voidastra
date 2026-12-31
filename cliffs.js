'use strict';
(()=>{
 const $=s=>document.querySelector(s),scene=$('.scene'),stage=$('.stage'),surface=$('.surface');
 const webb=$('#webb'),roman=$('#roman'),peel=$('#peel'),star=$('#star'),intro=$('.intro'),follow=$('#follow');
 const compare=$('#reveal'),range=$('#divide'),back=$('#back'),note=$('.message'),scale=$('#scale');
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),F=window.CARINA;
 const sound=$('#sound'),score=$('#score');
 const notify=text=>{note.textContent=text};
 function soundUI(){
  const on=!score.paused&&!score.error;
  sound.setAttribute('aria-pressed',String(on));
  sound.setAttribute('aria-label',(on?'Pause':'Play')+' First Light');
  sound.querySelector('span').textContent=on?'Sound on':'Sound off';
 }
 if(score.canPlayType('audio/mp4')){
  sound.hidden=false;
  score.onplay=score.onpause=score.onerror=soundUI;
  sound.onclick=async()=>{
   if(!score.paused){score.pause();return}
   notify('');
   try{if(score.error)score.load();score.volume=.45;await score.play()}
   catch(e){if(e.name!=='AbortError')notify('Sound unavailable. Tap sound to try again.')}
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)score.pause()});
 }
 // Build 226 can locate the field by name. Keep help available as a plain link
 // for unenhanced browsers. The clipboard is only written on a deliberate tap.
 const find=$('#find'),sheet=$('#app-search'),feedback=$('#search-feedback'),object=$('#app-name');
 if(typeof sheet.showModal==='function'){
  let session=0;
  find.setAttribute('aria-haspopup','dialog');
  find.onclick=ev=>{
   if(ev.button||ev.metaKey||ev.ctrlKey||ev.altKey||ev.shiftKey)return;
   sheet.showModal();
   ev.preventDefault();
   session++;sheet.scrollTop=0;feedback.textContent='';
   $('#copy-name').after(feedback);
  };
  $('#dismiss').onclick=()=>sheet.close();
  sheet.onclose=()=>{
   session++;
   if(getSelection()?.anchorNode&&object.contains(getSelection().anchorNode))getSelection().removeAllRanges();
   find.focus({preventScroll:true});
  };
  $('#copy-name').onclick=async()=>{
   const current=++session,name=object.textContent;
   try{
    await navigator.clipboard.writeText(name);
    if(current===session){
     $('#copy-name').after(feedback);
     feedback.textContent='Copied '+name+'.';
     feedback.scrollIntoView({block:'nearest'});
    }
   }catch{
    if(current!==session)return;
    object.after(feedback);
    const selection=getSelection();
    try{selection.selectAllChildren(object)}catch{}
    feedback.textContent=selection?.toString()===name?'Use Copy on the selected name.':'Select “'+name+'” and choose Copy.';
    object.scrollIntoView({block:'nearest'});
   }
  };
 }
 if(!F?.webbField||!window.ResizeObserver)return;
 // The same star as the field guide's second observation.
 const u=.4057,v=.196,iw=3000,ih=1738,ratio=ih/iw;
 const [a,b,c,d,e,f]=F.matrix,rx=45680/2560,ry=28406/2560;
 const A=a*rx,B=b*ry,C=c*rx,D=d*ry,X=e*rx-21248/2560,Y=f*ry-18944/2560;
 const det=A*D-B*C;
 const tx=A*u+C*v+X,ty=B*u+D*v+Y;
 const wcs=F.webbField, determinant=wcs.uEast*wcs.vNorth-wcs.vEast*wcs.uNorth;
 const oneLy=Math.abs(determinant)/Math.hypot(wcs.vNorth,wcs.vEast)/7600;
 const clamp=(n,l=0,h=1)=>Math.min(h,Math.max(l,n));
 const mix=(x,y,t)=>x+(y-x)*t, ease=t=>t*t*t*(10+t*(-15+6*t));
 let w,h,wide,near,z=0,part=0,ready=false,decoded=false,frame=0,active=false,busy=false;
 let drag=null,press=null,mode='',request=0,original='follow',hint='';
 // Share the existing registration with the observation drawer. A preview
 // can only use an image the visitor has already opened.
 scene.addEventListener('cliffs-sample',event=>{
  const {badge,instrument}=event.detail;
  const isRoman=instrument==='roman',img=isRoman?roman:webb;
  if(!img.complete||!img.naturalWidth)return;
  const ctx=badge.getContext('2d');
  if(!ctx)return;
  const half=badge.width/2,k=badge.width/.135;
  const [a,b,c,d]=isRoman?[D*k/(det*2560),-B*k*ratio/(det*2560),-C*k/(det*2560),A*k*ratio/(det*2560)]:[k/img.naturalWidth,0,0,k*ratio/img.naturalHeight];
  const x=isRoman?tx*2560:u*img.naturalWidth,y=isRoman?ty*2560:v*img.naturalHeight;
  ctx.setTransform(a,b,c,d,half-a*x-c*y,half-b*x-d*y);
  ctx.drawImage(img,0,0);
  badge.hidden=false;
 });
 function geometry(){
  const large=parseFloat(getComputedStyle($('#by')).fontSize)>15;
  scene.classList.toggle('reader',large);
  w=stage.clientWidth;h=stage.clientHeight;
  if(!w||!h)return;
  const width=Math.max(w,h/ratio);
  wide={width,x:(w-width)*.4+u*width,y:(h-width*ratio)*.14+v*width*ratio};
  const portrait=h>w, x=w*(portrait?.44:.34),y=h*(portrait?.324:.29);
  // Solve both affine half-planes at all four viewport corners. The Roman tile must
  // cover the entire visible crop, even with a very wide or very tall viewport.
  let size=Math.max(width*1.24,y/(v*ratio),(h-y)/((1-v)*ratio),x/u,(w-x)/(1-u));
  for(const dx of [-x,w-x])for(const dy of [-y,h-y]){
   const U=A*dx+C*dy/ratio,V=B*dx+D*dy/ratio;
   size=Math.max(size,-U/tx,U/(1-tx),-V/ty,V/(1-ty));
  }
  near={x,y,width:size*1.025};
  star.style.left=wide.x+'px';star.style.top=wide.y+'px';
  draw(z);
  if(active)reveal(part);
 }
 function draw(t){
  z=t;
  const width=wide.width*(near.width/wide.width)**t;
  const x=mix(wide.x,near.x,t)-u*width,y=mix(wide.y,near.y,t)-v*width*ratio;
  webb.style.transform='matrix('+[width/iw,0,0,width/iw,x,y]+')';
  if(t===1){
   const sx=width/det,sy=width*ratio/det;
   roman.style.transform='matrix('+[D*sx/2560,-B*sy/2560,-C*sx/2560,A*sy/2560,
     x+(C*Y-D*X)*sx,y+(B*X-A*Y)*sy]+')';
  }
  const unit=[2,1,.5,.25,.1,.05].find(n=>width*oneLy*n<=Math.min(210,w*.32))||.05;
  const fraction=unit===.5?'½':unit===.25?'¼':unit;
  const distance='≈ '+fraction+(unit===1||unit===.5||unit===.25?' light-year':' light-years');
  scene.style.setProperty('--bar',width*unit*oneLy+'px');
  if($('#distance').textContent!==distance)$('#distance').textContent=distance;
 }
 const credits={
  webb:['Webb · NIRCam','NASA, ESA, CSA, and STScI','#webb','Webb’s Cosmic Cliffs in near-infrared light. A bright star with six long spikes shines above the ridge.'],
  roman:['Roman · WFI','NASA, STScI, Caltech/IPAC','#roman','Roman’s view of the same star above the Cosmic Cliffs, in visible and near-infrared light.'],
  both:['Roman WFI + Webb NIRCam','NASA, STScI, Caltech/IPAC / NASA, ESA, CSA, and STScI','','The same star in two registered photographs. Roman is on the left and Webb on the right.']
 };
 function reveal(value){
  part=clamp(value,0,100);scene.style.setProperty('--split',part+'%');
  peel.hidden=part===0;
  const n=Math.round(part);
  range.value=n;
  range.setAttribute('aria-valuetext',n+'% Roman on the left, '+(100-n)+'% Webb on the right');
  const onRight=part/100<near.x/w;
  const instrument=onRight?'webb':'roman';
  if(scene.dataset.starBand!==instrument)scene.dataset.starBand=instrument;
  const tip=part===0?'Webb’s mirror gives this star six long spikes.':part===100?'Roman sees the star in visible and near-infrared light.':
   onRight?'Swipe right to draw Roman’s view over Webb’s six long spikes.':'Swipe left to reveal the six long spikes made by Webb’s mirror.';
  if(tip!==hint){$('#hint').textContent=tip;hint=tip}
  const key=part===0?'webb':part===100?'roman':'both';
  if(mode!==key){
   mode=key;
   const [name,credit,hash,desc]=credits[key];
   $('#scope').textContent=name;$('#by').textContent=credit;
   $('#credit').href='atlas/sources.html'+hash;stage.setAttribute('aria-label',desc);
   for(const id of ['roman','webb','both'])$(id==='both'?'#both':'#only-'+id).setAttribute('aria-pressed',String(key===id));
  }
 }
 function still(){
  cancelAnimationFrame(frame);frame=0;
 }
 function animate(ms,step,done){
  still();
  if(motion.matches){step(1);done?.();return}
  const start=performance.now();
  function tick(now){
   const t=clamp((now-start)/ms);
   step(motion.matches?1:t);
   if(t===1||motion.matches){frame=0;done?.()}else frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 function move(value,ms=480){
  const start=part;
  animate(ms,t=>reveal(mix(start,value,ease(t))),()=>{reveal(value);updateRecord()});
 }
 function updateRecord(){
  scene.dispatchEvent(new Event('cliffs-frame'));
 }
 function setClose(on){
  active=on;busy=false;scene.classList.toggle('close',on);scene.classList.remove('moving');
  intro.inert=star.inert=on;back.hidden=compare.hidden=!on;
 }
 function finish(n,keyboard){
  draw(1);setClose(true);reveal(n);
  delete range.dataset.destination;
  updateRecord();
  if(keyboard)range.focus({preventScroll:true});
 }
 function retreat(){
  if(!busy&&!active)return;
  ++request;still();notify('');
  delete range.dataset.destination;
  const returnFocus=compare.contains(document.activeElement)||document.activeElement===back;
  const start=z,amount=part;
  busy=true;active=false;
  scene.classList.add('moving');compare.hidden=true;back.hidden=true;
  animate(960,t=>{
   reveal(amount*(1-ease(clamp(t/.27))));
   draw(start*(1-ease(clamp((t-.27)/.73))));
  },()=>{
   reveal(0);draw(0);setClose(false);updateRecord();
   if(returnFocus)$('#'+original).focus({preventScroll:true});
  });
 }
 function loadRoman(){
  if(decoded)return Promise.resolve();
  if(!roman.hasAttribute('src')||roman.complete&&!roman.naturalWidth){
   roman.src='atlas/assets/rim.webp'+(roman.hasAttribute('src')?'?retry='+request:'');
  }
  return roman.decode().then(()=>{decoded=true});
 }
 async function followStar(ev,n=30,instant=false){
  if(!ready)return;
  ev?.preventDefault();
  if(active||busy)return;
  // Keep the requested split through a slow response, a failed decode
  // and a retry from either the star or the main action.
  if(ev&&range.dataset.destination!==undefined){
   n=+range.dataset.destination;
   instant=true;
  }
  range.dataset.destination=String(n);
  updateRecord();
  const keyboard=ev?.detail===0, run=++request;
  original=ev?.currentTarget===star?'star':'follow';
  busy=true;notify('');
  const slow=setTimeout(()=>{if(run===request&&!decoded)notify('Loading Roman’s view…')},300);
  try{await loadRoman()}
  catch{
   if(run!==request)return;
   busy=false;notify('Roman’s image couldn’t load. Select the star to retry.');return;
  }finally{clearTimeout(slow)}
  if(run!==request)return;
  notify('');
  if(instant){finish(n,keyboard);return}
  intro.inert=star.inert=true;
  if(scene.classList.contains('reader'))stage.scrollIntoView({block:'nearest'});
  scene.classList.add('moving');back.hidden=false;
  if(keyboard)back.focus({preventScroll:true});
  const start=z;
  // Cross the star once in each direction. The resting split leaves its Webb spikes visible.
  animate(2350,t=>{
   draw(mix(start,1,ease(clamp(t/.49))));
   if(t>=.49){
    const sweep=Math.max(64,n);
    reveal(t<.78?sweep*ease((t-.49)/.29):mix(sweep,n,ease((t-.78)/.22)));
   }
  },()=>finish(n,keyboard));
 }
 // Map both plates into the 2000 × 1244 frame used by the atlas. In the
 // opening pose the camera cancels the rotation of the Webb photograph.
 // Only the camera moves. The four corners and centre follow the same matrix.
 let mapWide=false;
 function setupMap(saved){
  const panel=$('#context'),figure=$('#map'),box=$('.map-scene'),action=$('#locate');
  const small=$('#map-webb'),large=$('#map-photo'),line=$('#footprint'),mark=$('#map-star');
  const msg=$('#map-note'),label=$('#reach'),link=$('#map-credit'),span=$('#span');
  const east=[a*2000,b*1244],south=[c*2000,d*1244];
  const point=[east[0]*u+south[0]*v+e*2000,east[1]*u+south[1]*v+f*1244];
  const theta=Math.atan2(east[1],east[0]),fieldWidth=Math.hypot(...east);
  let t=0,id=0,loading=false,goal=false,available=false;
  const matrix=m=>'matrix('+m.join(',')+')';
  function plot(position){
   t=position;
   const w=box.clientWidth,h=box.clientHeight;
   if(!w||!h)return;
   const width=Math.max(w,h/ratio)*1.008;
   const ly=w/h>1.23?80:60;
   const start=width/fieldWidth, end=w*7600/(F.pxPerRadian*ly);
   const k=start*(end/start)**t;
   const angle=theta*(t-1),m=k*Math.cos(angle),n=k*Math.sin(angle);
   const px=mix((w-width)*.4+u*width,w*.545,t);
   const py=mix((h-width*ratio)*.14+v*width*ratio,h*.71,t);
   const [dx,dy]=point,ox=px-m*dx+n*dy,oy=py-n*dx-m*dy;
   const ux=m*east[0]-n*east[1],uy=n*east[0]+m*east[1];
   const vx=m*south[0]-n*south[1],vy=n*south[0]+m*south[1];
   const x=px-ux*u-vx*v,y=py-uy*u-vy*v;
   large.style.transform=matrix([m*2000/2400,n*2000/2400,-n*1244/1492,m*1244/1492,ox,oy]);
   small.style.transform=matrix([ux/iw,uy/iw,vx/ih,vy/ih,x,y]);
   small.style.opacity=1-ease(clamp((t-.36)/.52));
   mark.style.left=px+'px';mark.style.top=py+'px';
   line.style.opacity=ease(clamp((t-.12)/.42));
   line.firstElementChild.setAttribute('points',[[x,y],[x+ux,y+uy],[x+ux+vx,y+uy+vy],[x+vx,y+vy]].join(' '));
   const across=w/k*7600/F.pxPerRadian;
   const distance='≈ '+(across<10?across.toFixed(1):Math.round(across))+' light-years across';
   if(span.textContent!==distance)span.textContent=distance;
  }
  function landed(wide){
   mapWide=wide;
   mark.hidden=!wide;
   large.hidden=!wide;
   small.hidden=wide;
   action.setAttribute('aria-pressed',String(wide));
   label.textContent=wide?'Return to Webb':'Pull back to Carina';
   const [name,credit,hash]=credits[wide?'roman':'webb'];
   link.href='atlas/sources.html'+hash;
   link.firstElementChild.textContent=name;link.lastElementChild.textContent=credit;
   msg.textContent=wide?'The gold outline shows Webb’s field. The ring marks the star’s position.':'';
   figure.setAttribute('aria-label',wide?'Roman’s image of the pale blue bubble. The outlined Webb field sits on its lower rim.':'Webb’s view of the ridge. The star is above the highest peak.');
  }
  async function change(wide,instant=false){
   if(loading)return;
   if(wide&&!available){
    loading=true;action.setAttribute('aria-busy','true');
    const slow=setTimeout(()=>{msg.textContent='Loading the wider field…'},300);
    try{
     large.src='atlas/assets/roman.webp'+(large.hasAttribute('src')?'?retry='+Date.now():'');
     await large.decode();
     available=true;
    }catch{
     msg.textContent='Roman’s image couldn’t load. Select “Pull back to Carina” to try again.';
     return;
    }finally{clearTimeout(slow);loading=false;action.removeAttribute('aria-busy')}
   }
   cancelAnimationFrame(id);goal=wide;
   if(document.activeElement===mark)action.focus({preventScroll:true});
   const from=t,to=wide?1:0,ms=(wide?2150:1650)*Math.abs(to-from);
   if(instant||motion.matches||ms<1){plot(to);landed(wide);return}
   mark.hidden=true;small.hidden=large.hidden=false;
   msg.textContent='';
   link.href='atlas/sources.html';
   link.firstElementChild.textContent='Webb + Roman';
   link.lastElementChild.textContent='Image credits';
   const start=performance.now();
   function track(now){
    const r=motion.matches?1:clamp((now-start)/ms);
    plot(mix(from,to,ease(r)));
    if(r<1)id=requestAnimationFrame(track);
    else landed(wide);
   }
   id=requestAnimationFrame(track);
  }
  function frameMap(){
   const b=box.getBoundingClientRect(),button=action.getBoundingClientRect();
   const depth=Math.max(b.height,button.bottom-b.top);
   if(b.top<0||b.bottom>innerHeight||(button.bottom>innerHeight&&depth<=innerHeight)){
    const margin=clamp((innerHeight-depth)*.3,0,112);
    window.scrollBy(0,b.top-margin);
   }
  }
  action.onclick=()=>{frameMap();change(!goal)};
  $('#to-map').onclick=()=>{
   panel.scrollIntoView({block:'start'});
   action.focus({preventScroll:true});
   frameMap();
   if(!mapWide)change(true);
  };
  mark.onclick=()=>{frameMap();change(false)};
  panel.classList.add('charted');
  figure.hidden=action.hidden=false;
  small.src=webb.currentSrc||webb.src;
  new ResizeObserver(()=>plot(t)).observe(box);
  plot(0);landed(false);
  if(saved?.wide)change(true,true);
 }
 function begin(){
  if(ready||!webb.naturalWidth)return;
  ready=true;
  webb.style.width=iw+'px';webb.style.height=ih+'px';
  geometry();
  const measure=new ResizeObserver(()=>requestAnimationFrame(geometry));
  for(const el of [stage,scene,$('#by')])measure.observe(el);
  star.hidden=scale.hidden=false;$('#invitation').textContent='Follow this star';
  follow.onclick=star.onclick=followStar;back.onclick=retreat;
  reveal(0);scene.classList.add('ready');
  const deep=/^#star-(\d{1,3})$/.exec(location.hash);
  const saved=performance.getEntriesByType('navigation')[0]?.type==='back_forward'&&history.state?.cliffs;
  setupMap(saved);
  if(saved){
   if(Number.isInteger(saved.split)&&saved.split>=0&&saved.split<=100)followStar(null,saved.split,true);
  }else if(deep&&+deep[1]<=100){
   // Return to the saved split without replaying the introductory sweep.
   const instant=location.search==='?from=telescope';
   if(instant)try{history.replaceState(history.state,'',location.pathname+location.hash)}catch{}
   followStar(null,+deep[1],instant);
  }
  document.addEventListener('click',ev=>{
   if(ev.defaultPrevented||ev.button||ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey||!ev.target.closest('a[href]'))return;
   const cliffs={split:active?+range.value:range.dataset.destination!==undefined?+range.dataset.destination:null,wide:mapWide};
   try{history.replaceState({...history.state,cliffs},'')}catch{}
  });
 }
 range.oninput=()=>{still();reveal(+range.value)};
 $('#only-roman').onclick=()=>move(100);$('#only-webb').onclick=()=>move(0);$('#both').onclick=()=>move(30);
 document.addEventListener('keydown',ev=>{
  if(ev.key!=='Escape'||sheet.open||ev.defaultPrevented||(!busy&&!active))return;
  const inScene=scene.contains(ev.target)||ev.target===document.body&&scene.getBoundingClientRect().bottom>0;
  if(inScene){ev.preventDefault();retreat()}
 });
 surface.addEventListener('pointerdown',ev=>{
  if(!ev.isPrimary||ev.button!==0||busy)return;
  const x=ev.clientX,y=ev.clientY;
  press={x,y,id:ev.pointerId,base:part,onHandle:Math.abs(x-clamp(w*part/100,28,w-28))<32&&Math.abs(y-stage.getBoundingClientRect().top-h*(h<=640&&h>w?.46:.49))<36};
  surface.setPointerCapture(ev.pointerId);
 });
 surface.addEventListener('pointermove',ev=>{
  if(press?.id!==ev.pointerId)return;
  const dx=ev.clientX-press.x,dy=ev.clientY-press.y;
  if(!drag&&Math.abs(dx)>6&&Math.abs(dx)>Math.abs(dy)*1.25){
   if(!active){if(Math.abs(dx)>36){press=null;followStar(null)}return}
   still();drag=press;
  }
  if(drag)reveal(Math.round(drag.onHandle?drag.base+dx/w*100:ev.clientX/w*100));
 });
 function release(ev){
  if(ev.pointerId!==press?.id)return;
  if(active&&!drag&&ev.type==='pointerup'&&!press.onHandle&&Math.hypot(ev.clientX-press.x,ev.clientY-press.y)<6)move(Math.round(ev.clientX/w*100),200);
  drag=press=null;
 }
 surface.addEventListener('pointerup',release);surface.addEventListener('pointercancel',release);
 surface.addEventListener('lostpointercapture',release);
 webb.addEventListener('load',begin);
 function unavailable(){
  if(!webb.src.endsWith('webb-small.webp')){webb.src='atlas/assets/webb-small.webp';return}
  notify('Webb’s photograph is unavailable. Open the field guide below.');
 }
 webb.addEventListener('error',unavailable);
 if(webb.complete){if(webb.naturalWidth)begin();else unavailable()}
})();
