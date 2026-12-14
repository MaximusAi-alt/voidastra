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
   if(save){
     try{history.replaceState(null,'',location.href.split('#')[0]+(active?'#arc-'+position:''))}catch{}
   }
 }
 function restore(){
   const m=/^#arc-(\d{1,3})$/.exec(location.hash);
   render(m&&+m[1]<=100?+m[1]:null,false);
 }
 function align(){
   // Keep the observation and controls together on shorter screens.
   const box=frame.getBoundingClientRect();
   if(box.top<0||box.bottom>innerHeight-142)frame.scrollIntoView({block:'start',behavior:'instant'});
 }
 function start(){
   if(plate.naturalWidth!==2017||plate.naturalHeight!==2009)return;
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
 if(plate.complete)start();else plate.addEventListener('load',start,{once:true});
})();
