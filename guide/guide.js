'use strict';
(() => {
 const id=s=>document.getElementById(s), here=location.protocol;
 // Keep the original entry's three close-up, context and credit routes functional.
 if(/^#(?:star-\d{1,3}|context|sources|cliffs)$/.test(location.hash)){
   location.replace('cliffs.html'+location.hash);return;
 }
 // The cinema occupies the first viewport. Keep the guide's small previews
 // in place until its header comes into view or a link names a plate.
 function prepareGuide(){
  const guide=id('guide'), previews=guide.querySelectorAll('.plate picture source');
  if(!previews.length||!matchMedia('(scripting: enabled)').matches)return;
  let observer,done=false;
  function reveal(){
   if(done)return;
   done=true;
   observer?.disconnect();
   removeEventListener('hashchange',checkTarget);
   guide.removeEventListener('focusin',reveal);
   for(const source of previews){
    // Decode off the page so a direct jump never removes a visible preview.
    // Keep the local preview if the original is missing or unreadable.
    const img=source.nextElementSibling,full=new Image();
    full.alt=img.alt;
    if(img.sizes)full.sizes=img.sizes;
    const show=()=>source.parentElement?.replaceWith(full);
    if(!full.decode)full.onload=show;
    if(img.srcset)full.srcset=img.srcset;
    full.src=img.getAttribute('src');
    if(full.decode)full.decode().then(show,()=>{});
   }
  }
  function checkTarget(){
   const target=id(location.hash.slice(1));
   if(target&&guide.contains(target))reveal();
  }
  checkTarget();
  if(done)return;
  if(!('IntersectionObserver' in window)){reveal();return}
  addEventListener('hashchange',checkTarget);
  guide.addEventListener('focusin',reveal);
  observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting))reveal();
  },{rootMargin:'0px 0px -1px 0px'});
  observer.observe(guide);
 }
 prepareGuide();
// Keep the opening image budget independent of browser lazy-loading distances.
// The real photos are the default when scripting is unavailable.
function revealNotes(){
 const candidates=document.querySelectorAll('#notes picture[data-defer]');
 if(!candidates.length)return;
 const revealPicture=picture=>{
  const image=picture.querySelector('img');
  image.loading='eager';
  picture.querySelector('source')?.remove();
 };
 if(!('IntersectionObserver' in window)){candidates.forEach(revealPicture);return}
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   observer.unobserve(entry.target);
   revealPicture(entry.target.closest('picture'));
  }
 },{rootMargin:'260px 0px'});
 for(const picture of candidates)observer.observe(picture.querySelector('img'));
 document.querySelector('#notes').setAttribute('data-observed','');
}
revealNotes();

 id('ring-map').hidden=false;
 const dialog=id('share'), address=id('destination'), status=id('feedback'), button=id('copy');
 if(typeof dialog.showModal!=='function')return;
 let session=0;
 function show(title,value,local,source=false) {
   session++;
   id('kind').textContent=source?'Outside VOID':local?'Offline edition':'Story link';
   id('share-title').textContent=title;
   id('instructions').textContent=source?'You’re offline. Copy this source address to open it when you reconnect.':local?'This copy is on your device. To share it, send the complete ZIP and this path. Open the file after extracting the ZIP.':'This link opens the story at the beginning.';
   id('target-label').textContent=local?'File in the extracted folder':'Address';
   address.value=value;status.textContent='';
   button.textContent=local?'Copy file path':'Copy link';
   dialog.showModal();
 }
 for(const btn of document.querySelectorAll('.share')){
   btn.hidden=false;
   btn.addEventListener('click',()=>{
     const target=document.querySelector('#'+btn.dataset.story+' .enter');
     const local=!['https:','http:'].includes(here);
     show(btn.dataset.title,local?'VOID Astra/'+target.getAttribute('href'):target.href,local);
   });
 }
 document.addEventListener('click',e=>{
   const link=e.target.closest('a[href^="https://"]');
   if(!link||navigator.onLine!==false)return;
   e.preventDefault();show('Source record',link.href,false,true);
 });
 button.onclick=async()=>{
   const current=++session;
   try {
     await navigator.clipboard.writeText(address.value);
     if(current===session)status.textContent='Copied.';
   }catch{
     if(current!==session)return;
     address.focus();address.select();
     status.textContent='Use Copy on the selected text.';
   }
 };
 dialog.addEventListener('close',()=>session++);
})();
