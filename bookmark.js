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
  ['aztecc71',['AzTECC71 · Filters','footprints.html#galaxy']],
  ['field-stories',['COSMOS stories','footprints.html#field-stories']],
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
  ['redshift',['Redshift · COSMOS','lighttime.html#redshift']],
  ['method',['Time estimates','lighttime.html#method']]
 ]);
 // Persist one short, known reading-place key. Never persist an arbitrary route.
 for(const [stop,title] of [['blue','Blue stars'],['dust','Dust lane'],['island','M32']]){
   places.set('hubble-'+stop,['Hubble · '+title,'panorama.html#'+stop+'&z=580']);
   places.set('hubble-'+stop+'-deep',['Hubble · '+title,'panorama.html#'+stop+'&z=1000']);
 }
 places.set('panorama',['Into Andromeda','panorama.html']);
 for(const target of ['m32','m110']){
   for(const [mode,pct] of [['wise',100],['ps1',0],['split',54]]){
     places.set(target+'-'+mode,[target.toUpperCase()+' · '+(pct===100?'Infrared':pct?'Split':'Optical'),'andromeda.html#split='+pct+'&zoom=2&target='+target]);
   }
 }
 // Return to the chosen evidence, even if the visitor left partway through it.
 // Only a single recognised token is saved. No stored value can supply a URL.
 for(const [chapter,title] of [['ring','The ring'],['stars','The stars'],['orbit','S2’s orbit'],['orbit-near','Closest pass'],['sweep','Equal times']]){
  places.set('sgra-'+chapter,['Sgr A* · '+title,'gravity.html#'+chapter]);
 }
 for(let g=1;g<=4;g++)places.set('sgra-ring-'+g,['Sgr A* · Group '+g,'gravity.html#ring-'+g]);
 for(let f=2;f<=102;f++)places.set('sgra-stars-'+f,['Stars · Frame '+f,'gravity.html#stars-'+f]);
 for(let m=1;m<=24;m++)places.set('sgra-sweep-'+m,['S2 · '+m+(m===1?' month':' months'),'gravity.html#sweep-'+m]);
 function entry(token){
  if(places.has(token))return places.get(token);
  if(typeof token!=='string'||token.length>20)return;
  // The start overlay and its paused return frame are one place.
  const pair=/^sgra-stars-([1-9]\d{0,2})-start$/.exec(token);
  if(pair&&Number(pair[1])<=102){
   const frame=Number(pair[1]);
   return [frame===1?'Stars · Frame 1':'Stars · 1 ↔ '+frame,'gravity.html#stars-'+frame+'-start',
    frame===1?'Resume stars, frame 1':'Resume stars, compare frames 1 and '+frame];
  }
  const match=/^sgra-(orbit|pass)-(-?\d{1,5})$/.exec(token);
  if(!match||Math.abs(+match[2])>10000)return;
  const part=match[1],n=Number(match[2]);
  return [part==='pass'?'S2 · Close pass':'S2 · Orbit','gravity.html#'+part+'-'+n];
 }
 places.set('disc-ears',['Hear the glow','tauri.html#hear-glow']);
 places.set('looking-back',['Earthrise','looking-back.html']);
 places.set('voyager',['Voyager 1','looking-back.html#voyager']);
 for (const level of [1,4,12]) places.set('dot-'+level,['Earth · '+level+'×','looking-back.html#voyager-'+level]);
 const key='void.fieldguide.place.v1';
 const q=s=>document.querySelector(s);
 const box=q('.bookmark');
 if(box){
   const link=q('#resume'),forget=q('#forget');
   function refresh(){
     let place;
     try{place=entry(localStorage.getItem(key))}catch{}
     link.removeAttribute('aria-label');
     if(!place){
       if(box.contains(document.activeElement))((q('#watch')?.offsetWidth?q('#watch'):q('.ev-play'))||q('#cosmic-cliffs .enter')).focus({preventScroll:true});
       box.hidden=true;
       link.removeAttribute('href');
       link.querySelector('strong').textContent='';
       return;
     }
     link.href=place[1];
     if(place[2])link.setAttribute('aria-label',place[2]);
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
 let fieldPlace;
 function selected(){
   const h=location.hash.slice(1);
   switch(page){
     case 'lens':return h==='paths'?'lens-paths':h==='original'?'lens-full':'euclid';
     case 'atmosphere':return ['co2','transit'].includes(h)?h:page;
     case 'wavelengths':return h==='radio'?'wave-radio':['visible','infrared'].includes(h)?h:page;
     case 'lighttime':return h==='andromeda'?'time-m31':h==='ring'?'time-ring':['read','expansion','redshift','method'].includes(h)?h:page;
     case 'footprints':
       if(fieldPlace)return fieldPlace;
       if(h==='galaxy')return 'aztecc71';
       if(h==='field-stories')return 'field-stories';
       return h==='ring-story'?'lens':page;
     case 'crab':return q('#observation').dataset.band||(['webb','hubble'].includes(h)?h:page);
     case 'looking-back':{
       const mag=+document.body.dataset.magnification;
       return [1,4,12].includes(mag)?'dot-'+mag:(h==='voyager'?'voyager':page);
     }
     case 'gravity':return 'sgra-'+(document.body.dataset.selection||document.body.dataset.act);
     case 'tauri':return h==='hear-glow'?'disc-ears':page;
     case 'panorama':{
       const view=q('#voyage').dataset;
       if(!view.stop||view.depth==='overview')return 'panorama';
       return 'hubble-'+view.stop+(view.depth==='deep'?'-deep':'');
     }
     case 'andromeda':{
       const {mode,target}=q('#frame').dataset;
       if(target)return target+'-'+mode;
       return ['wise','ps1'].includes(mode)?mode:page;
     }
     default:return page;
   }
 }
 let last;
 function save(){
   if(document.visibilityState==='hidden')return;
   const name=selected();
   if(!entry(name)||name===last)return;
   try{localStorage.setItem(key,name);last=name}catch{}
 }
 save();
 addEventListener('pageshow',save);
 if(page==='footprints'){
   // The map keeps its coordinates in the URL while each story receives focus.
   // Save only a recognised reading place, never a coordinate or supplied address.
   function rememberField(e){
     const part=e.target.closest('#ring-story,#galaxy,#map,#layers,#dates,#edge-guide');
     if(!part)return;
     fieldPlace=part.id==='galaxy'?'aztecc71':part.id==='ring-story'?'lens':'footprints';
     save();
   }
   document.addEventListener('focusin',rememberField);
   document.addEventListener('change',rememberField);
   addEventListener('hashchange',()=>{fieldPlace=undefined;save()});
 }else addEventListener('hashchange',save);
 document.addEventListener('visibilitychange',save);
 for(const [el,attribute] of [['#observation','data-band'],['#frame','data-mode'],['#frame','data-target'],['#voyage','data-stop'],['#voyage','data-depth'],['body','data-selection'],['body','data-act'],['body','data-magnification']]){
   const node=q(el);
   if(node)new MutationObserver(save).observe(node,{attributes:true,attributeFilter:[attribute]});
 }
})();
