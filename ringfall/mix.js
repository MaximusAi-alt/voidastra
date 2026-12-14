'use strict';
(()=>{
 const q=s=>document.querySelector(s);
  // Ringfall has a 15.75 s cut in each edition. A fragment can only carry
  // a position, an existing edition and the mute flag, never a destination.
  function movieCue(token){
    const match=typeof token==='string' && /^#rf=(\d{1,5})\.(finished|tight|uhd)\.([01])$/.exec(token);
    if(!match || Number(match[1])>=15750)return null;
    const ms=Number(match[1]), at=ms/1000;
    const stamp='0:'+String(Math.floor(at)).padStart(2,'0')+'.'+String(Math.floor(ms%1000/10)).padStart(2,'0');
    return {token,at,stamp,edition:match[2],muted:match[3]==='1'};
  }
 // Keep the screening-room cue independent of the reader and A/B transport.
 // Only this history entry carries it. Copied #levels links stay clean.
 const returnLink=q('header a[href="index.html"]');
 let origin=movieCue(history.state?.filmOrigin);
 function rememberFilm(){
  const direct=movieCue(location.hash);
  if(direct)origin=direct;
  if(!origin)return;
  const url=direct?location.href.split('#')[0]:location.href;
  if(direct||history.state?.filmOrigin!==origin.token)
   history.replaceState({...history.state,filmOrigin:origin.token},'',url);
  const name={finished:'1080p',tight:'480p',uhd:'4K'}[origin.edition];
  const time=document.createElement('time');
  time.dateTime='PT'+origin.at+'S';
  time.textContent=origin.stamp;
  const detail=document.createElement('span');
  detail.textContent=name+(origin.muted?' · Muted':'');
  returnLink.replaceChildren('← Ringfall ',time,detail);
  returnLink.setAttribute('href','index.html'+origin.token);
  returnLink.classList.add('film-cue');
  returnLink.setAttribute('aria-label','Return to Ringfall at '+origin.at+' seconds, '+name+', paused'+(origin.muted?', muted':''));
 }
 rememberFilm();
 addEventListener('hashchange',rememberFilm);

 const film=q('video'),toggle=q('#toggle'),sound=q('#sound'),clock=q('#clock'),state=q('#state');
 const start=6,end=12,reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let inspecting=false, savedTime=6, take,attempt=0,frame,phase='idle';
 function show(next){
  if(!take)return;
  phase=next;
  const name=take.dataset.take+' · '+take.querySelector('strong').textContent;
  const texts={playing:'Playing',paused:'Paused',ended:'Finished',failed:'File unavailable',loading:'Loading'};
  state.textContent=name+' · '+texts[phase];
  toggle.disabled=false;
  toggle.textContent={playing:'Pause',paused:'Resume',ended:'Replay',failed:'Retry',loading:'Pause'}[phase];
  for(const button of buttons){
   button.setAttribute('aria-pressed',String(button===take));
   const verb=button!==take?'Play':phase==='failed'?'Retry':'Replay';
   button.querySelector('.verb').textContent=verb;
   button.setAttribute('aria-label',verb+' '+button.dataset.take+', '+button.querySelector('strong').textContent+', '+button.querySelector('.quality').textContent+', from 6 to 12 seconds');
  }
 }
 function draw(t){
  const at=Math.max(start,Math.min(end,t));
  const next='0:'+String(Math.floor(at)).padStart(2,'0')+' / 0:12';
  if(clock.textContent!==next)clock.textContent=next;
  if(!reduced.matches)take.style.setProperty('--progress',((at-start)/(end-start)*100)+'%');
 }
 function finish(){
  cancelAnimationFrame(frame);
  film.pause();draw(end);show('ended');
 }
 function update(){
  if(inspecting||!take||phase==='failed'||phase==='ended'||film.seeking||!film.readyState)return;
  if(film.currentTime>=end-.005)finish();
  else draw(film.currentTime);
 }
 function follow(){
  if(film.paused)return;
  if(!reduced.matches||film.currentTime>=end-.005)update();
  if(!film.paused)frame=requestAnimationFrame(follow);
 }
 function pause(){
  ++attempt;
  cancelAnimationFrame(frame);
  film.pause();
  if(phase==='playing'||phase==='loading')show('paused');
 }
 function play(button,restart=true){
  const id=++attempt;
  cancelAnimationFrame(frame);
  const load=button!==take||film.error||phase==='failed';
  take=button;
  if(restart){
   film.pause();draw(start);
   if(load){
    film.src=button.dataset.clip;
    film.setAttribute('aria-label','Ringfall, '+button.querySelector('strong').textContent+', ice and sunlight');
   }else if(film.readyState)film.currentTime=start;
  }
  show('loading');
  film.play().then(()=>{if(id===attempt)started()}).catch(e=>{
   if(id!==attempt||e.name==='AbortError')return;
   if(film.error)fail();else {film.pause();show('paused')}
  });
 }
 // Native time fragments remain the fallback when scripts are unavailable.
 const buttons=[...document.querySelectorAll('.take')].map(link=>{
  const button=document.createElement('button');
  button.type='button';button.className='take';
  button.dataset.clip=link.getAttribute('href');
  button.dataset.take=link.dataset.take;
  button.setAttribute('aria-label',link.getAttribute('aria-label'));
  button.setAttribute('aria-pressed','false');
  button.append(...link.childNodes);
  button.onclick=()=>play(button);
  link.replaceWith(button);
  return button;
 });
 film.addEventListener('loadedmetadata',()=>{if(!inspecting&&film.currentTime<start-.005)film.currentTime=start});
 // WebKit can omit 'playing' on a quick source change. Reconcile with
 // the play promise and advancing media time, once per active request.
 function started(){
  if(film.paused||film.seeking||phase!=='loading'||film.readyState<2)return;
  cancelAnimationFrame(frame);show('playing');follow();
 }
 film.addEventListener('playing',started);
 film.addEventListener('timeupdate',()=>{started();update()});
 film.addEventListener('pause',()=>{
  if(!film.paused||phase==='failed'||phase==='ended')return;
  update();if(phase==='playing')show('paused');
 });
 function fail(){
  ++attempt;
  cancelAnimationFrame(frame);
  film.pause();
  if(inspecting)q('#unavailable').hidden=false;
  else show('failed');
 }
 film.addEventListener('error',()=>{if(film.error)fail()});
 film.addEventListener('ended',()=>{if(!inspecting&&film.ended)finish()});
 toggle.onclick=()=>{
  if(phase==='playing'||phase==='loading')pause();
  else play(take,phase!=='paused');
 };
 sound.onclick=()=>{film.muted=!film.muted;sound.textContent=film.muted?'Unmute':'Mute'};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 addEventListener('pagehide',pause);
 q('.transport').hidden=false;
 const levels=[[-17.8,-17.2,-17.3,-17.1,-17.5,-17.2,-16.8,-16.8,-16.9,-17.0,-17.1,-17.1,-16.7,-17.2,-16.9,-17.1,-17.8,-17.6,-18.1,-18.3,-18.9,-19.9,-21.2,-21.3,-22.3,-23.7,-25.2,-27.0,-29.2,-32.5,-38.1,-44.2,-54.0,-66.8,-86.2,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,-112.9,-70.2,-57.6,-49.9,-44.7,-40.8,-37.9,-35.9,-34.2,-32.8,-32.2,-32.2,-32.1,-31.9,-15.5,-14.5,-14.4,-13.5,-13.2,-12.4,-12.2,-12.8,-12.8,-12.9,-12.4,-12.9,-13.3,-12.6,-11.9,-12.4,-13.1,-12.2,-11.9,-11.4,-12.5,-12.7,-11.5,-11.6,-11.8,-12.0,-12.4,-11.7,-12.0,-12.2,-11.9,-12.3,-12.4,-12.3,-12.4,-12.0,-12.8,-12.6,-12.9,-12.7,-13.2,-12.9,-13.1,-12.9,-12.3,-13.4,-13.1,-12.4,-12.2,-12.8,-13.9,-13.4,-12.3,-13.5,-13.8,-13.3],[-22.6,-23.6,-25.5,-26.8,-27.9,-28.8,-31.4,-34.2,-35.7,-37.7,-38.7,-40.4,-42.0,-43.3,-44.2,-45.4,-46.7,-48.7,-51.4,-53.3,-54.5,-56.9,-57.6,-59.0,-60.6,-55.2,-48.5,-44.1,-40.7,-39.5,-39.1,-39.5,-41.3,-44.4,-51.3,-62.7,-66.5,-67.6,-71.5,-78.4,-80.7,-81.5,-82.5,-77.1,-63.1,-54.8,-49.3,-45.3,-42.0,-39.6,-37.5,-35.8,-34.4,-32.9,-32.0,-31.2,-30.4,-30.1,-29.6,-29.1,-28.6,-28.7,-31.1,-37.9,-18.2,-15.9,-15.2,-14.5,-14.6,-13.1,-12.7,-12.7,-12.9,-13.2,-13.1,-13.3,-13.0,-13.5,-13.2,-13.4,-13.2,-13.1,-13.8,-13.3,-13.4,-14.0,-13.4,-13.3,-14.0,-13.6,-13.8,-14.0,-13.8,-14.3,-14.1,-13.9,-14.2,-14.5,-14.2,-14.0,-14.0,-14.4,-14.4,-13.9,-14.6,-15.0,-14.9,-15.2,-16.5,-17.0,-17.7,-18.4,-19.5,-20.8,-22.0,-22.9,-24.4,-26.6,-28.4,-30.2]], reader=q('#reader'), slider=q('#when'), keys=[...reader.querySelectorAll('button')];
 const caption=film.getAttribute('aria-label'), poster=film.getAttribute('poster');
 const notes={
  35:'The shot changes. The finished mix cuts to silence.',
  42:'Both bars vanish. Only A is silent. B falls below the chart’s scale.',
  51:'The bowed note returns in A. The first mix has already risen.',
  64:'Sunlight breaks through. A drum and glass strike together in the finished mix.'
 };
 const reading=db=>db===null?'Digital silence':db.toFixed(1).replace('-','−')+' dBFS';
 const seconds=i=>(start+i/20).toFixed(2);
 function seek(){
  if(inspecting&&film.readyState&&!film.error)film.currentTime=start+slider.valueAsNumber/20;
 }
 function render(){
  const i=slider.valueAsNumber, ab=levels.map(track=>reading(track[i]));
  reader.style.setProperty('--progress',(i+.5)/120*100+'%');
  q('#db0').textContent=ab[0];q('#db1').textContent=ab[1];
  q('#window').textContent=seconds(i)+'–'+seconds(i+1)+' s';
  slider.setAttribute('aria-valuetext',seconds(i)+' to '+seconds(i+1)+' seconds. Finished mix, '+ab[0]+'. First mix, '+ab[1]+'.');
  for(const key of keys)key.setAttribute('aria-pressed',String(+key.dataset.bin===i));
  const next=notes[i]||(levels[0][i]===null?'The finished mix is silent. A signal remains in B.':
    i===50?'The first trace of sound in A falls below the chart’s scale.':'Each bar measures 0.05 seconds. Taller bars mean a stronger signal.');
  if(q('#note').textContent!==next)q('#note').textContent=next;
  seek();
 }
 slider.oninput=render;
 for(const key of keys)key.onclick=()=>{slider.value=key.dataset.bin;render()};
 film.addEventListener('loadedmetadata',seek);
 function route(event){
  const entering=location.hash==='#levels';
  if(entering===inspecting)return;
  // A fast keyboard user can reach a landmark before hashchange fires.
  const alreadyInside=entering&&reader.contains(document.activeElement);
  inspecting=entering;
  if(entering){
   pause();
   savedTime=take&&film.readyState?Math.max(start,Math.min(end,film.currentTime)):start;
   if(!alreadyInside&&take&&phase==='paused')slider.value=Math.min(119,Math.floor((savedTime-start)*20));
   q('#unavailable').hidden=!(take&&film.error);
   film.setAttribute('aria-label','Ringfall, paused for silent score comparison');
   film.removeAttribute('poster');
   // WebKit reapplies a media fragment after loadedmetadata, overriding a silent seek.
   if(!take){film.preload='auto';film.src=buttons[0].dataset.clip.split('#')[0]}
   render();
  }else{
   q('#unavailable').hidden=true;
   if(!take){
    film.setAttribute('poster',poster);film.removeAttribute('src');film.preload='none';film.load();
    film.setAttribute('aria-label',caption);
   }else if(film.error)show('failed');
   else{
    film.setAttribute('aria-label','Ringfall, '+take.querySelector('strong').textContent+', ice and sunlight');
    if(film.readyState)film.currentTime=savedTime;
    draw(phase==='ended'?end:savedTime);
   }
  }
  if(event&&!alreadyInside){
   const target=entering?slider:q('.inspect');
   window.scrollTo(0,0);
   target.focus({preventScroll:true});
   if(target.getBoundingClientRect().bottom>innerHeight)target.scrollIntoView({block:'center'});
  }
 }
 reader.hidden=false;
 addEventListener('hashchange',route);
 route();

})();
