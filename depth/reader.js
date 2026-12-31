'use strict';
(()=>{
 const image=document.querySelector('#sky-view img');
 if(image){
  const missing=()=>{image.parentElement.hidden=true};
  image.addEventListener('error',missing,{once:true});
  if(image.complete&&!image.naturalWidth)missing();
 }
 // Forward a single Library phrase only to this observation.
 const via=new URLSearchParams(location.search),term=via.get('q');
 if([...via].length!==1||!term?.trim()||term.length>100||/[\u0000-\u001f\u007f]/.test(term))return;
 for(const link of document.querySelectorAll('a[href^="deep-field.html?from="]')){
  const target=new URL(link.href);
  target.searchParams.set('q',term);
  link.href=target.href;
 }
})();
