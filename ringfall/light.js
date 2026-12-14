'use strict';
(()=>{
 const $=selector=>document.querySelector(selector);
 const film=$('video'), play=$('#play'), retry=$('#restart'), sound=$('#sound');
 const msg=$('#message'), cursor=$('#cursor'), notes=[...document.querySelectorAll('li[data-at]')];
 const from=new URLSearchParams(location.search).get('from');
 if(from==='sun'||from==='shadow'){
  $('#read').href='../read-film.html#'+from;
  $('#read').textContent=from==='sun'?'Read Sunlight ↗':'Read Shadow ↗';
 }
 const start=6, end=12;
 let point=start, pending=null, failed=false, done=false, tickId=0, generation=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function paint(t){
  point=Math.max(start,Math.min(end,t));
  cursor.hidden=false;
  cursor.style.setProperty('--position',((point-start)/(end-start)*100)+'%');
  const active=notes.filter(n=>point>=Number(n.dataset.at)-.001).pop();
  for(const item of notes){
   const current=item===active;
   item.classList.toggle('current',current);
   if(current)item.firstElementChild.setAttribute('aria-current','time');
   else item.firstElementChild.removeAttribute('aria-current');
  }
 }
 function sync(){
  play.textContent=failed?'Retry':done?'Play 6 seconds':!film.paused?'Pause':point>start?'Continue':'Play 6 seconds';
  retry.disabled=failed;
  sound.textContent=film.muted?'Unmute':'Mute';
 }
 function finish(){
  done=true;
  cancelAnimationFrame(tickId);
  film.pause();
  paint(end);
  sync();
 }
 function position(){
  if(pending!==null||failed||!film.readyState)return;
  if(film.currentTime>=end-.004){finish();return}
  if(!done)paint(film.currentTime);
 }
 function tick(){
  if(film.paused||failed||done)return;
  if(!reduced.matches||film.currentTime>=end-.004)position();
  if(!film.paused)tickId=requestAnimationFrame(tick);
 }
 function error(){
  generation++;
  failed=true;pending=null;
  film.pause();
  msg.textContent='HD film unavailable. Retry or read the three moments below.';
  sync();
 }
 function open(at,running){
  const token=++generation;
  msg.textContent='';
  done=false;
  if(!running)film.pause();
  if(!film.hasAttribute('src')||film.error||failed){
   failed=false;
   pending=at;
   // Only a viewer action loads the existing HD film. The fragment also
   // bounds the clip in engines that support temporal media fragments.
   film.preload='auto';
   film.src='Ringfall-1080p.mp4?v=sunward1#t='+at+','+end;
  }else if(!film.readyState)pending=at;
  else if(Math.abs(film.currentTime-at)>.001)film.currentTime=at;
  paint(at);
  if(running){
   film.play().catch(e=>{
    if(token!==generation||e.name==='AbortError')return;
    if(film.error)error();
    else{msg.textContent='Press Play to start the excerpt.';sync()}
   });
  }
  sync();
 }
 film.addEventListener('loadedmetadata',()=>{
  if(pending===null||failed)return;
  const at=pending;pending=null;
  if(Math.abs(film.currentTime-at)>.001)film.currentTime=at;
 });
 film.addEventListener('error',error);
 film.addEventListener('timeupdate',position);
 film.addEventListener('seeked',position);
 film.addEventListener('playing',()=>{cancelAnimationFrame(tickId);tick();sync()});
 film.addEventListener('pause',()=>{cancelAnimationFrame(tickId);position();sync()});
 film.addEventListener('ended',finish);
 play.onclick=()=>{
  if(!film.paused){film.pause();return}
  open(done?start:point,true);
 };
 retry.onclick=()=>open(start,true);
 sound.onclick=()=>{film.muted=!film.muted;sync()};
 for(const item of notes){
  const stamp=item.firstElementChild,button=document.createElement('button');
  button.className='stamp';button.type='button';button.textContent=stamp.textContent;
  const name=item.querySelector('h3').textContent;
  button.setAttribute('aria-label',stamp.textContent+' · Pause at '+name);
  stamp.replaceWith(button);
  button.onclick=event=>{
   open(Number(item.dataset.at),false);
   msg.textContent=name+' · '+button.textContent+'. Press Continue to listen from here.';
   const rect=film.getBoundingClientRect();
   if(rect.top<0||rect.bottom>innerHeight){
    film.scrollIntoView({block:'start',behavior:'instant'});
    if(event.detail===0)play.focus({preventScroll:true});
   }
  };
 }
 function pause(){generation++;film.pause()}
 addEventListener('pagehide',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 $('.actions').hidden=false;$('#tip').hidden=false;
})();
