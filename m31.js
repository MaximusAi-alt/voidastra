'use strict';
(() => {
 const id=key=>document.getElementById(key),frame=id('frame'),range=id('split'),button=id('zoom');
 const note=document.querySelector('dialog'),address=note.querySelector('textarea');
 document.addEventListener('click',ev=>{
   const a=ev.target.closest('a[href^="https://"]');
   if(!a||navigator.onLine!==false||!note.showModal)return;
   ev.preventDefault();address.value=a.href;note.showModal();address.focus();address.select();
 });
 if(!CSS.supports('clip-path','inset(0 50% 0 0)'))return;
 let position=54,zoom=2,previous=54,marked=false,target='';
 const pins=id('companions'),mark=id('mark');
 const labels=['wise','ps1'].map(k=>id(k).querySelector('span'));
 // Only pass known destinations. Never copy a reader's search or the page URL.
 function origin(){
   const link=id('scene-return');
   if(!link)return 'sky';
   const href=link.getAttribute('href');
   if(href.endsWith('scenes.html#andromeda'))return 'scene';
   if(href==='read-film.html#andromeda')return 'read';
   if(href==='./#next-andromeda')return 'cinema';
   if(/^read-andromeda\.html(?:\?|$)/.test(href)){
     return new URL(link.href).searchParams.get('trail')==='stars'?'stars':'article';
   }
   const movie=/^\.\/#film=(2[4-9]\d|3[01]\d)&mute=([01])$/.exec(href);
   return movie?'film'+movie[1]+movie[2]:'sky';
 }
 // Follow the marker on the shared 1200 × 1100 grid, not the dominant
 // colour of the whole frame. A drawer selection can override the lens.
 const companion=id('pin-m110'),inspect=id('inspect-m110');
 const more=document.querySelector('#explain a[href^="telescope"]');
 more.textContent='Find M110 through the telescope ↗';
 function sample({badge,instrument}){
   const img=id(instrument).querySelector('img');
   const ctx=badge.getContext('2d');
   badge.hidden=!(ctx&&img.complete&&img.naturalWidth===1200&&img.naturalHeight===1100);
   if(badge.hidden||badge.dataset.plate===instrument)return;
   const side=1200*.19;
   ctx.drawImage(img,companion.dataset.x-side/2,companion.dataset.y-side/2,side,side,0,0,badge.width,badge.height);
   badge.dataset.plate=instrument;
 }
 frame.addEventListener('m31-sample',e=>sample(e.detail));
 function connectLens(route){
   const instrument=position>=parseFloat(companion.style.left)?'wise':'ps1';
   const changed=frame.dataset.m110Lens!==instrument;
   frame.dataset.m110Lens=instrument;
   frame.dataset.survey=route;
   inspect.href=more.href='telescope.html?field=m31&focus=m110&lens='+instrument+'&story=m31.'+route;
   inspect.hidden=target!=='m110';
   if(changed){
     inspect.dataset.m110=instrument;
     inspect.querySelector('strong').textContent=instrument==='wise'?'WISE · Infrared':'PS1 · Optical';
   }
   if(!inspect.hidden)sample({badge:inspect.querySelector('canvas'),instrument});
   if(document.querySelector('#obs-drawer[open]'))frame.dispatchEvent(new Event('m31-frame'));
 }
 function connectPanorama(){
   if(!frame.dataset.mode)return;
   const hubble=document.querySelector('.panorama-entry');
   if(!hubble)return;
   const island=target==='m32';
   const route=[position,zoom,target||'core',Number(marked),origin()].join('.');
   connectLens(route);
   hubble.href='panorama.html#'+(island?'island&':'')+'survey='+route;
   const title=hubble.querySelector('span'),text=island?'M32 in detail':'Into Andromeda';
   if(title.textContent!==text)title.textContent=text;
 }
 // Cinema may install its return link after the cached images are ready.
 document.addEventListener('DOMContentLoaded',connectPanorama,{once:true});
 function label(){
   const width=frame.clientWidth;
   labels.forEach((el,i)=>{
     const space=width*(i===0?position:100-position)/100;
     el.style.visibility=space>=el.offsetWidth+.04*width+4?'visible':'hidden';
   });
 }
 function apply(value,save=true){
   position=Math.min(100,Math.max(0,value));range.value=position;
   const dual=position!==0&&position!==100;
   if(dual)previous=position;
   frame.style.setProperty('--p',position+'%');
   frame.style.setProperty('--zoom',zoom);
   frame.dataset.zoom=zoom;
   id('seam').hidden=!dual;
   range.setAttribute('aria-valuetext',position+'% infrared, '+(100-position)+'% optical');
   for(const [key,active] of [['both',dual],['infrared',position===100],['optical',!position]])id(key).setAttribute('aria-pressed',String(active));
   id('wise').setAttribute('aria-hidden',String(!position));
   id('ps1').setAttribute('aria-hidden',String(position===100));
   const focus=target?id('pin-'+target):null;
   const centreX=focus?Number(focus.dataset.x)/12:50;
   const centreY=focus?Number(focus.dataset.y)/11:50;
   frame.style.setProperty('--shift-x',(50-centreX)*zoom+'%');
   frame.style.setProperty('--shift-y',(50-centreY)*zoom+'%');
   for(const choice of id('tour').querySelectorAll('button')){
     choice.setAttribute('aria-pressed',String(choice.dataset.target===target));
   }
   const description=target==='m32'?'M32 · Centred on the companion below Andromeda’s nucleus. Switch surveys to compare its outline.':target==='m110'?'M110 · Follow the faint oval at the centre as you move the divider.':'';
   const tourNote=id('tour-note');
   tourNote.hidden=!description;
   if(tourNote.textContent!==description)tourNote.textContent=description;
   for(const pin of pins.children){
     pin.style.left=(50+zoom*(pin.dataset.x/12-centreX))+'%';
     pin.style.top=(50+zoom*(pin.dataset.y/11-centreY))+'%';
   }
   pins.hidden=!marked;
   mark.setAttribute('aria-expanded',String(marked));
   mark.querySelector('span').textContent=marked?'Hide markers':'Mark companions';
   const message=marked&&target?'Marker centred on '+target.toUpperCase()+'.':marked?'M32 lies below the core. M110 is above and to the right.':'';
   if(id('identified').textContent!==message)id('identified').textContent=message;
   id('plus').style.display=zoom===2?'none':'';
   button.title=zoom===2?'Show the full 3.6° field':'Magnify the centre two times';
   button.querySelector('span').textContent=zoom===2?'Full field':'2× centre';
   const mode=dual?'split':position?'wise':'ps1';
   if(mode!==frame.dataset.mode||target!==frame.dataset.target){
     frame.dataset.target=target;
     frame.dataset.mode=mode;
     id('reading').textContent=target?{split:'The two images share a sky grid. Slide the divider across the companion at the centre to inspect its outline.',wise:'Blue and green represent infrared light at 3.4 and 4.6 micrometres. The turquoise is an assigned colour.',ps1:'The optical colours combine three filters. Background subtraction can change how much of the diffuse light survives.'}[mode]:{
       split:'Follow the diagonal disc through the bright centre. In infrared, the glow extends far beyond the core.',
       wise:'AllWISE assigns blue and green to its two shortest infrared bands. Look for the faint oval above and to the right of the core.',
       ps1:'Pan-STARRS1 combines i, r and g. Look at the patchy colours around the nucleus. Each filter had its own background estimate.'
     }[mode];
   }
   connectPanorama();
   label();
   if(save){
     try{history.replaceState(history.state,'',location.href.split('#')[0]+'#split='+position+'&zoom='+zoom+(target?'&target='+target:'')+(marked?'&marks=1':''))}catch{}
   }
 }
 function restore(){
   const values=new URLSearchParams(location.hash.slice(1));
   const v=location.hash==='#wise'?'100':location.hash==='#ps1'?'0':values.get('split');
   zoom=values.get('zoom')==='1'?1:2;
   target=zoom===2&&['m32','m110'].includes(values.get('target'))?values.get('target'):'';
   marked=values.get('marks')==='1';
   apply(/^\d{1,3}$/.test(v)&&Number(v)<=100?Number(v):54,false);
 }
 const images=[...frame.querySelectorAll('img')];
 const ready=el=>el.complete&&el.naturalWidth===1200&&el.naturalHeight===1100;
 function showAvailable(){
   const requested=location.hash==='#wise'?images[0]:location.hash==='#ps1'?images[1]:null;
   const first=requested&&!images.every(el=>el.complete)?(ready(requested)?requested:null):images.find(ready);
   for(const el of images)el.parentElement.hidden=el!==first;
   if(first){
     const plate=first.parentElement.id,split=plate==='wise'?100:0;
     frame.style.setProperty('--p',split+'%');
     frame.dataset.preview=plate;
     more.href='telescope.html?field=m31&focus=m110&lens='+plate;
   }
 }
 function setup(){
   if(!images.every(ready)){
     showAvailable();
     id('fallback').hidden=false;
     id('fallback').textContent=images.some(ready)?'One image is unavailable. You can still see the other survey and read both source notes.':'The two images are unavailable. The source notes are still available below.';
     id('reading').hidden=true;
     id('controls').hidden=true;
     frame.hidden=!images.some(ready);
     if(!frame.hidden){
       // Restore just the full field that actually made it to the screen.
       frame.dataset.survey=[frame.dataset.preview==='wise'?100:0,1,'core',0,origin()].join('.');
       more.href+='&story=m31.'+frame.dataset.survey;
       frame.dispatchEvent(new Event('m31-frame'));
     }
     frame.style.setProperty('--zoom',1);
     return;
   }
   for(const el of images)el.parentElement.hidden=false;
   frame.classList.add('active');
   id('controls').hidden=range.hidden=false;
   id('fallback').hidden=true;
   id('tour').hidden=false;
   for(const choice of id('tour').querySelectorAll('button')){
     choice.onclick=()=>{target=choice.dataset.target;zoom=2;apply(position)};
   }
   restore();
   range.addEventListener('input',()=>apply(+range.value));
   id('infrared').onclick=()=>apply(100);
   id('optical').onclick=()=>apply(0);
   id('both').onclick=()=>apply(position===0||position===100?previous:50);
   mark.onclick=()=>{marked=!marked;apply(position)};
   button.onclick=()=>{zoom=zoom===1?2:1;target='';apply(position)};
   window.addEventListener('resize',label);
   if(window.ResizeObserver)new ResizeObserver(label).observe(frame);
   window.addEventListener('hashchange',()=>{if(['','#wise','#ps1'].includes(location.hash)||location.hash.startsWith('#split='))restore()});
 }
 frame.classList.add('active');
 // A script-free reader gets two stacked images. Reserve a single view as soon as
 // enhancement starts, even if only one image has arrived.
 if(images.every(el=>el.complete))setup();
 else{
   id('fallback').textContent='Preparing the comparison…';
   frame.style.setProperty('--zoom',2);
   showAvailable();
   for(const el of images)if(!el.complete)el.addEventListener('load',showAvailable,{once:true});
   window.addEventListener('load',setup,{once:true});
 }
})();
