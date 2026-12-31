'use strict';
(()=>{
 const id=s=>document.getElementById(s),watch=id('watch'),modal=id('cinema');
 let v=modal.querySelector('video');
 if(typeof modal.showModal!=='function')return;
 const handlers=[];
 function listen(type,fn){
  handlers.push([type,fn]);
  v.addEventListener(type,fn);
 }
 const cues=Array.from(id('cues').children),scene=id('scene'),leave=id('leave'),warning=id('screen-error');
 const paths=[['#guide','Field guide ↓'],['cliffs.html?from=first-light','Explore Cosmic Cliffs →'],['crab.html?from=first-light#webb','Explore Crab Nebula →'],['andromeda.html?from=first-light#split=100&zoom=2','Explore Andromeda →'],['#guide','Field guide ↓']];
 const toggle=id('pause'),seek=id('seek'),mute=id('mute'),expand=id('expand');
 const time=t=>'0:'+String(Math.floor(t)).padStart(2,'0');
 function sync(){
  const paused=v.paused||v.ended;
  toggle.setAttribute('aria-label',v.ended?'Replay film':paused?'Play film':'Pause film');
  toggle.querySelector('path').setAttribute('d',paused?'M7 5L18 12L7 19Z':'M7 5v14M17 5v14');
  toggle.querySelector('path').setAttribute('stroke-width',paused?'2':'4');
  mute.setAttribute('aria-label',v.muted?'Unmute soundtrack':'Mute soundtrack');
  mute.classList.toggle('muted',v.muted);
 }
 const origins=['Orbital illustration','Webb · Infrared','Webb · Infrared','WISE · Infrared','Orbital illustration'];
 const chapterIds=['dawn','cliffs','crab','andromeda','return'];
 // Keep a labelled preview separate from the video and the seek preview.
 const curtain=id('film-loading'),art=curtain.querySelector('.opening-art'),read=id('loading-read');
 function paintOpening(){
  if(curtain.hidden)return;
  const i=Math.max(0,selected),slug=chapterIds[i];
  if(curtain.dataset.chapter!==slug){
   curtain.dataset.chapter=slug;
   art.style.backgroundImage=i?'url("cinema/thumbs/'+slug+'.jpg")':'';
   read.href='read-film.html#'+slug;
   read.setAttribute('aria-label','Read scene, '+cues[i].textContent);
   id('loading-scene').textContent=cues[i].textContent;
  }
  const label=v.paused?'Preview · Loading film · Paused':'Scene preview · Loading film';
  if(id('loading-label').textContent!==label)id('loading-label').textContent=label;
 }
 function clearOpening(){
  if(curtain.hidden)return;
  const focused=document.activeElement===read;
  curtain.hidden=true;
  v.removeAttribute('aria-busy');
  if(focused&&modal.open&&warning.hidden)toggle.focus({preventScroll:true});
 }
 function frameReady(){
  if(returning===null&&v.readyState>=2&&!v.seeking&&!v.error)clearOpening();
 }
 function showOpening(){
  if(v.readyState>=2&&!v.seeking&&returning===null)return;
  curtain.hidden=false;
  v.setAttribute('aria-busy','true');
  paintOpening();
 }
 function chooseTime(at){
  dismissFrame();
  if(!curtain.hidden)openingAt=at;
  if(!curtain.hidden&&v.readyState===0){
   returning=at;
   // A new choice takes precedence over a pending return fragment.
   if(v.getAttribute('src')?.includes('#t=')){
    v.src=v.getAttribute('src').split('#')[0];
   }
  }
  v.currentTime=at;
  update();
 }
 for(const type of ['loadeddata','canplay','playing','seeked','timeupdate'])listen(type,frameReady);
 for(const type of ['play','pause'])listen(type,paintOpening);
 modal.addEventListener('close',()=>{
  if(modal.open)return;
  const pending=!curtain.hidden||(!warning.hidden&&v.readyState<2)||
   (v.readyState<3&&v.networkState===v.NETWORK_LOADING);
  clearOpening();
  if(pending){
   v.pause();v.removeAttribute('src');v.preload='none';v.load();
  }
 });
 const recovery=connectRecovery(modal,warning,toggle,()=>{
  update();sync();offerFrame();
 });
 function snapshot(index){
  const i=Math.max(0,index);
  return {slug:chapterIds[i],name:cues[i].textContent,at:i*8};
 }
 function unavailable(){
  if(!modal.open||!v.error)return;
  clearOpening();
  stopPreview();
  if(player.hidden)return;
  recovery.fail(savedPosition());
 }
 function savedPosition(){
  // A seek target may be far ahead of the last frame we could show.
  const last=returning??frameAt??openingAt??Math.max(0,selected)*8;
  const at=Math.min(39.999,Math.floor(last*1000)/1000);
  const sceneIndex=chapterAt(at);
  returning=null;frameAt=null;openingAt=null;
  return {...snapshot(sceneIndex),at,file:v.getAttribute('src').split('#')[0]};
 }
 function playPause(){abortFrame(false);if(v.paused||v.ended)play();else v.pause()}
 toggle.onclick=playPause;
 listen('click',playPause);
 mute.onclick=()=>{v.muted=!v.muted;sync()};
 for(const e of ['play','pause','ended','volumechange'])listen(e,sync);
 if(document.fullscreenEnabled&&document.documentElement.requestFullscreen){
  expand.hidden=false;
  expand.onclick=async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
   catch{expand.hidden=true}
  };
  document.addEventListener('fullscreenchange',()=>expand.setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen'));
 }
 // Show representative chapter stills only on a deliberate seek. During a drag
 // update the slider and chapter links, then ask the decoder to seek once.
 const preview=id('scene-preview'),strip=preview.querySelector('.scene-strip');
 let gesture=null,delay,chapter=-1;
 const chapterAt=t=>Math.min(4,Math.floor(t/8));
 function displayPosition(t,shown=t){
  const i=chapterAt(t);
  id('clock').textContent=time(t);
  const tenth=Math.round(t*10)%10;
  seek.setAttribute('aria-valuetext',cues[i].textContent+', '+time(t)+(tenth&&v.paused?'.'+tenth:'')+' of 0:40');
  selectScene(chapterAt(shown));
 }
 function showPreview(t){
  dismissFrame();
  clearBuffer();
  if(!strip.childElementCount){
   for(const slug of chapterIds){
    const img=new Image();
    img.alt='';
    img.onerror=()=>img.classList.add('broken');
    img.src='cinema/thumbs/'+slug+'.jpg';
    strip.append(img);
   }
  }
  const i=chapterAt(t);
  if(chapter!==i){
   chapter=i;
   [...strip.children].forEach((img,k)=>{
    img.style.setProperty('--offset',k-i);
    img.classList.toggle('active',k===i);
   });
   id('preview-label').textContent='Scene preview  ·  0'+(i+1)+' / 05';
   id('preview-name').textContent=cues[i].textContent;
  }
  id('preview-time').textContent=time(t)+'.'+(Math.round(t*10)%10)+'  /  0:40';
  preview.hidden=false;
 }
 function stopPreview(){
  clearTimeout(delay);
  gesture=null;
  const visible=!preview.hidden;
  preview.hidden=true;
  if(visible&&modal.open&&!v.error){update();checkBuffer();offerFrame()}
 }
 function begin(kind){
  if(gesture||!modal.open||!warning.hidden||!v.readyState||v.ended)return;
  clearTimeout(delay);
  gesture={kind,resume:!v.paused};
  v.pause();
  showPreview(seek.valueAsNumber);
 }
 function finish(kind,commit=true){
  if(!gesture||gesture.kind!==kind)return;
  const {resume}=gesture,at=seek.valueAsNumber;
  gesture=null;
  if(commit&&modal.open&&!document.hidden&&warning.hidden){
   v.currentTime=at;
   update();
   if(resume&&at<40)play();
  }else update();
  if(commit&&!resume&&kind==='keys')delay=setTimeout(stopPreview,1100);
  else stopPreview();
 }
 seek.addEventListener('pointerdown',e=>{
  if(e.button===0&&e.isPrimary)begin(e.pointerId);
 });
 window.addEventListener('pointerup',e=>finish(e.pointerId));
 window.addEventListener('pointercancel',e=>finish(e.pointerId,false));
 const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown','Home','End'];
 seek.addEventListener('keydown',e=>{if(keys.includes(e.key))begin('keys')});
 seek.addEventListener('keyup',e=>{if(keys.includes(e.key))finish('keys')});
 seek.addEventListener('input',()=>{
  const at=seek.valueAsNumber;
  if(gesture){displayPosition(at);showPreview(at);return}
  // Native assistive input may change the range without pointer/key events.
  chooseTime(at);
  if(curtain.hidden&&v.paused&&warning.hidden){showPreview(at);clearTimeout(delay);delay=setTimeout(stopPreview,1100)}
 });
 seek.addEventListener('blur',()=>{if(gesture?.kind==='keys')finish('keys');if(!gesture)stopPreview()});
 function cancelSeek(){if(gesture||!preview.hidden){stopPreview();update()}}
 window.addEventListener('blur',cancelSeek);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelSeek()});
 listen('play',()=>{if(!v.paused)cancelSeek()});
 modal.addEventListener('close',stopPreview);

 modal.addEventListener('keydown',e=>{
  if(!end.hidden||!warning.hidden)return;
  if(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
  if(e.key==='k'){e.preventDefault();playPause()}
  if(e.key==='m'){e.preventDefault();mute.click()}
  if(e.target!==seek&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault();chooseTime(Math.max(0,Math.min(40,(returning??v.currentTime)+(e.key==='ArrowLeft'?-5:5))));
  }
 });
 let selected=-1,returning=null,frameAt=null,openingAt=null;
 function holdingFrame(){
  return frameAt!==null&&curtain.hidden&&preview.hidden&&v.seeking;
 }
 function update(){
  if(!warning.hidden||gesture)return;
  const position=returning??(v.currentTime||0);
  seek.value=position;
  if(!v.seeking&&v.readyState>=2&&!v.error&&returning===null){
   frameAt=position;openingAt=null;
  }
  displayPosition(position,holdingFrame()?frameAt:position);
 }
 function selectScene(at){
  if(at===selected)return;
  selected=at;paintOpening();
  cues.forEach((btn,i)=>{if(i===at)btn.setAttribute('aria-current','true');else btn.removeAttribute('aria-current')});
  const sourceLine=document.createElement('small');
  sourceLine.textContent=origins[at];
  scene.href=paths[at][0];
  scene.replaceChildren(sourceLine,document.createTextNode(paths[at][1]));
  id('movie-notes').href='scenes.html#'+chapterIds[at];
 }
 function play(){v.play().catch(e=>{if(e.name!=='AbortError'&&v.error)unavailable()})}
 const wideFile=watch.getAttribute('href');
 let quality='1080p';
 const qualityButton=id('film-quality'),qualityStatus=id('quality-status');
 const withQuality=(file,q)=>file.replace(/(?:-4k)?\.mp4$/,q==='4K'?'-4k.mp4':'.mp4');
 const source=()=>withQuality(matchMedia('(orientation:portrait)').matches?'cinema/first-light-portrait.mp4':wideFile,quality);
 function qualityLabel(){
  qualityButton.textContent=swap?.kind==='quality'?'Cancel loading '+swap.targetQuality:quality+' · Switch to '+(quality==='4K'?'1080p':'4K');
  qualityButton.setAttribute('aria-label',swap?.kind==='quality'?'Cancel loading '+swap.targetQuality:'Current resolution '+quality+'. Switch to '+(quality==='4K'?'1080p':'4K'));
 }

 let coverAt=0;
 function prepareCover(){
  const top=id('top'),controls=top.querySelector('.cover-control');
  if(!controls)return;
  const title=id('film-title'),tag=top.querySelector('.titles p'),cue=id('observation-cue');
  const status=top.querySelector('.cover-status'),markers=top.querySelector('.cover-index');
  const readLink=id('read-first'),guide=id('about-film'),sky=top.querySelector('.sunrise');
  const choices=[
   {name:title.textContent,caption:cue.textContent,tag:tag.textContent},
   {name:'Cosmic Cliffs',image:'atlas/assets/webb-small.webp',alt:'A golden ridge of dust beneath blue light and bright stars in Webb’s infrared view.'},
   {name:'Crab Nebula',image:'plates/weic2326e.jpg',alt:'Orange filaments surround a pale blue centre in Webb’s infrared view.'},
   {name:'Andromeda',image:'frames/wise.jpg',alt:'Infrared light traces a turquoise disc around Andromeda’s bright centre in the WISE image.'}
  ];
  const previous=id('cover-prev'),next=id('cover-next');
  let requested=0,serial=0,photo=null,outgoing=null;
  const motion=matchMedia('(prefers-reduced-motion: no-preference)');
  function dissolve(last,i){
   outgoing?.remove();outgoing=null;
   if(!motion.matches||!top.animate||!serial)return;
   const copy=last.cloneNode(false);
   copy.removeAttribute('id');copy.setAttribute('aria-hidden','true');
   copy.className='departing'+(last===sky?' sunrise':'');
   if(last!==sky){
    copy.style.objectPosition=getComputedStyle(last).objectPosition;
    copy.alt='';
   }
   outgoing=copy;top.insertBefore(copy,sky);
   const fade=copy.animate([{opacity:1},{opacity:0}],{duration:620,easing:'cubic-bezier(.26,.6,.21,1)'});
   fade.onfinish=fade.oncancel=()=>{copy.remove();if(outgoing===copy)outgoing=null};
  }
  function show(i,image){
   status.classList.remove('problem');
   const item=choices[i],slug=chapterIds[i],at=i*8,clock='0'+time(at);
   coverAt=at;
   if(photo||image)dissolve(photo||sky,i);
   const optics=id('optics');
   const field=i===1?'carina':i===2?'crab':i===3?'m31':'';
   optics.href='telescope.html'+(field?'?field='+field:'');
   optics.setAttribute('aria-label',field?'Open telescope · '+item.name:'Open telescope · Compare observations');
   photo?.remove();
   photo=image;
   if(photo){
    top.dataset.cover=slug;
    top.insertBefore(photo,sky);
    const link=document.createElement('a');
    link.href=['','cliffs.html','crab.html#webb','andromeda.html#split=100&zoom=2'][i];
    const credit=document.createElement('a');
    credit.href='#credit-'+slug;
    credit.textContent=origins[i];
    credit.setAttribute('aria-label',origins[i]+' · Image credit and source');
    link.textContent='Explore →';
    link.setAttribute('aria-label','Explore '+item.name+' · '+origins[i]);
    cue.replaceChildren(credit,link);
   }else{
    delete top.dataset.cover;
    cue.textContent=item.caption;
   }
   title.textContent=item.name;
   tag.textContent=i?'First Light · '+clock:item.tag;
   watch.href=wideFile+(at?'#t='+at:'');
   watch.querySelector('b').textContent=i?'Play from':'Watch film';
   watch.querySelector('span').textContent=i?clock:'00:40';
   watch.setAttribute('aria-label',i?'Play from '+clock+' · '+item.name+' · First Light':'Watch film · First Light · 40 seconds');
   readLink.href='read-film.html#'+(i?slug:'first-light');
   readLink.setAttribute('aria-label','Read '+item.name);
   guide.href='scenes.html#'+slug;
   Array.from(markers.children).forEach((m,n)=>m.classList.toggle('current',i===n));
   previous.setAttribute('aria-label','Previous scene · '+choices[(i+3)%4].name);
   next.setAttribute('aria-label','Next scene · '+choices[(i+1)%4].name);
   if(serial)status.textContent=(i+1)+' of 4. '+item.name+'. '+(i?origins[i]+', '+at+' seconds.':item.caption);
  }
  // Only commit a new title and its actions once the corresponding image is ready.
  async function choose(i){
   requested=(i+choices.length)%choices.length;
   const target=requested,item=choices[target],job=++serial;
   if(!target){show(0,null);return}
   const photo=new Image();
   photo.className='cover-photo';photo.alt=item.alt;
   status.classList.remove('problem');
   status.textContent='Loading '+item.name;
   try{
    photo.src=item.image;
    await photo.decode();
    if(job===serial)show(target,photo);
   }catch{
    if(job!==serial)return;
    status.classList.add('problem');
    status.textContent=item.name+' unavailable. Try the scene guide.';
   }
  }
  watch.addEventListener('click',()=>{
   // Keep the scene that was visible at the instant Play was pressed.
   serial++;requested=coverAt/8;
   status.textContent='';status.classList.remove('problem');
  });
  previous.onclick=()=>choose(requested-1);
  next.onclick=()=>choose(requested+1);
  controls.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
   const targets={ArrowLeft:requested-1,ArrowRight:requested+1,Home:0,End:3};
   if(!Object.hasOwn(targets,e.key))return;
   e.preventDefault();choose(targets[e.key]);
  });
  // Leave browser edge gestures, scrolling, pinch zoom and links alone.
  let start=null;
  top.addEventListener('touchstart',e=>{
   const t=e.touches[0];
   start=location.hash==="#first-light"&&e.touches.length===1&&!e.target.closest('header,a,button,.deck')&&
    t.clientX>28&&t.clientX<innerWidth-28?[t.clientX,t.clientY]:null;
  },{passive:true});
  top.addEventListener('touchcancel',()=>{start=null},{passive:true});
  top.addEventListener('touchend',e=>{
   if(!start)return;
   const t=e.changedTouches[0],dx=t.clientX-start[0],dy=t.clientY-start[1];
   start=null;
   if(Math.abs(dx)>48&&Math.abs(dx)>2*Math.abs(dy))choose(requested+(dx<0?1:-1));
  },{passive:true});
  show(0,null);controls.hidden=markers.hidden=false;
 }
 prepareCover();
 watch.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button!==0)return;
  e.preventDefault();recovery.clear();
  quality='1080p';qualityStatus.textContent='';qualityLabel();
  resetPlayer();
  // A tap in WebKit may leave focus on the fragment. Give the dialog its own return point.
  watch.focus({preventScroll:true});
  modal.showModal();leave.focus();
  const file=source()+(coverAt?'#t='+coverAt:'');
  v.preload='none';
  returning=null;
  if(v.getAttribute('src')!==file||v.error||!v.readyState){
   if(coverAt)returning=coverAt;
   v.src=file;
  }else v.currentTime=coverAt;
  update();showOpening();play();
 });
 cues.forEach((btn,i)=>btn.onclick=()=>{
  if(!warning.hidden){selectScene(i);recovery.choose(snapshot(i));return}
  chooseTime(Number(btn.dataset.cue));play();
 });
 for(const type of ['loadedmetadata','loadeddata','timeupdate','waiting','seeking','seeked','ended'])listen(type,update);
 listen('error',unavailable);
 leave.onclick=()=>modal.close();
 modal.addEventListener('click',e=>{if(e.target.closest('a')){v.pause();modal.close()}});
 modal.addEventListener('close',()=>{if(modal.open)return;v.pause();if(document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{});if(document.activeElement===document.body)watch.focus({preventScroll:true})});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)v.pause()});
 const end=id('encore'), player=modal.querySelector('.auditorium'),next=id('next-film');
 // A stalled download alone does not mean the viewer has run out of frames.
 const buffer=id('buffer-state'),reloadHeld=id('reload-held');
 let reloadTimer=null;
 const stamp=t=>time(t)+'.'+(Math.floor(t*10)%10);
 // WebKit may stay in waiting after the server is available again. Offer
 // a choice, without classifying a slow stream as a fatal error.
 function offerReload(){
  if(!waitingForData()||frameAt===null)return;
  reloadHeld.textContent='Reload at '+stamp(frameAt);
  reloadHeld.hidden=false;
 }
 reloadHeld.onclick=()=>{
  if(!waitingForData()||frameAt===null)return;
  const saved=savedPosition();
  clearBuffer();dismissFrame();
  recovery.restart(saved);
 };
 let bufferTimer=null,pendingCue=null;
 function clearBuffer(){
  clearTimeout(reloadTimer);reloadTimer=null;
  if(document.activeElement===reloadHeld&&modal.open&&warning.hidden)toggle.focus({preventScroll:true});
  reloadHeld.hidden=true;
  clearTimeout(bufferTimer);bufferTimer=null;
  pendingCue?.removeAttribute('data-pending');pendingCue=null;
  if(buffer.textContent)buffer.textContent='';
 }
 function waitingForData(){
  return modal.open&&!document.hidden&&warning.hidden&&curtain.hidden&&
   !player.hidden&&preview.hidden&&!gesture&&!v.ended&&!v.error&&
   (holdingFrame()||(!v.paused&&v.readyState<3));
 }
 function describeBuffer(){
  const pending=holdingFrame()?cues[chapterAt(v.currentTime)]:null;
  if(pending!==pendingCue){
   pendingCue?.removeAttribute('data-pending');
   pendingCue=pending;
   pendingCue?.setAttribute('data-pending','');
  }
  const text=pending?'Seeking':'Buffering';
  if(buffer.textContent!==text)buffer.textContent=text;
  if(!reloadHeld.hidden)offerReload();
  else if(reloadTimer===null)reloadTimer=setTimeout(offerReload,5550);
 }
 function checkBuffer(){
  if(!waitingForData()){clearBuffer();return}
  if(buffer.textContent){describeBuffer();return}
  if(bufferTimer!==null)return;
  bufferTimer=setTimeout(()=>{
   bufferTimer=null;
   if(waitingForData())describeBuffer();
  },450);
 }
 for(const name of ['waiting','seeking','seeked','playing','canplay','timeupdate','pause'])
  listen(name,checkBuffer);
 for(const name of ['ended','emptied','error','loadstart'])listen(name,clearBuffer);
 modal.addEventListener('close',clearBuffer);
 document.addEventListener('visibilitychange',checkBuffer);

 function showNext(){
  dismissFrame();
  clearBuffer();
  stopPreview();clearOpening();
  if(!modal.open)return;
  player.hidden=true;end.hidden=false;
  modal.setAttribute('aria-labelledby','next-title');
  modal.scrollTop=0;
  next.focus({preventScroll:true});
 }
 function resetPlayer(){
  dismissFrame();
  stopPreview();frameAt=null;openingAt=null;clearBuffer();
  end.hidden=true;player.hidden=false;
  modal.setAttribute('aria-labelledby','movie-title');
  modal.scrollTop=0;
 }
 function replay(){
  recovery.clear();
  resetPlayer();
  if(!v.getAttribute('src')||v.error)v.src=source();
  else v.currentTime=0;
  update();showOpening();toggle.focus({preventScroll:true});play();
 }
 listen('ended',()=>{if(v.ended)showNext()});
 id('again').onclick=replay;
 id('end-close').onclick=()=>modal.close();
 // A queued close event may arrive after an immediate history return.
 modal.addEventListener('close',()=>{if(!modal.open)resetPlayer()});
 // Restore the closing screen only for a visit that began on its strip.
 const closingLink=slug=>['end-credits','end-guide'].includes(slug)?id(slug):['cliffs','crab','andromeda'].includes(slug)?id('visit-'+slug):null;
 end.addEventListener('click',e=>{
  const item=e.target.closest('a');
  if(!item||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button!==0)return;
  const slug=item.id.startsWith('visit-')?item.id.slice(6):item.id;
  if(!closingLink(slug))return;
  try{history.replaceState({...history.state,closingVisit:slug},'')}catch{}
 });
 function openClosing(){
  const explicit=/^#next(?:-(cliffs|crab|andromeda))?$/.exec(location.hash);
  const item=closingLink(explicit?explicit[1]:history.state?.closingVisit);
  if(!explicit&&!item)return;
  const state={...history.state};
  if(!['end-credits','end-guide'].includes(state.closingVisit))delete state.closingVisit;
  try{history.replaceState(state,'',explicit?location.href.split('#')[0]:location.href)}catch{}
  if(!modal.open)modal.showModal();
  showNext();
  if(item){
   item.focus({preventScroll:true});
   item.scrollIntoView({block:'nearest',behavior:'instant'});
  }
 }
 function forgetClosing(){
  if(!history.state?.closingVisit)return;
  const state={...history.state};
  delete state.closingVisit;
  try{history.replaceState(state,'')}catch{}
 }
 id('again').addEventListener('click',forgetClosing);
 id('end-close').addEventListener('click',forgetClosing);
 modal.addEventListener('cancel',forgetClosing);
 addEventListener('popstate',()=>{
  if(history.state?.closingVisit)openClosing();
  else if(modal.open&&!end.hidden&&['#film-notes','#guide'].includes(location.hash))modal.close();
 });
 addEventListener('pageshow',e=>{if(e.persisted)openClosing()});
 // This visit belongs to one history entry. Don't use the Field Guide bookmark.
 const filmToken=/^#film=(\d{2,3})&mute=([01])$/;
 function parseVisit(value){
  const match=filmToken.exec(value||'');
  if(!match||(match[1]!=='00'&&Number(match[1])<80)||Number(match[1])>=320)return null;
  return {at:Number(match[1])/10,muted:match[2]==='1'};
 }
 function remember(token,url){
  const state={...history.state};
  if(token)state.filmVisit=token;
  else delete state.filmVisit;
  try{history.replaceState(state,'',url)}catch{/* Local file policies vary. */}
 }
 scene.addEventListener('click',e=>{
  if(e.defaultPrevented||!warning.hidden||selected<1||selected>3)return;
  // At a chapter boundary the clicked label is authoritative.
  const at=holdingFrame()?frameAt:(returning??v.currentTime);
  const tick=Math.min(selected*80+79,Math.max(selected*80,Math.floor(at*10)));
  const suffix=tick+'&mute='+(v.muted?1:0);
  const dest=new URL(paths[selected][0],document.baseURI);
  dest.search+='&tick='+suffix;
  scene.href=dest.href;
  if(!(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey))remember('#film='+suffix,location.href);
 });
 function rejoin(){
  const token=location.hash.startsWith('#film=')?location.hash:history.state?.filmVisit;
  const visit=parseVisit(token);
  if(!visit)return;
  remember(null,location.hash===token?location.href.split('#')[0]:location.href);
  recovery.clear();resetPlayer();
  if(!modal.open)modal.showModal();
  v.pause();v.muted=visit.muted;
  returning=visit.at;
  v.preload='auto';
  v.src=source()+'#t='+visit.at;
  update();sync();showOpening();toggle.focus({preventScroll:true});
 }
 listen('loadedmetadata',()=>{
  if(returning===null)return;
  const at=returning;
  openingAt=at;returning=null;
  v.currentTime=at;update();sync();
 });
 modal.addEventListener('close',()=>{if(!modal.open)returning=null});
 addEventListener('pageshow',rejoin);
 addEventListener('pagehide',()=>v.pause());

 // Keep the current decoder in place until the requested edit is ready.
 const change=id('reframe'),tray=change.parentElement,notice=id('frame-status');
 let swap=null;
 const sizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(offerFrame):null;
 function dispose(movie){
  movie.pause();movie.removeAttribute('src');movie.preload='none';movie.load();
 }
 function abortFrame(resume,message=''){
  if(!swap)return;
  const last=swap;swap=null;
  clearTimeout(last.timer);
  last.stop();dispose(last.movie);
  if(last.kind==='quality')qualityStatus.textContent=message||'Resolution change cancelled';
  else notice.textContent=message;
  qualityLabel();
  if(resume&&last.running&&modal.open&&!document.hidden&&!v.error&&!v.ended)play();
  offerFrame();
 }
 function dismissFrame(){
  abortFrame(false);
  notice.textContent='';
  if(document.activeElement===change&&modal.open&&warning.hidden)toggle.focus({preventScroll:true});
  change.hidden=true;
 }
 function offerFrame(){
  if(swap?.kind==='quality'){change.hidden=true;return}
  if(!modal.open||player.hidden||!warning.hidden||!curtain.hidden||!preview.hidden||
    !v.videoWidth||v.error||v.ended||v.seeking||document.hidden){dismissFrame();return}
  const file=source(),tall=file.includes('portrait'),box=v.getBoundingClientRect();
  const w=box.width,h=box.height,r=v.videoWidth/v.videoHeight,other=tall?9/16:16/9;
  const iw=Math.min(w,h*r),ih=iw/r,target=Math.min(w,h*other);
  const space=tall?(h-ih)/2:(w-iw)/2;
  if(file===v.getAttribute('src')?.split('#')[0]||target*target/other<1.2*iw*ih||
    space<(tall?114:154)||h<140){
   if(swap)abortFrame(true);
   dismissFrame();return;
  }
  tray.classList.toggle('tall',tall);
  tray.classList.toggle('busy',!!swap);
  tray.style.setProperty('--fx',(tall?w/2:w-space/2)+'px');
  tray.style.setProperty('--fy',(tall?h-space/2:h/2)-6+'px');
  tray.style.setProperty('--fw',(tall?w-28:space-16)+'px');
  const label=tall?'Portrait':'Widescreen';
  change.querySelector('span').textContent=swap?'Cancel':label;
  change.setAttribute('aria-label',swap?'Cancel loading '+label:'Switch to '+label+' at this time');
  change.hidden=false;
  if(change.offsetWidth+12>(tall?w:space))dismissFrame();
 }
 change.onclick=()=>{
  if(swap){abortFrame(true);return}
  if(change.hidden)return;
  startSwap(source(),'frame');
 };
 qualityButton.onclick=()=>{
  if(swap){abortFrame(true);return}
  if(!modal.open||player.hidden||!warning.hidden||v.seeking||v.error||v.ended||!v.readyState)return;
  const target=quality==='4K'?'1080p':'4K';
  startSwap(withQuality(v.getAttribute('src').split('#')[0],target),'quality',target);
 };
 function startSwap(file,kind,targetQuality){
  if(v.seeking||v.error||v.ended)return;
  const at=v.currentTime,movie=document.createElement('video');
  if(file===v.getAttribute('src')?.split('#')[0])return;
  const job=swap={movie,running:!v.paused,kind,targetQuality};
  const failure=kind==='quality'?targetQuality+' unavailable; continuing at '+quality:(file.includes('portrait')?'Portrait':'Widescreen')+' unavailable';
  v.pause();clearBuffer();
  for(const key of ['playsinline','aria-label','aria-describedby'])movie.setAttribute(key,v.getAttribute(key));
  movie.muted=true;movie.preload='auto';
  const events=['loadedmetadata','loadeddata','canplay','seeked','error'];
  function ready(){
   if(job!==swap)return;
   if(movie.error){abortFrame(true,failure);return}
   if(!movie.readyState||movie.seeking)return;
   if(Math.abs(movie.currentTime-at)>.012){movie.currentTime=at;return}
   if(movie.readyState<2)return;
   if(!modal.open||document.hidden||(kind==='frame'&&source()!==file)||v.error||v.seeking||!v.paused){
    abortFrame(false);return;
   }
   job.stop();clearTimeout(job.timer);swap=null;
   const previous=v;
   sizeObserver?.unobserve(previous);
   for(const [type,fn] of handlers)previous.removeEventListener(type,fn);
   movie.muted=previous.muted;movie.volume=previous.volume;
   previous.replaceWith(movie);v=movie;
   for(const [type,fn] of handlers)v.addEventListener(type,fn);
   dispose(previous);sizeObserver?.observe(v);
   if(kind==='quality'){quality=targetQuality;qualityStatus.textContent=quality+' selected';qualityLabel()}
   dismissFrame();update();sync();
   if(job.running)play();
  }
  job.stop=()=>events.forEach(name=>movie.removeEventListener(name,ready));
  events.forEach(name=>movie.addEventListener(name,ready));
  job.timer=setTimeout(()=>{if(swap===job)abortFrame(true,failure)},12000);
  if(kind==='quality'){qualityStatus.textContent='Loading '+targetQuality+'…';qualityLabel()}
  else notice.textContent='Loading film…';
  offerFrame();
  if(swap===job)movie.src=file+'#t='+at;
 }
 sizeObserver?.observe(v);
 window.addEventListener('resize',offerFrame);
 for(const type of ['loadeddata','seeked','canplay','playing'])listen(type,offerFrame);
 for(const type of ['error','seeking','emptied','ended'])listen(type,dismissFrame);
 modal.addEventListener('close',()=>{if(!modal.open)dismissFrame()});
 document.addEventListener('visibilitychange',offerFrame);
 window.addEventListener('pagehide',dismissFrame);

 openClosing();
 function connectRecovery(dialog,panel,control,restore){
  const retry=panel.querySelector('#retry-film'),other=panel.querySelector('#other-frame');
  const info=panel.querySelector('.recovery-info');
  let requested=null,loading=false;
  function describe(){
   const {file,slug,name,at,end}=requested;
   const frame=new URL('cinema/thumbs/'+slug+'.jpg',document.baseURI);
   panel.style.setProperty('--still','url("'+frame.href+'")');
   panel.querySelector('#read-failed').href='read-film.html#'+slug;
   panel.querySelector('#direct').href=file+'#t='+at+(end?','+end:'');
   other.textContent=file.includes('portrait')?'Try widescreen':'Try portrait';
   const position=at?' · '+stamp(at):'';
   const label=loading?'Reloading film':at?'Playback interrupted':'Film unavailable';
   const title=panel.querySelector('.missing');
   if(title.textContent!==label)title.textContent=label;
   info.textContent=name+position+' · '+(file.includes('portrait')?'Portrait':'Widescreen')+(loading?' · Loading…':'');
  }
  function clear(){
   requested=null;loading=false;
   panel.hidden=true;dialog.classList.remove('interrupted');
  }
  function fail(snapshot,restart=false){
   if(!dialog.open)return;
   const first=!requested;
   requested=requested||snapshot;
   selectScene(chapterAt(requested.at));
   loading=restart;
   v.pause();
   dialog.classList.add('interrupted');panel.hidden=false;describe();
   if(first)retry.focus({preventScroll:true});
  }
  function reload(switchFrame){
   if(!requested)return;
   if(switchFrame)requested.file=withQuality(requested.file.includes('portrait')?'cinema/first-light.mp4':'cinema/first-light-portrait.mp4',quality);
   loading=true;describe();
   v.pause();v.preload='auto';
   v.dataset.film=requested.file;
   v.src=requested.file+'#t='+requested.at;
  }
  function finishRecovery(){
   if(!loading||!requested||!dialog.open||v.error||v.seeking||v.readyState<2)return;
   if(Math.abs(v.currentTime-requested.at)>.012){
    v.currentTime=requested.at;return;
   }
   const saved=requested,focus=panel.contains(document.activeElement)||document.activeElement===dialog;
   clear();restore(saved);
   if(focus)control.focus({preventScroll:true});
  }
  for(const name of ['loadeddata','seeked','canplay'])listen(name,finishRecovery);
  retry.onclick=()=>reload(false);
  other.onclick=()=>reload(true);
  dialog.addEventListener('close',()=>{if(!dialog.open)clear()});
  return {fail,clear,restart(saved){fail(saved,true);reload(false)},choose(snapshot){if(requested){Object.assign(requested,snapshot);describe()}}};
 }
})();
