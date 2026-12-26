(()=>{
 const root=document.getElementById('vistas');
 if(!root)return;
 const photos=[...root.querySelectorAll('picture:not([data-load-on-entry])')];
 function load(pic){pic.querySelector('source')?.remove()}
 if(!('IntersectionObserver' in window)){photos.forEach(load);return}
 const loading=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   loading.unobserve(entry.target);
   load(entry.target.querySelector('picture'));
  }
 },{rootMargin:Math.round(innerHeight*.91)+'px 0px'});
 photos.forEach(pic=>loading.observe(pic.closest('.ds-scene')));

 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const scenes=[...root.querySelectorAll('.ds-scene')],visible=new Set();
 let frame=0;
 function draw(){
  frame=0;
  const h=window.innerHeight;
  for(const scene of visible){
   const box=scene.getBoundingClientRect();
   const t=Math.max(-1,Math.min(1,(h-2*box.top-box.height)/(h+box.height)));
   scene.style.setProperty('--ds-drift',(t*4.8).toFixed(3)+'%');
  }
 }
 function request(){if(!frame&&visible.size&&!reduced.matches)frame=requestAnimationFrame(draw)}
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   const scene=entry.target;
   if(entry.isIntersecting)visible.add(scene);
   else visible.delete(scene);
  }
  request();
 });
 for(const scene of scenes)observer.observe(scene);
 addEventListener('scroll',request,{passive:true});
 addEventListener('resize',request);
 addEventListener('pageshow',request);
 reduced.addEventListener?.('change',()=>{scenes.forEach(s=>s.style.removeProperty('--ds-drift'));request()});
})();
