'use strict';
(() => {
 const id=k=>document.getElementById(k),plate=id('plate'),frame=id('window'),follow=id('follow'),trace=id('trace'),range=id('along');
 const text=id('reading').querySelector('p'),intro=text.textContent,originalAlt=plate.alt;
 const dialog=document.querySelector('dialog'),url=dialog.querySelector('textarea');
 document.addEventListener('click',e=>{
   const a=e.target.closest('a[href^="https://"]');
   if(!a||navigator.onLine!==false||!dialog.showModal)return;
   e.preventDefault();url.value=a.href;dialog.showModal();url.focus();url.select();
 });
 const values=id('values'),samples=[...values.querySelectorAll('button')];
 const legend={30:804,150:453,1200:0};
 for(const b of samples)b.onclick=()=>{
   const value=Number(b.dataset.bright);
   id('sample').style.setProperty('--offset',legend[value]);
   samples.forEach(other=>other.setAttribute('aria-pressed',String(other===b)));
   document.querySelector('.metric b').textContent=(value/10)+'×';
   document.querySelector('.metric span').textContent=b.textContent+' mJy/beam is '+(value/10)+' times as bright as 10 mJy/beam.';
 };
 const stops=[...document.querySelectorAll('[data-pos]')];
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 // These positions frame the bundle in the original JPEG. They are not sky measurements.
 const centres=[[552,1000],[698,854],[852,723],[1038,611],[1278,512]];
 const details=[
  'Start at the lower left. Several bright lines run together, with darker gaps between them.',
  'Near the middle, a short, bright ridge crosses the strands in our view. An apparent crossing does not establish physical contact.',
  'At the upper right the strands spread out. Look for the thinner line running below the broad band.'
 ];
 let active=false,position=0,animation;
 function square(n){
   if(n===null)return [263,136,1488];
   const i=Math.min(3,Math.floor(n/25)),f=n/25-i;
   return [...centres[i].map((a,k)=>a+(centres[i+1][k]-a)*f-288),576];
 }
 function render(value,save=true,move=false){
   active=value!==null;
   if(active)position=value;
   const [x,y,w]=square(value),zone=position<34?0:position<67?1:2;
   const start=move?getComputedStyle(plate).transform:null;
   if(animation){animation.cancel();animation=null}
   // Translate in fractions of the image box. Preserve the original pixel aspect and axis direction.
   const end='translate('+(-100*x/w)+'%,'+(-100*y*2017/(2009*w))+'%) scale('+(2017/w)+')';
   plate.style.transform=end;
   if(move&&!motion.matches&&plate.animate)animation=plate.animate([{transform:start},{transform:getComputedStyle(plate).transform}],{duration:480,easing:'cubic-bezier(.2,.62,.3,1)'});
   id('observation').classList.toggle('tracing',active);
   id('progress').textContent=position+'%';
   frame.dataset.view=active?'arc':'field';
   plate.alt=active?'Closer view of the parallel radio filaments, '+['lower left','near the crossing','upper right'][zone]+'.':originalAlt;
   trace.hidden=!active;
   follow.setAttribute('aria-expanded',String(active));
   follow.hidden=active;
   range.value=position;
   range.style.setProperty('--progress',position+'%');
   range.setAttribute('aria-valuetext',position+'% of the viewing path, '+['lower left','near the crossing','upper right'][zone]);
   stops.forEach((b,i)=>b.setAttribute('aria-current',String(i===zone)));
   const copy=active?details[zone]:intro;
   if(text.textContent!==copy)text.textContent=copy;
   if(save)savePosition();
 }
 function restore(){
   const m=/^#arc-(\d{1,3})$/.exec(location.hash);
   render(m&&+m[1]<=100?+m[1]:null,false);
 }
 // Touch can move along the same viewing path as the slider. Vertical gestures
 // and pinch zoom stay with the browser. The path is a display choice.
 let drag=null;
 const pointers=new Set();
 frame.addEventListener('pointerdown',e=>{
   if(!active||e.button!==0)return;
   pointers.add(e.pointerId);
   if(pointers.size>1||!e.isPrimary){drag=null;return}
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,width:frame.clientWidth,at:position,held:false};
 });
 frame.addEventListener('pointermove',e=>{
   if(!active||!drag||drag.id!==e.pointerId)return;
   const dx=drag.x-e.clientX,dy=e.clientY-drag.y;
   if(!drag.held){
     if(Math.max(Math.abs(dx),Math.abs(dy))<6)return;
     if(Math.abs(dx)<Math.abs(dy)){drag=null;return}
     frame.setPointerCapture(e.pointerId);
     drag.held=true;
     frame.classList.add('panning');
   }
   const to=Math.max(0,Math.min(100,Math.round(drag.at+dx*100/drag.width)));
   if(to!==position)render(to,false);
 });
 function endPan(e){
   pointers.delete(e.pointerId);
   if(!drag||drag.id!==e.pointerId)return;
   const moved=drag.held;
   drag=null;
   frame.classList.remove('panning');
   if(active&&moved)savePosition();
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])frame.addEventListener(event,endPan);
 frame.addEventListener('pointerleave',e=>{if(!frame.hasPointerCapture(e.pointerId))endPan(e)});
 function savePosition(){
   try{history.replaceState(history.state,'',location.href.split('#')[0]+(active?'#arc-'+position:''))}catch{}
 }
 function addStops(){
   for(const b of stops){
     const [x,y,w]=square(Number(b.dataset.pos));
     const cut=document.createElement('span');
     cut.setAttribute('aria-hidden','true');
     const preview=plate.cloneNode(false);
     preview.removeAttribute('id');preview.removeAttribute('fetchpriority');preview.alt='';
     // Each strip centres on the corresponding point of the full-size view.
     preview.style.cssText='width:'+(100*2017/w)+'%;height:auto;left:'+(-100*x/w)+'%;top:50%;transform:translateY('+(-100*(y+w/2)/2009)+'%)';
     cut.append(preview);b.prepend(cut);
   }
 }
 function align(){
   // Keep the image, the visible range and the three landmarks together.
   const photo=frame.getBoundingClientRect(),control=(active?stops[2]:follow).getBoundingClientRect();
   const start=active?trace.getBoundingClientRect().top:control.top;
   if(photo.top<0||start<0||control.bottom>innerHeight-6){
     const top=control.bottom-photo.top<=innerHeight-10?photo.top-4:control.bottom-innerHeight+8;
     if(photo.left<control.left&&photo.right<=control.left){
       if(start<4||control.bottom>innerHeight-6)window.scrollBy({top:start-8,behavior:'instant'});
     }else{
       // With enlarged type prioritise the photograph and the live slider.
       const bottom=active?range.getBoundingClientRect().bottom:control.bottom;
       const offset=bottom-photo.top<=innerHeight-12&&control.bottom-photo.top>innerHeight-10?photo.top-4:top;
       window.scrollBy({top:offset,behavior:'instant'});
     }
   }
 }
 function start(){
   if(plate.naturalWidth!==2017||plate.naturalHeight!==2009){unavailable();return}
   loading.hidden=true;
   addStops();
   values.hidden=false;restore();
   id('wide').onclick=follow.onclick=()=>{
     render(active?null:0,true,true);
     if(active)range.focus({preventScroll:true});else follow.focus({preventScroll:true});
     align();
   };
   for(const b of stops)b.onclick=()=>render(Number(b.dataset.pos),true,true);
   range.oninput=()=>render(+range.value);
   id('observation').addEventListener('keydown',e=>{
     if(e.key==='Escape'&&active){
       e.preventDefault();render(null,true,true);follow.focus({preventScroll:true});align();
     }
   });
   window.addEventListener('hashchange',()=>{if(!location.hash||location.hash.startsWith('#arc-'))restore()});
   motion.addEventListener?.('change',()=>{if(motion.matches)animation?.cancel()});
 }
 const loading=id('plate-state');
 function unavailable(){
   id('observation').classList.add('failed');
   loading.textContent='The image could not load. You can still read the science and check the original figure below.';
   loading.hidden=false;
   values.hidden=trace.hidden=follow.hidden=true;
 }
 if(plate.complete)start();
 else{
   loading.hidden=false;
   plate.addEventListener('load',start,{once:true});
   plate.addEventListener('error',unavailable,{once:true});
 }
})();
