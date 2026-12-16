'use strict';
(()=>{
 const q=s=>document.querySelector(s),top=q('#top'),modal=q('#ev-screen');
 const bookmark=q('.bookmark'),original=bookmark.parentNode;
 function cover(){
  const first=location.hash==='#first-light';
  (first?original:q('#ev-resume')).append(bookmark);
  top.setAttribute('aria-labelledby',first?'film-title':location.hash==='#dark-star'?'ds-title':'ev-title');
 }
 cover();addEventListener('hashchange',cover);
 if(typeof modal.showModal!=='function')return;
 const v=modal.querySelector('video'),status=q('#ev-state'),quality=Array.from(modal.querySelectorAll('[data-quality]'));
 const nav=q('.ev-cues');
 const scenes={
  Eventide:[[0,'Earth'],[4.3,'Saturn'],[8,'Milky Way'],[13.85,'Shadow']],
  'Dark-Star':[[0,'In shadow'],[3.2,'First arc'],[6,'The ring']]
 };
 function update(){
  const t=v.currentTime;
  [...nav.children].forEach((el,i)=>{
   const marks=scenes[name];
   if(t>=marks[i][0]&&t<(marks[i+1]?.[0]??Infinity))el.setAttribute('aria-current','step');
   else el.removeAttribute('aria-current');
  });
 }
 function chapters(){
  nav.replaceChildren(...scenes[name].map(([at,text])=>{
   const button=document.createElement('button');
   button.type='button';
   const stamp=document.createElement('time');
   stamp.textContent='00:'+String(Math.round(at)).padStart(2,'0');
   stamp.dateTime='PT'+at+'S';
   button.append(stamp,text);
   button.onclick=()=>{
    if(last){last.at=at;return}
    if(v.readyState)v.currentTime=at;
   };
   return button;
  }));
 }
 for(const evt of ['loadeddata','timeupdate','seeked','seeking'])v.addEventListener(evt,update);
 let trigger,name,format,last,request=0;
 function openFile(next,at,run,reason=''){
  const seq=++request;
  format=next;
  quality.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.quality===next)));
  status.textContent=reason;
  last={at,run};
  v.onerror=()=>{
   if(seq!==request||!modal.open)return;
   if(next==='4K')openFile('1080p',at,run,'4K unavailable. Returning to HD.');
   else status.textContent='Playback unavailable. Open the film file from Films & 4K.';
  };
  v.onloadedmetadata=()=>{
   if(seq!==request)return;
   if(last?.at>0)v.currentTime=Math.min(last.at,v.duration);
   last=null;
  };
  v.src='cinema/'+name+'-'+next+'.mp4';
  if(run)v.play().catch(e=>{
   if(seq===request&&!v.error&&e.name!=='AbortError')status.textContent='Use the video controls to continue.';
  });
  else {v.preload='auto';v.load()}
 }
 document.querySelectorAll('[data-film]').forEach(link=>link.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();trigger=link;name=link.dataset.film;
  quality[1].textContent=name==='Eventide'?'4K · 89 MB':'4K · 37 MB';
  const title=name.replace('-',' ');
  q('#ev-now').textContent=title;
  v.setAttribute('aria-label',title+' · illustrated flight');
  q('#ev-read').href=name==='Eventide'?'#ev-text':'#ds-text';
  modal.classList.remove('done');
  chapters();modal.showModal();openFile(name==='Eventide'?'4K':'1080p',0,true);
 }));
 quality.forEach(b=>b.onclick=()=>{
  if(b.dataset.quality===format&&!v.error)return;
  const {at,run}=last||{at:v.currentTime,run:!v.paused&&!v.ended};
  v.pause();openFile(b.dataset.quality,at,run);
 });
 v.onended=()=>modal.classList.add('done');
 v.onplaying=()=>modal.classList.remove('done');
 modal.addEventListener('cancel',()=>v.pause());
 q('#ev-exit').onclick=()=>{v.pause();modal.close()};
 q('#ev-read').onclick=()=>{v.pause();modal.close()};
 modal.addEventListener('close',()=>{
  if(modal.open)return;
  request++;v.onerror=v.onloadedmetadata=null;v.pause();v.removeAttribute('src');v.preload='none';v.load();
  if(!location.hash.endsWith('-text'))trigger?.focus({preventScroll:true});
 });
 addEventListener('pagehide',()=>{if(modal.open)v.pause()});
})();
