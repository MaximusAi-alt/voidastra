'use strict';
(() => {
 const id=s=>document.getElementById(s);
 function reveal(){
   if(['#method','#sources','#ring-scale'].includes(location.hash)){
     const panel=id(location.hash.slice(1));
     if(panel?.tagName==='DETAILS')panel.open=true;
   }
 }
 reveal();
 window.addEventListener('hashchange',reveal);
 const marker=id('probe'),note=id('lens-position'),jump=id('show-lens'),map=id('map');
 if(!marker||!note||!jump||!map)return;
 id('lens-link').hidden=id('lens-instruction').hidden=false;
 const query=new URLSearchParams(jump.hash.slice(1));
 const expected='translate('+(Number(query.get('x'))+.5)+' '+(Number(query.get('y'))+.5)+')';
 function mark(){
   note.hidden=marker.getAttribute('transform')!==expected;
 }
 new MutationObserver(mark).observe(marker,{attributes:true,attributeFilter:['transform']});
 mark();
 for(const link of [note.querySelector('a'),id('lens-entry')])link.addEventListener('click',ev=>{
   if(ev.ctrlKey||ev.shiftKey||ev.metaKey||ev.altKey||ev.button!==0)return;
   ev.preventDefault();
   const panel=id('ring-story');
   panel.tabIndex=-1;
   panel.focus({preventScroll:true});
   panel.scrollIntoView({block:'start'});
 });
 jump.addEventListener('click',ev=>{
   if(ev.ctrlKey||ev.shiftKey||ev.metaKey||ev.altKey||ev.button!==0)return;
   requestAnimationFrame(()=>{
     map.focus({preventScroll:true});
     map.scrollIntoView({block:'start',behavior:'instant'});
   });
 });
})();
