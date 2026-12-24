(()=>{
 const section=document.getElementById('wispr'),photo=document.getElementById('wp-photo');
 if(!section||!photo)return;
 const controls=section.querySelector('.wp-controls'),reading=document.getElementById('wp-reading');
 const copy={
  whole:reading.textContent,
  ion:'The blue guide marks part of the faint upper tail. The solar wind carries charged gas away from the Sun.',
  dust:'The gold guide marks the broader fan. Dust grains scatter sunlight and spread out as they follow different paths.'
 };
 const buttons=[...controls.querySelectorAll('button')];
 function inspect(key){
  section.dataset.inspect=key;
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.wp===key));
  reading.textContent=copy[key];
 }
 for(const b of buttons)b.onclick=()=>inspect(b.dataset.wp);
 function ready(){
  if(photo.naturalWidth!==2000||photo.naturalHeight!==1322)return;
  controls.hidden=false;
 }
 function failed(){controls.hidden=true;section.querySelector('.wp-frame').hidden=true;section.querySelector('.wp-file').hidden=true;section.querySelector('.wp-lead').textContent='The image could not load. The NASA credit links to the source observation.'}
 if(photo.complete){if(photo.naturalWidth)ready();else failed()}
 else {photo.addEventListener('load',ready,{once:true});photo.addEventListener('error',failed,{once:true})}
})();
