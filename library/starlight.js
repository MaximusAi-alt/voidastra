'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const pane=$('field'),dialog=$('viewer'),button=$('inspect'),range=$('magnification');
 const cover=document.querySelector('.opener picture img');
 if(!cover||!button)return;
 for(const photo of document.querySelectorAll('picture.st-plate img')){
  function alternate(){
   if(photo.hasAttribute('data-retry'))return;
   photo.setAttribute('data-retry','');
   const source=photo.parentNode.querySelector('source');
   const large=source&&matchMedia(source.media).matches;
   const url=large?photo.getAttribute('src'):source?.getAttribute('srcset');
   source?.remove();
   if(url)photo.src=url;
  }
  photo.addEventListener('error',alternate);
  if(photo.complete&&!photo.naturalWidth)alternate();
 }
 const trail=document.querySelector('.st-trail'),badge=document.querySelector('.intro .badge');
 if(badge&&trail){
  trail.querySelector('small').replaceWith(badge);
  trail.hidden=false;
  const raw=new URLSearchParams(location.search).get('q');
  if(raw){
   const text=raw.slice(0,100).replace(/[\uD800-\uDBFF]$/,'');
   const context=encodeURIComponent(text);
   for(const a of document.querySelectorAll('.st-trail a,[data-path="webb"] a')){
    const href=a.getAttribute('href');
    if(href?.endsWith('?trail=webb'))a.setAttribute('href',href+'&q='+context);
   }
   const step=trail.dataset.step;
   if(/^[1-5]$/.test(step)&&/^(?:through webb(?: path| tour)?|(?:webb|jwst) (?:tour|path|trail|photo tour|images tour))$/.test(text.trim().toLowerCase().replace(/[^a-z0-9]+/g,' ').trim())){
    const back='library.html?q='+context+'&webbStep='+step+'#chapters';
    $('back').setAttribute('href',back);
    for(const a of document.querySelectorAll('.st-trail a[href="library.html#paths"],[data-path="webb"] a.complete')){
     a.setAttribute('href',back);
     if(a.classList.contains('complete'))a.textContent='Path complete · Return to your search →';
     else a.setAttribute('aria-label','Return to your Webb search');
    }
   }
  }

 }
 if(!dialog?.showModal||!window.PointerEvent)return;
 let image=$('frame'),loading=false,full=false;
 const status=$('st-load'),detail=$('st-detail'),factor=$('factor');
 let z=1,x=0,y=0,w=0,h=0,last=null;
 const points=new Map();
 function draw(){
  const sx=Math.max(0,(w*z-pane.clientWidth)/2),sy=Math.max(0,(h*z-pane.clientHeight)/2);
  x=Math.max(-sx,Math.min(sx,x));y=Math.max(-sy,Math.min(sy,y));
  image.style.width=w+'px';image.style.height=h+'px';
  image.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+z+')';
  factor.textContent=Number(z.toFixed(1))+'×';
  range.value=z;
  range.setAttribute('aria-valuetext',factor.textContent+' relative to fit');
  detail.textContent=z>1.001?'Fit image':'2× detail';
 }
 function fit(){
  if(!image.naturalWidth||!dialog.open)return;
  const ratio=Math.min(pane.clientWidth/image.naturalWidth,pane.clientHeight/image.naturalHeight);
  w=image.naturalWidth*ratio;h=image.naturalHeight*ratio;draw();
 }
 function zoom(value,ox=0,oy=0){
  const next=Math.min(5,Math.max(1,value));x=ox+(x-ox)*next/z;y=oy+(y-oy)*next/z;z=next;draw();
 }
 function reset(){z=1;x=y=0;fit()}
 function report(){
  const unavailable=!loading&&!image.naturalWidth;
  status.textContent=full?'':image.naturalWidth?(loading?'Preview · Loading full image…':'Preview only · Full image unavailable'):(loading?'Loading Webb image…':'Image unavailable');
  for(const item of [detail,$('resetViewer'),range])item.disabled=unavailable;
 }
 function openImage(){
  if(dialog.open)return;
  dialog.showModal();document.documentElement.classList.add('inspecting');
  if(!image.naturalWidth){
   image.onload=()=>{if(image.currentSrc===button.href)full=true;fit();report()};
   image.onerror=report;
   image.src=cover.currentSrc||cover.src;
  }
  if(!loading&&!full&&image.src!==button.href){
   loading=true;
   const main=new Image();
   main.alt=image.alt;main.draggable=false;
   main.onload=()=>{
    loading=false;full=true;
    image.onload=image.onerror=null;
    main.id='frame';image.replaceWith(main);image=main;
    fit();report();
   };
   main.onerror=()=>{loading=false;report()};
   main.src=button.href;
  }
  report();reset();pane.focus({preventScroll:true});
 }
 const inViewer=()=>history.state?.webbImage===location.pathname||!!(document.querySelector('.wind82')&&history.state?.m82Inspect);
 function syncImage(){
  if(inViewer())openImage();
  else if(dialog.open)dialog.close();
 }
 button.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  if(!inViewer())try{history.pushState({...history.state,webbImage:location.pathname},'')}catch{}
  openImage();
 };
 window.addEventListener('resize',fit);
 if(window.ResizeObserver)new ResizeObserver(fit).observe(pane);
 window.addEventListener('popstate',syncImage);
 window.addEventListener('pageshow',syncImage);
 $('closeViewer').onclick=()=>dialog.close();
 dialog.onclose=()=>{
  if(dialog.open)return;
  document.documentElement.classList.remove('inspecting');
  points.clear();last=null;
  if(inViewer())history.back();
  button.focus({preventScroll:true});
 };
 $('resetViewer').onclick=reset;
 detail.onclick=()=>z>1.001?reset():zoom(2);
 range.oninput=()=>zoom(+range.value);
 function centre(){
  const [a,b]=points.values();if(!a)return null;
  const box=pane.getBoundingClientRect();
  return {x:(b?(a.x+b.x)/2:a.x)-box.left-box.width/2,y:(b?(a.y+b.y)/2:a.y)-box.top-box.height/2,d:b?Math.hypot(b.x-a.x,b.y-a.y):0};
 }
 pane.onpointerdown=e=>{
  if(points.size>=2||e.button!==0)return;
  pane.setPointerCapture(e.pointerId);
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});last=centre();
 };
 pane.onpointermove=e=>{
  if(!points.has(e.pointerId))return;
  points.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const now=centre();
  if(last.d>1&&now.d)zoom(z*now.d/last.d,last.x,last.y);
  x+=now.x-last.x;y+=now.y-last.y;draw();last=now;
 };
 pane.onlostpointercapture=pane.onpointerup=pane.onpointercancel=e=>{points.delete(e.pointerId);last=centre()};
 pane.onkeydown=e=>{
  const d={ArrowLeft:[55,0],ArrowRight:[-55,0],ArrowUp:[0,55],ArrowDown:[0,-55]}[e.key];
  if(d){x+=d[0];y+=d[1];draw()}
  else if(['+','=','-'].includes(e.key))zoom(z+(e.key==='-'?-.5:.5));
  else if(e.key==='Home')reset();
  else return;
  e.preventDefault();
 };
})();
