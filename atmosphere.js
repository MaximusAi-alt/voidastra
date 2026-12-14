'use strict';
(() => {
 const links=[...document.querySelectorAll('.views a')];
 function sync(){
   const active=links.find(a=>a.hash===location.hash)||links[0];
   for(const a of links){
     if(a===active)a.setAttribute('aria-current','location');
     else a.removeAttribute('aria-current');
   }
 }
 sync();
 addEventListener('hashchange',sync);
 addEventListener('pageshow',sync);
 document.querySelector('.views').addEventListener('keydown',ev=>{
   if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return;
   const i=links.indexOf(ev.target),j={ArrowRight:(i+1)%3,ArrowLeft:(i+2)%3,Home:0,End:2}[ev.key];
   if(i<0||j===undefined)return;
   ev.preventDefault();links[j].click();links[j].focus({preventScroll:true});
 });
})();
