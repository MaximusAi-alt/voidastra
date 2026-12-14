'use strict';
(() => {
 // The only persisted value is one of these keys. Never store or follow a visitor-supplied URL.
 const places = new Map([
  ['euclid',['NGC 6505','lens.html']],
  ['lens-full',['Euclid · Original','lens.html#original']],
  ['lens-paths',['Light paths','lens.html#paths']],
  ['atmosphere',['WASP-39 b','atmosphere.html']],
  ['co2',['CO₂ · WASP-39 b','atmosphere.html#co2']],
  ['transit',['Transit','atmosphere.html#transit']],
  ['cliffs',['Cosmic Cliffs','cliffs.html']],
  ['crab',['Crab Nebula','crab.html']],
  ['webb',['Crab · Webb','crab.html#webb']],
  ['hubble',['Crab · Hubble','crab.html#hubble']],
  ['footprints',['COSMOS map','footprints.html']],
  ['lens',['COSMOS ring','footprints.html#ring-story']],
  ['andromeda',['Andromeda','andromeda.html']],
  ['wise',['M31 · Infrared','andromeda.html#split=100&zoom=2']],
  ['ps1',['M31 · Visible','andromeda.html#split=0&zoom=2']],
  ['radio',['Radio Arc','radio.html']],
  ['tauri',['HL Tauri','tauri.html']],
  ['wavelengths',['Compare light','wavelengths.html#pair']],
  ['visible',['Visible light','wavelengths.html#visible']],
  ['infrared',['Infrared','wavelengths.html#infrared']],
  ['wave-radio',['Radio','wavelengths.html#radio']],
  ['lighttime',['Light travel','lighttime.html#crab']],
  ['time-m31',['Time · M31','lighttime.html#andromeda']],
  ['time-ring',['Time · COSMOS','lighttime.html#ring']],
  ['read',['Read all · Time','lighttime.html#read']],
  ['expansion',['Expansion','lighttime.html#expansion']],
  ['method',['Time estimates','lighttime.html#method']]
 ]);
 const key='void.fieldguide.place.v1';
 const q=s=>document.querySelector(s);
 const box=q('.bookmark');
 if(box){
   const link=q('#resume'),forget=q('#forget');
   function refresh(){
     let place;
     try{place=places.get(localStorage.getItem(key))}catch{}
     if(!place){
       if(box.contains(document.activeElement))(q('#watch')||q('#cosmic-cliffs .enter')).focus({preventScroll:true});
       box.hidden=true;
       link.removeAttribute('href');
       link.querySelector('strong').textContent='';
       return;
     }
     link.href=place[1];
     link.querySelector('strong').textContent=place[0];
     box.hidden=false;
   }
   forget.addEventListener('click',()=>{
     try{localStorage.removeItem(key)}catch{}
     refresh();
   });
   refresh();
   addEventListener('pageshow',refresh);
   addEventListener('storage',e=>{if(!e.key||e.key===key)refresh()});
   return;
 }
 const page=location.pathname.split('/').pop().split('.')[0];
 function selected(){
   const h=location.hash.slice(1);
   switch(page){
     case 'lens':return h==='paths'?'lens-paths':h==='original'?'lens-full':'euclid';
     case 'atmosphere':return ['co2','transit'].includes(h)?h:page;
     case 'wavelengths':return h==='radio'?'wave-radio':['visible','infrared'].includes(h)?h:page;
     case 'lighttime':return h==='andromeda'?'time-m31':h==='ring'?'time-ring':['read','expansion','method'].includes(h)?h:page;
     case 'footprints':return h==='ring-story'?'lens':page;
     case 'crab':return q('#observation').dataset.band||(['webb','hubble'].includes(h)?h:page);
     case 'andromeda':{
       const mode=q('#frame').dataset.mode;
       return ['wise','ps1'].includes(mode)?mode:page;
     }
     default:return page;
   }
 }
 let last;
 function save(){
   if(document.visibilityState==='hidden')return;
   const name=selected();
   if(!places.has(name)||name===last)return;
   try{localStorage.setItem(key,name);last=name}catch{}
 }
 save();
 addEventListener('pageshow',save);
 addEventListener('hashchange',save);
 document.addEventListener('visibilitychange',save);
 for(const [el,attribute] of [['#observation','data-band'],['#frame','data-mode']]){
   const node=q(el);
   if(node)new MutationObserver(save).observe(node,{attributes:true,attributeFilter:[attribute]});
 }
})();
