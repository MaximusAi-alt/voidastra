'use strict';
(()=>{
 const q=s=>document.querySelector(s);
 const sources=q('#sources'), summary=sources.querySelector('summary');
 const bar=sources.closest('.storybar');
 const reserve=()=>bar.style.setProperty('--source-room',(summary.offsetWidth+Math.max(12,bar.clientWidth*.026))+'px');
 reserve();
 if(window.ResizeObserver)new ResizeObserver(reserve).observe(summary);
 sources.addEventListener('toggle',()=>{
  if(sources.open&&summary.getBoundingClientRect().top>innerHeight*.3)bar.scrollIntoView({block:'start'});
 });
 sources.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&sources.open){
   ev.preventDefault();ev.stopPropagation();sources.open=false;summary.focus();summary.scrollIntoView({block:'nearest'});
  }
 });
 const field=q('#observation');
 if(!field)return;
 const radios=[q('#optical'),q('#infrared')],figures=[q('#hubble'),q('#webb')],prints=figures.map(f=>f.querySelector('.print'));
 const images=figures.map(f=>f.querySelector('img')),core=q('#core'),tools=q('#switches');
 const lead=q('#lead'),prompt=q('#prompt'),note=q('#availability');
 // Both images use the same CSS viewport. No tweening, reprojection or per-band shift.
 const words=[
   ['The shell of a star','Follow the bright strands of gas towards the blue centre. Switch to Webb to see the pale wisps around the pulsar.'],
   ['Light from the pulsar wind','Look for pale arcs near the centre. They glow as fast particles spiral through magnetic fields around a spinning neutron star.'],
   ['Between the filaments','Trace the fine strands across the blue glow. Switch to Webb to keep this crop and see the same region in infrared.'],
   ['Around the pulsar','Follow the curved white wisps near the middle. They trace synchrotron light from fast particles in the pulsar’s magnetic field.']
 ];
 let band=0,zoom=false,press=null;
 const linkedBand=()=>['#hubble','#webb'].indexOf(location.hash);
 let requested=linkedBand();
 window.addEventListener('hashchange',()=>{
   requested=linkedBand();
   if(requested>=0&&images.every(i=>i.complete&&i.naturalWidth))show(requested);
 });
 function show(n){
  band=n;core.disabled=radios[n].disabled;
  radios.forEach((r,i)=>{r.checked=i===n;figures[i].hidden=i!==n});
  field.dataset.band=radios[n].value;
  field.classList.toggle('detail',zoom);
  core.setAttribute('aria-pressed',String(zoom));
  core.querySelector('span').textContent=zoom?'Full field':'Look closer';
  const [title,description]=words[n+(zoom?2:0)];
  lead.textContent=title;prompt.textContent=description;
 }
 function revealPlate(){
  const b=prints[band].getBoundingClientRect();
  if(b.top<0||b.bottom>innerHeight)prints[band].scrollIntoView({block:b.height>innerHeight?'center':'nearest'});
 }
 function choose(n){requested=-1;if(!radios[n].disabled&&n!==band){show(n);revealPlate()}}
 radios.forEach((r,i)=>r.addEventListener('change',()=>{if(r.checked)choose(i)}));
 core.onclick=()=>{zoom=!zoom;show(band);revealPlate()};
 document.addEventListener('keydown',ev=>{
  if(ev.defaultPrevented||sources.open)return;
  if(ev.key==='Escape'&&zoom&&(field.contains(ev.target)||ev.target===document.body)){
   ev.preventDefault();zoom=false;show(band);
  }
 });
 prints.forEach(el=>{
  el.addEventListener('pointerdown',ev=>{
   if(ev.isPrimary&&ev.button===0&&field.classList.contains('enhanced')){
    press={x:ev.clientX,y:ev.clientY,id:ev.pointerId};
    el.setPointerCapture(ev.pointerId);
   }
  });
  el.addEventListener('pointerup',ev=>{
   if(!press||press.id!==ev.pointerId)return;
   const x=ev.clientX-press.x,y=ev.clientY-press.y;
   press=null;
   if(Math.abs(x)>38&&Math.abs(x)>1.4*Math.abs(y))choose(x<0?1:0);
  });
  el.addEventListener('lostpointercapture',()=>{press=null});
 });
 function initialise(){
  if(!images.every(img=>img.complete)){
   // Reserve the final frame during a slow second request. Hubble is usable
   // immediately and the plain two-figure document still works without script.
   field.classList.add('enhanced');
   tools.hidden=core.hidden=false;
   const ready=images.map(img=>img.complete&&!!img.naturalWidth);
   // Never let download order decide which band opens. An early Webb
   // photograph is available by choice while Hubble is still loading.
   const chosen=ready[1]&&(requested===1||requested<0&&radios[1].checked)?1:0;
   prints[0].classList.toggle('pending',!ready[0]);
   note.textContent=ready[0]?'Webb’s photograph is loading.':ready[1]?'Hubble is loading. Webb is ready to view.':'Loading the photographs…';
   radios.forEach((r,i)=>r.disabled=!ready[i]);
   core.disabled=!ready[chosen];
   show(chosen);
   return;
  }
  prints[0].classList.remove('pending');
  note.textContent='';
  radios.forEach(r=>r.disabled=false);core.disabled=false;
  if(images.some(img=>!img.naturalWidth)){
   field.classList.remove('enhanced','detail');tools.hidden=core.hidden=true;
   figures.forEach((f,i)=>f.hidden=!images[i].naturalWidth);
   lead.textContent='The Crab pulsar';
   prompt.textContent='A spinning neutron star powers the glow inside the expanding shell.';
   note.textContent='A photograph is unavailable. Reload to try again. The image records are available in Sources.';
   return;
  }
  field.classList.add('enhanced');tools.hidden=core.hidden=false;
  show(requested>=0?requested:radios[1].checked?1:0);
 }
 for(const image of images){
  image.draggable=false;
  image.addEventListener('load',initialise);
  image.addEventListener('error',initialise);
 }
 initialise();
})();
