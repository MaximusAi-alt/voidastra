'use strict';
(()=>{
 const all=[...document.querySelectorAll('article')],nav=[...document.querySelectorAll('nav a')];
 const dialog=document.querySelector('dialog'),video=dialog.querySelector('video'),close=dialog.querySelector('.strip button'),notice=document.querySelector('#notice');
 let start=0,stop=0,finished=false,token=0;
 function refresh(){
  if(dialog.open)dialog.close();
  const current=all.find(a=>'#'+a.id===location.hash)||all[0];
  // The filmstrip already supplies a small preview of every scene. Upgrade
  // only the selected frame. Browsers without scripting use the original JPEGs.
  const frame=current.querySelector('.sky');
  const preview=frame.previousElementSibling;
  if(preview){
    frame.fetchPriority='high';
    // Keep a picture under the full still while the network catches up.
    frame.style.background='center / cover no-repeat url("'+preview.srcset+'")';
    frame.addEventListener('load',()=>{frame.style.background=''}, {once:true});
    frame.addEventListener('error',()=>{
      frame.src=preview.srcset;
      frame.alt+=' Preview. Full frame unavailable.';
    },{once:true});
    preview.remove();
  }
  nav.forEach((a,i)=>{if(all[i]===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  document.title=current.dataset.title+' · First Light · VOID';
 }
 window.addEventListener('hashchange',refresh);
 refresh();
 if(typeof dialog.showModal!=='function')return;
 function reset(){
   if(!dialog.open||video.readyState<1)return;
   video.currentTime=start;
   finished=false;
 }
 function play(){
  const serial=token;
  video.play().catch(e=>{if(serial===token&&e.name!=='AbortError')unavailable()});
 }
 const pause=dialog.querySelector('#pause'),mute=dialog.querySelector('#mute'),slider=dialog.querySelector('input'),clock=dialog.querySelector('time');
 const recovery=connectRecovery(dialog,video,notice,pause,({file})=>{
  dialog.classList.toggle('portrait',file.includes('portrait'));
  reset();reflect();
 });
 const readFrame=dialog.querySelector('#read-frame'),frameText=dialog.querySelector('#frame-text');
 const comparing=()=>dialog.classList.contains('comparing');
 function setView(mode){
  dialog.dataset.view=mode;
  for(const button of frameText.querySelectorAll('[data-mode]')){
   button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
  }
 }
 function endComparison(focus){
  const button=frameText.querySelector('.show-pair');
  frameText.querySelector('.pair').hidden=true;
  button.setAttribute('aria-expanded','false');
  readFrame.removeAttribute('aria-label');
  delete dialog.dataset.view;
  dialog.classList.remove('comparing');
  if(focus)button.focus();
 }
 function compare(button){
  const pair=frameText.querySelector('.pair'),plate=pair.querySelector('.original');
  video.pause();
  if(!plate.querySelector('img')){
   const img=new Image(),status=plate.querySelector('[role=status]');
   img.alt=plate.dataset.alt;
   img.hidden=true;
   status.textContent='Loading image…';
   img.onload=()=>{status.hidden=true;img.hidden=false};
   img.onerror=()=>{img.remove();status.textContent='Image unavailable. See the source link below.'};
   plate.append(img);
   img.src=plate.dataset.file;
  }
  pair.querySelector('.movie-label span').textContent=frameText.querySelector('.timecode span').textContent;
  button.setAttribute('aria-expanded','true');
  readFrame.setAttribute('aria-label','Back to reading');
  pair.hidden=false;
  dialog.classList.add('comparing');
  setView('both');
  pair.querySelector('.source-note').scrollTop=0;
  dialog.scrollTop=0;
  pair.querySelector('[data-mode="both"]').focus({preventScroll:true});
 }
 frameText.addEventListener('click',e=>{
  const open=e.target.closest('.show-pair'),mode=e.target.closest('[data-mode]');
  if(open)compare(open);
  else if(mode)setView(mode.dataset.mode);
 });

 function allowReading(){
  readFrame.disabled=video.readyState<2||video.seeking||!!video.error||!notice.hidden;
 }
 function hidePassage(focus){
  if(comparing())endComparison(false);
  dialog.classList.remove('reading');
  frameText.hidden=true;
  readFrame.textContent='Read';
  readFrame.setAttribute('aria-expanded','false');
  if(focus)readFrame.focus({preventScroll:true});
 }
 function updateFrame(){
  if(frameText.hidden)return;
  const pos=Math.min(stop,Math.max(start,video.currentTime));
  frameText.querySelector('.timecode span').textContent='0:'+pos.toFixed(1).padStart(4,'0');
  frameText.querySelector('.trace').style.setProperty('--at',(pos-start)/8*100+'%');
 }
 readFrame.addEventListener('click',()=>{
  if(comparing()){endComparison(true);return}
  if(!frameText.hidden){hidePassage(true);return}
  video.pause();
  readFrame.textContent='Back';
  readFrame.setAttribute('aria-expanded','true');
  dialog.classList.add('reading');
  frameText.hidden=false;
  frameText.querySelector('.passage-copy').scrollTop=0;
  updateFrame();
  dialog.scrollTop=0;
  frameText.querySelector('.passage-copy').focus({preventScroll:true});
 });
 dialog.addEventListener('cancel',e=>{
  if(frameText.hidden)return;
  e.preventDefault();
  if(comparing()){endComparison(true);return}
  hidePassage(true);
 });
 for(const event of ['loadeddata','canplay','seeked','playing'])video.addEventListener(event,allowReading);
 video.addEventListener('timeupdate',updateFrame);

 function unavailable(){
  hidePassage(false);readFrame.disabled=true;
  const item=all[start/8];
  recovery.fail({file:video.dataset.film,slug:item.id,name:item.dataset.title,at:start,end:stop});
 }
 function reflect(){
  const elapsed=finished||video.ended?8:Math.max(0,Math.min(video.currentTime-start,8));
  slider.value=elapsed;
  clock.textContent='0:0'+Math.floor(elapsed)+' / 0:08';
  slider.setAttribute('aria-valuetext',elapsed.toFixed(1)+' of 8 seconds');
  pause.textContent=finished||video.ended?'Replay':video.paused?'Play':'Pause';
  mute.textContent=video.muted?'Unmute':'Mute';
 }
 function toggle(){
  if(!video.paused){video.pause();return}
  if(finished||video.ended)reset();
  play();
 }
 pause.onclick=toggle;
 video.onclick=()=>{if(!dialog.classList.contains('reading'))toggle()};
 slider.oninput=()=>{
  finished=+slider.value===8;
  if(finished)video.pause();
  video.currentTime=Math.min(stop-1/24,start+Number(slider.value));
  reflect();
 };
 mute.onclick=()=>{video.muted=!video.muted;reflect()};
 for(const type of ['play','pause','ended','timeupdate','seeked','volumechange'])video.addEventListener(type,reflect);
 function limit(){
  if(!dialog.open||video.paused||finished)return;
  if(video.currentTime>=stop-.004){
   finished=true;video.pause();
   video.currentTime=stop-1/24;reflect();
  }
 }
 function tick(serial){
  if(!dialog.open||serial!==token||video.paused)return;
  limit();
  if(!video.paused)requestAnimationFrame(()=>tick(serial));
 }
 video.addEventListener('timeupdate',limit);
 video.addEventListener('play',()=>{
   if(finished||video.currentTime>=stop||video.currentTime<start)reset();
   tick(token);
 });
 video.addEventListener('seeking',()=>{
  if(!dialog.open)return;
  if(video.currentTime<start-.01||video.currentTime>stop+.01)reset();
  else if(video.currentTime<stop-.05)finished=false;
 });
 video.addEventListener('error',()=>{if(dialog.open)unavailable()});
 video.addEventListener('loadedmetadata',reset);
 all.forEach(item=>{
  const link=item.querySelector('.clip');
  link.addEventListener('click',e=>{
   if(e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
   e.preventDefault();token++;recovery.clear();finished=false;
   start=Number(link.dataset.at);stop=start+8;
   hidePassage(false);
   frameText.replaceChildren(document.getElementById('passage-'+item.id).content.cloneNode(true));
   readFrame.disabled=true;
   document.querySelector('#clip-name').textContent=item.dataset.title;
   // Choose framing on opening. Rotation must not restart an eight-second shot.
   const tall=matchMedia('(orientation: portrait)').matches;
   const film=tall?'cinema/first-light-portrait.mp4':'cinema/first-light.mp4';
   dialog.classList.toggle('portrait',tall);
   document.querySelector('#direct').href=film+'#t='+start+','+stop;
   const dest=document.querySelector('#destination'),route=item.querySelector('.explore');
   dest.href=route.href;dest.textContent=route.textContent;
   // A touch in WebKit may leave the document body focused before showModal.
   link.focus({preventScroll:true});
   dialog.showModal();close.focus();reflect();
   if(video.dataset.film!==film||video.error){
     video.dataset.film=film;
     video.src=film+'#t='+start;
   }
   else reset();
   allowReading();play();
  });
 });
 document.querySelector('#replay').onclick=()=>{reset();play()};
 close.onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{if(!dialog.open){token++;video.pause();hidePassage(false)}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
 window.addEventListener('pagehide',()=>video.pause());

 function connectRecovery(dialog,media,panel,control,restore){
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
   info.textContent=name+' · '+(file.includes('portrait')?'Portrait':'Widescreen')+(loading?' · Loading…':'');
  }
  function clear(){
   requested=null;loading=false;
   panel.hidden=true;dialog.classList.remove('interrupted');
  }
  function fail(snapshot){
   if(!dialog.open)return;
   const first=!requested;
   requested=requested||snapshot;
   loading=false;
   media.pause();
   dialog.classList.add('interrupted');panel.hidden=false;describe();
   if(first)retry.focus({preventScroll:true});
  }
  function reload(switchFrame){
   if(!requested)return;
   if(switchFrame)requested.file=requested.file.includes('portrait')?'cinema/first-light.mp4':'cinema/first-light-portrait.mp4';
   (switchFrame?other:retry).focus({preventScroll:true});
   loading=true;describe();
   media.pause();media.preload='auto';
   media.dataset.film=requested.file;
   media.src=requested.file+'#t='+requested.at;
  }
  media.addEventListener('loadeddata',()=>{
   if(!loading||!requested||!dialog.open||media.error)return;
   const saved=requested,focus=panel.contains(document.activeElement);
   clear();restore(saved);
   if(focus)control.focus({preventScroll:true});
  });
  retry.onclick=()=>reload(false);
  other.onclick=()=>reload(true);
  dialog.addEventListener('close',()=>{if(!dialog.open)clear()});
  return {fail,clear,choose(snapshot){if(requested){Object.assign(requested,snapshot);describe()}}};
 }
})();
