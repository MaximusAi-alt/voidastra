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
 const views=['#hubble','#webb','#hubble-detail','#webb-detail'];
 const linkedBand=()=>views.indexOf(location.hash)%2;
 let requested=linkedBand();
 zoom=views.indexOf(location.hash)>=2;
 function keepView(){
  // A choice replaces the current view. Respect links to the lesson and
  // sources, and leave the independent observation drawer's history alone.
  if((location.hash&&linkedBand()<0)||history.state?.voidObservation)return;
  const hash=views[band+(zoom?2:0)];
  if(hash!==location.hash)try{history.replaceState(history.state,'',hash)}catch{}
 }
 const lesson=q('#pulse-lesson');
 if(lesson){
  const link=q('#interval-lab'),choices=q('#interval-choices'),answer=q('#interval-answer');
  const buttons=Array.from(choices.querySelectorAll('button'));
  const feedback=[
   'Count the gaps. Five peaks make four intervals.',
   'Correct. Four gaps in two seconds give 0.50 s each, or 2 Hz.',
   'Two intervals fit between zero and one second.'
  ];
  let picked=-1;
  function pick(i){
   picked=i;
   buttons.forEach((el,j)=>{
    el.setAttribute('aria-pressed',String(i===j));
    el.toggleAttribute('data-right',i===j&&j===1);
   });
   answer.textContent=feedback[i];
   answer.toggleAttribute('data-right',i===1);
  }
  choices.hidden=false;
  buttons.forEach((el,i)=>el.onclick=()=>pick(i));
  link.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey)return;
   try{history.replaceState({...history.state,crabLesson:{picked,band,zoom,keyboard:e.detail===0}},'')}catch{}
  });
  const saved=performance.getEntriesByType('navigation')[0]?.type==='back_forward'&&history.state?.crabLesson;
  if(saved){
   if(saved.band===0||saved.band===1)requested=saved.band;
   zoom=saved.zoom===true;
   if(buttons[saved.picked])pick(saved.picked);
   window.addEventListener('pageshow',()=>{
    const {crabLesson,...rest}=history.state||{};
    try{history.replaceState(rest,'')}catch{}
    requestAnimationFrame(()=>{
     if(document.activeElement!==document.body)return;
     if(saved.keyboard)link.focus({preventScroll:true});
     const box=link.getBoundingClientRect();
     if(box.top<0||box.bottom>innerHeight)link.scrollIntoView({block:'nearest'});
    });
   },{once:true});
  }
 }
 window.addEventListener('hashchange',()=>{
   requested=linkedBand();
   if(requested>=0){zoom=views.indexOf(location.hash)>=2;initialise()}
 });
 function show(n){
  band=n;core.disabled=radios[n].disabled;
  radios.forEach((r,i)=>{r.checked=i===n;figures[i].hidden=i!==n});
  field.dataset.band=radios[n].value;
  field.classList.toggle('detail',zoom);
  core.setAttribute('aria-pressed',String(zoom));
  const scale=core.querySelector('strong');
  const action=core.disabled?'Loading':zoom?'Full field':'Look closer';
  const current=zoom?'2.2×':'1×';
  if(scale)scale.textContent=core.disabled?'…':current;
  core.querySelector('span').textContent=action;
  core.setAttribute('aria-label',core.disabled?'Loading photograph':action+' · Current view '+current+(zoom?' · Return to 1×':' · Enlarge to 2.2×'));
  const [title,description]=words[n+(zoom?2:0)];
  lead.textContent=title;
  prompt.textContent=n===0&&images[1].complete&&!images[1].naturalWidth
   ?'Follow the bright strands of gas towards the blue glow around the pulsar.'
   :description;
 }
 function revealPlate(){
  // Fragment entry leaves room for the header. When a visitor has scrolled
  // to the controls, keep the photo and those controls together instead.
  const viewport=window.visualViewport;
  if(viewport&&viewport.scale>1.05)return;
  const b=prints[band].getBoundingClientRect(),c=tools.getBoundingClientRect();
  const top=viewport?.offsetTop||0,height=viewport?.height||innerHeight;
  const first=Math.min(b.top,c.top),last=Math.max(b.bottom,c.bottom);
  if(first>=top&&last<=top+height)return;
  if(last-first<=height){
   const edge=Math.min(5,(height-last+first)/2);
   window.scrollBy(0,first<top?first-top-edge:last-top-height+edge);
  }else if(c.top>=b.bottom-1){
   // In a short portrait window align the controls with the lower edge.
   // Centring the photo alone would scroll the focused button offscreen.
   window.scrollBy(0,c.bottom-top-height+5);
  }else if(c.top<top||c.bottom>top+height){
   window.scrollBy(0,c.top<top?c.top-top-5:c.bottom-top-height+5);
  }
 }
 function choose(n){
  if(radios[n].disabled||n===band)return;
  requested=n;initialise();keepView();revealPlate();
 }
 radios.forEach((r,i)=>r.addEventListener('change',()=>{if(r.checked)choose(i)}));
 core.onclick=()=>{zoom=!zoom;show(band);keepView();revealPlate()};
 document.addEventListener('keydown',ev=>{
  if(ev.defaultPrevented||sources.open)return;
  if(ev.key==='Escape'&&zoom&&(field.contains(ev.target)||ev.target===document.body)){
   ev.preventDefault();zoom=false;show(band);keepView();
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
  // The arrival link or the viewer's last action wins over download order.
  const ready=images.map(img=>img.complete&&img.naturalWidth>0);
  const failed=images.map((img,i)=>img.complete&&!ready[i]);
  const names=['Hubble','Webb'];
  const desired=requested>=0?requested:radios[1].checked?1:0;
  const chosen=failed[desired]?1-desired:desired;
  const other=1-chosen;
  prints.forEach((print,i)=>{
   const pending=!ready[i]&&!failed[i];
   print.classList.toggle('pending',pending);
   print.setAttribute('aria-busy',String(pending));
   const label=radios[i].closest('label');
   if(label.hasAttribute('data-failed')!==failed[i]){
    label.toggleAttribute('data-failed',failed[i]);
    label.querySelector('small').textContent=failed[i]?'Unavailable':i?'Infrared':'Visible light';
   }
   radios[i].disabled=!ready[i];
  });
  if(failed.every(Boolean)){
   field.classList.remove('enhanced','detail');
   tools.hidden=core.hidden=true;
   figures.forEach(f=>f.hidden=true);
   lead.textContent='The Crab pulsar';
   prompt.textContent='A spinning neutron star powers the glow inside the expanding shell.';
   note.textContent='Neither photograph loaded. Reload to try again or open Details for the observation records.';
   return;
  }
  field.classList.add('enhanced');
  tools.hidden=core.hidden=false;
  if(failed[other])note.textContent=names[other]+' is unavailable. Reload to try again.';
  else if(!ready[chosen])note.textContent='Loading '+names[chosen]+'.'+(ready[other]?' You can switch to '+names[other]+' now.':'');
  else note.textContent=ready[other]?'':'Loading '+names[other]+'…';
  show(chosen);
 }
 for(const image of images){
  image.draggable=false;
  image.addEventListener('load',initialise);
  image.addEventListener('error',initialise);
 }
 initialise();
})();
