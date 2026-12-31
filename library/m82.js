'use strict';
(()=>{
 const query=new URLSearchParams(location.search).get('q');
 if(query){
  const capped=query.slice(0,100).replace(/[\uD800-\uDBFF]$/,'');
  for(const a of document.querySelectorAll('.m82-nav a'))a.setAttribute('href',a.getAttribute('href')+'?q='+encodeURIComponent(capped));
 }
 const photo=document.querySelector('.wind82 img');
 if(!photo)return;
 function recover(){
  if(photo.hasAttribute('data-retry'))return;
  photo.setAttribute('data-retry','');
  const source=photo.parentNode.querySelector('source');
  const large=source&&matchMedia(source.media).matches;
  source?.remove();
  photo.src=large?'plates/potm2506a.jpg':'library/potm2506a.jpg';
 }
 photo.addEventListener('error',recover);
 if(photo.complete&&!photo.naturalWidth)recover();
})();
