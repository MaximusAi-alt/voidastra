'use strict';
(() => {
 const q=s=>document.querySelector(s);
 // Distinguish the two stills from a timed film visit. The native
 // inspection fragments preserve this route through every zoom level.
  // Ringfall has a 15.75 s cut in each edition. A fragment can only carry
  // a position, an existing edition and the mute flag, never a destination.
  function movieCue(token){
    const match=typeof token==='string' && /^#rf=(\d{1,5})\.(finished|tight|uhd|mobile)\.([01])$/.exec(token);
    if(!match || Number(match[1])>=15750)return null;
    const ms=Number(match[1]), at=ms/1000;
    const stamp='0:'+String(Math.floor(at)).padStart(2,'0')+'.'+String(Math.floor(ms%1000/10)).padStart(2,'0');
    return {token,at,stamp,edition:match[2],muted:match[3]==='1'};
  }
 if(location.search==='?from=ringfall'){
   const link=q('header nav a[href="discover.html"]');
   link.id='scene-return';
   link.href='ringfall/index.html#rings';
   link.textContent='‹ Ringfall';
   link.setAttribute('aria-label','Return to Ringfall · Rings chapter at 12 seconds');
   const arriving=movieCue(location.hash);
   const cue=arriving||movieCue(history.state?.ringfallCue);
   if(cue){
     // Native inspection links create fresh history entries. Retain only
     // the cue on this visit, leaving the gap and source drawer untouched.
     function remember(){
       const visible=location.href.split('#')[0]+(movieCue(location.hash)?'':location.hash);
       history.replaceState({...history.state,ringfallCue:cue.token},'',visible);
     }
     remember();
     // A fragment change can be followed by Reload before hashchange fires.
     window.addEventListener('popstate',remember);
     window.addEventListener('hashchange',remember);
     link.href='ringfall/index.html'+cue.token;
     link.setAttribute('aria-label','Return to Ringfall paused at '+cue.at+' seconds');
     const time=document.createElement('time');
     time.dateTime='PT'+cue.at+'S';
     time.textContent=cue.stamp;
     link.append(time);
   }

 }
 // The reader accepts only three native inspector positions. The return
 // destination is always local, even on pasted or malformed deep links.
 const stills=location.search==='?from=dust';
 if(stills){
   const back=q('header nav a[href="discover.html"]');
   back.id='scene-return';
   back.textContent='‹ Ice to dust';
   back.setAttribute('aria-label','Return to From ice to dust');
 }
 const detailLinks=[...document.querySelectorAll('.trace a[data-ridge]')];
 const points=[...document.querySelectorAll('.inspection nav a')];
 function restore() {
   const selected=points.find(a=>a.hash===location.hash);
   if(stills)q('#scene-return').href='ringfall/dust.html'+(selected?.hash||'');
   for(const link of [...points,...detailLinks]){
     if(link.hash===selected?.hash) link.setAttribute('aria-current','location');
     else link.removeAttribute('aria-current');
   }
 }
 restore();
 window.addEventListener('hashchange',restore);
 // Chromium can focus the fragment before dispatching hashchange.
 // Update the return link as navigation is committed, including Back.
 window.addEventListener('popstate',restore);
 window.addEventListener('pageshow',restore);
 // The inspector can already be on the requested fragment when someone
 // scrolls down to choose a point. Focus it and bring the whole disc back.
 for(const link of detailLinks)link.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
   requestAnimationFrame(()=>{
     if(location.hash!==link.hash)return;
     restore();
     const target=points.find(a=>a.hash===link.hash);
     target?.focus({preventScroll:true});
     window.scrollTo(0,0);
   });
 });
 const home=q('.start');
 const reset=q('.return');
 function leave(){
   reset.click();
   requestAnimationFrame(()=>home.focus({preventScroll:true}));
 }
 q('.inspection').addEventListener('keydown',e=>{
   if (e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
   if(e.key==='Escape'){e.preventDefault();leave();return;}
   const i=points.indexOf(e.target);
   const j={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
   if(i<0||j===undefined)return;
   e.preventDefault();points[j].click();points[j].focus({preventScroll:true});
 });
 // Use native fragments for all camera states, even in an unzipped file.
 home.addEventListener('click',e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   requestAnimationFrame(()=>q('#gap').focus({preventScroll:true}));
 });
 reset.addEventListener('click',()=>requestAnimationFrame(()=>home.focus({preventScroll:true})));
 q('#more-mm').hash='band=Millimetre';
 const offline=q('#offline');
 document.addEventListener('click',e=>{
   const link=e.target.closest('a[href^="https://"]');
   if (!link||e.defaultPrevented||navigator.onLine!==false||!offline.showModal)return;
   e.preventDefault();
   const field=q('#address');field.value=link.href;
   offline.showModal();field.focus();field.select();
 });
})();
