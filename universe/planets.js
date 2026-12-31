'use strict';
(() => {
 const $=s=>document.getElementById(s);
 const sky=$('sky'),dust=$('dust'),space=$('space'),g=dust.getContext('2d');
 if(!g||!window.createWorlds||!$('record').showModal)return;
 const data=JSON.parse($('records').textContent),motion=matchMedia('(prefers-reduced-motion:reduce)');
 const {sin,cos,hypot,asin,atan2,PI}=Math,tau=2*PI;
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const plus=(v,w,k=1)=>[v[0]+w[0]*k,v[1]+w[1]*k,v[2]+w[2]*k];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const unit=v=>{const r=hypot(...v)||1;return v.map(n=>n/r)};
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const forward=(az,el)=>[sin(az)*cos(el),sin(el),cos(az)*cos(el)];
 const angles=v=>[atan2(v[0],v[2]),atan2(v[1],hypot(v[0],v[2]))];
 const smooth=x=>x*x*(3-2*x);
 const tint=['#b7a494','#f3c578','#57a3ed','#cd6740','#e5b98d','#e6c595','#8fdad8','#599bca'];
 const radius=[5.8,8.2,8.5,6.9,19,16.1,11.3,10.8];
 const start=[.435,.54,.551,.298,.405,.49,.32,.47];
 const axis=[.06,.09,.32,.42,-.1,-.39,1.47,-.31];
 const yaw0=[-.8,-.68,-.74,-.74,-.62,-.84,-.78,-.7];
 const pitch0=[.12,.20,.03,.05,.02,.33,.09,.1];
 // Deliberately compressed radii and invented phases. These do not represent a date.
 const worlds=data.slice(0,8).map((r,i)=>{
   const theta=.8-.43*i,az=theta+yaw0[i],el=pitch0[i];
   const position=forward(theta,0).map(v=>v*[105,196,304,425,636,808,1004,1222][i]);
   const n=forward(az+PI,-el),east=forward(az+PI/2,0);
   const pole=unit(plus(plus([0,cos(axis[i]),0],east,sin(axis[i])),n,i===6?.32:0));
   const a=unit(plus(n,pole,-dot(n,pole))),b=cross(a,pole);
   const zero=plus(a.map(v=>v*cos(tau*start[i])),b,-sin(tau*start[i]));
   return {...r,i,position,r:radius[i],az,el,pole,zero,sun:unit(position.map(v=>-v))};
 });
 // Each moon has an art-directed approach. All coordinates are local to this
 // illustrated camera model. The guide keeps the measured values separate.
 const poses={
   moon:     [.23,-.04,-.06,4.25,'#c3c0bd'],
   phobos:   [.17, .12, .04,4.35,'#b59a84'],
   deimos:   [.14, .87,-.30,5.35,'#d5c0a2'],
   io:       [.19, .93, .04,4.48,'#efbc58'],
   europa:   [.22,-.08,-.04,4.05,'#ebd7b5'],
   ganymede: [.26, .44,-.25,5.22,'#a39985'],
   callisto: [.24,-.56,-.24,5.78,'#948476'],
   titan:    [.25, .47,-.03,5.18,'#ebb155'],
   enceladus:[.17,-.12, .03,5.60,'#cef0ff'],
   mimas:    [.16,1.05,-.28,4.70,'#c8c8c6'],
   miranda:  [.16, .04, .09,5.20,'#c0b4a9'],
   ariel:    [.19, .72,-.26,5.60,'#c5cfdd'],
   triton:   [.24,-.06,-.06,4.25,'#efd6cd']
 };
 const planets=worlds.map(v=>v.i);
 for(const v of worlds)v.children=[];
 for(const m of data.slice(8)){
   const host=worlds.find(v=>v.id===m.parent),i=worlds.length;
   const [fraction,phase,tilt,span,tone]=poses[m.id];
   const az=host.az+phase,el=host.el+tilt;
   const ahead=forward(az,el),east=forward(az+PI/2,0),up=cross(ahead,east);
   const offset=plus(plus(ahead,east,.326),up,.266);
   const position=plus(host.position,offset,-span*host.r);
   const vertical=unit(plus(up,east,.08)),tiltMap=m.id==='triton'?.98:0;
   const pole=unit(plus(vertical,ahead,Math.tan(tiltMap)));
   const origin=unit(plus(ahead,vertical,-Math.tan(tiltMap)));
   const delta=m.id==='mimas'?tau*(.5-.285):0;
   const zero=plus(origin.map(k=>k*cos(delta)),cross(origin,pole),sin(delta));
   m.tone=tone;tint.push(tone);radius.push(host.r*fraction);
   worlds.push({...m,i,r:radius[i],host:host.i,az,el,position,pole,zero,sun:host.sun});
   host.children.push(i);
 }
 // Read a fixed-format study snapshot, never a caller-supplied destination.
 const studyHome=location.protocol==='file:'?'index.html':'./';
 const originStudy=(()=>{
   const args=new URLSearchParams(location.search).getAll('study');
   if(args.length!==1)return null;
   const m=/^([a-z]{2,12})\.(\d{1,3})(?:\.(-?\d{1,2})\.(-?\d{1,2}))?$/.exec(args[0]);
   if(!m||Number(m[2])>145)return null;
   const body=data.find(r=>r.id===m[1]);
   const close=m[3]!==undefined,light=Number(m[2]);
   if(!body||close&&Math.hypot(+m[3],+m[4])>85)return null;
   const params=new URLSearchParams({world:body.id,light:String(light)});
   if(close){
     params.set('detail','2');
     params.set('centre',Number(m[3])+','+Number(m[4]));
   }
   const href=studyHome+'?'+params+'#sky-orbits';
   // Each Library page already identifies its world. Send only the validated view.
   params.delete('world');
   return {body,light,close,href,token:args[0],reader:'?'+params};
 })();
 // Only forward the validated light study, never the rest of a Flight URL.
 const studyFragment=originStudy?'#study='+new URLSearchParams(location.search).get('study'):'';
 if(originStudy){
   for(const card of document.querySelectorAll('.moon-visit[href^="compare.html?"]'))
     card.setAttribute('href',card.getAttribute('href')+studyFragment);
   const a=$('study-return'),{body,light,close,href}=originStudy;
   a.href=href;
   a.setAttribute('aria-label','Return to light study for '+body.name+' at '+light+' degrees'+(close?', 2× close-up':''));
   a.querySelector('small').textContent=body.name+' · '+light+'°';
   studyDisc(a,light);
   a.hidden=false;
   a.parentElement.classList.add('with-study');
 }
 // A view, never an address. Units are microradians and millionths of zoom.
 function encounterView(value,id){
   if(typeof value!=='string'||value.length>46||!value.startsWith(id+'.'))return null;
   const m=/^(?:io|europa|enceladus|titan)\.([01])([01])([136])([01])(?:\.(-?\d{1,7})\.(-?\d{1,7})\.(\d{6,7}))?$/.exec(value);
   if(!m)return null;
   const pose=m[5]!==undefined;
   if(pose&&(Math.abs(+m[5])>6283186||Math.abs(+m[6])>1450000||+m[7]<520000||+m[7]>2750000))return null;
   return {crescent:m[1]==='1',voyage:m[2]==='1',speed:+m[3],fill:m[4]==='1',pose,az:+m[5]/1e6,el:+m[6]/1e6,zoom:+m[7]/1e6};
 }
 const encounters=new Map([['io','juno'],['europa','galileo'],['enceladus','cassini'],['titan','radar']]);
 function encounterLink(v,a){
   const mission=encounters.get(v.id);
   if(!mission)return;
   if(!a)a=mission==='radar'?$('record-radar'):$('visit-'+mission);
   if(!a)return;
   const flags=[+inCrescent,+(voyageStop>=0),speed,+fill].join('');
   const pose=mode==='orbit'?[camera.az%tau,camera.el,magnification].map(value=>Math.round(value*1e6)):[];
   const q=new URLSearchParams({flight:[v.id,flags,...pose].join('.')});
   if(voyageStop>=0&&circuitStart)q.set('start',circuitStart);
   if(originStudy)q.set('study',new URLSearchParams(location.search).get('study'));
   a.href=mission==='radar'?'read-fly-titan-radar.html?'+q+'#echo-path':'read-'+v.id+'.html?'+q+'#'+mission;
 }
 function resumeEncounter(q){
   const id=worlds[active].id;
   if(!encounters.has(id)||location.hash!=='#'+id||q.getAll('orbit').length!==1)return;
   const view=encounterView(q.get('orbit'),id);
   if(!view||view.crescent!==inCrescent||view.voyage!==(voyageStop>=0))return;
   speed=view.speed;
   if(view.pose){
     camera.az=view.az;camera.el=view.el;magnification=view.zoom;fill=view.fill;
     place();
   }
   update();
 }
 function studyDisc(a,light){
   const cos=Math.cos(light*PI/180);
   const curve=light===90?'L12 22':'A'+Math.abs(10*cos).toFixed(3)+' 10 0 0 '+(cos>0?1:0)+' 12 22';
   a.querySelector('path').setAttribute('d','M12 2'+curve+'A10 10 0 0 1 12 2Z');
 }
 function lightLink(v){
   const a=$('study-current'),label=a.querySelector('span'),same=originStudy?.body.id===v.id;
   // Match the ideal sphere's phase, independent of zoom, rings and fill.
   // The study has its own map orientation. Explicit study returns take priority.
   const crescent=!same&&inCrescent&&mode==='orbit';
   const still=location.protocol==='file:'||navigator.connection?.saveData;
   const angle=crescent?Math.round(Math.acos(clamp(-dot(forward(camera.az,camera.el),v.sun),-1,1))*180/PI):46;
   const carry=crescent&&!still&&angle>90&&angle<=145;
   a.href=same?originStudy.href:studyHome+'?world='+v.id+'&light='+(carry?angle:46)+'#sky-orbits';
   label.textContent=same?'Return to light study · '+originStudy.light+'°'+(originStudy.close?' · 2×':''):'Move the light';
   a.setAttribute('aria-label',same?$('study-return').getAttribute('aria-label'):'Move the light on '+v.name);
   a.toggleAttribute('data-phase',carry);
   if(carry){
     const disc=a.querySelector('.phase-disc');
     const lit=Math.round(50*(1+cos(angle*PI/180)));
     studyDisc(disc,angle);
     label.textContent='Move the light · '+lit+'% lit';
     a.setAttribute('aria-label','Move the light on '+lightName()+', model disc about '+lit+' percent lit');
   }else if(crescent&&still){
     label.textContent='View still portrait';
     a.setAttribute('aria-label','View still portrait of '+lightName()+' with fixed lighting');
   }
   a.hidden=false;
 }
 const homeOf=i=>worlds[i].host??i;
 let local=false,orbiting=false,track=planets,selection='',framing=0;
 let moonDrop=0,portraitDrop=0,portraitRadius=0,voyageRadius=0;
 const phaseJump=$('phase-jump');
 function lightName(){return worlds[active].id==='moon'?'the Moon':worlds[active].name}
 function phaseState(){
   if(!phaseJump)return;
   phaseJump.disabled=mode!=='orbit';
   // Name the next action. Current lighting and fill stay in the flight hint.
   const action=inCrescent?'Daylight':'Crescent';
   const label=phaseJump.querySelector('span');
   if(label.textContent!==action)label.textContent=action;
   phaseJump.toggleAttribute('data-daylight',inCrescent);
   phaseJump.setAttribute('aria-label',action+' view of '+lightName());
   phaseJump.title=inCrescent?'Return to daylight':'Show a simulated crescent';
 }
 if(phaseJump)phaseJump.onclick=()=>{
   if(mode!=='orbit')return;
   reset(active,!inCrescent);
   if(!inCrescent)$('announce').textContent='Daylight view of '+lightName();
 };
 let projected=[],originX=0,originY=0,tap=null,canReturn=false;
 function views(i){
   if(i>=8)return [i,homeOf(i)];
   return [i];
 }
 function menu(){
   const home=worlds[homeOf(active)],s=local?home.id:'solar';
   if(s===selection)return;
   selection=s;
   track=local?[home.i,...home.children]:planets;
   $('cockpit').classList.toggle('local',local);
   $('strip').classList.toggle('local',local);
   $('strip').style.setProperty('--n',track.length);
   $('strip').setAttribute('aria-label',local?home.name+' and selected moons':'Planets in order from the Sun');
   $('strip').replaceChildren(...track.map(i=>tiles[i]));
   queuePortraits();
 }
 const points=new Map(),held=new Set();
 let dragging=false;
 const camera={p:[0,0,0],az:0,el:0};
 let w=0,h=0,dpr,fov,focal,skyDraw,scene,lastSky=[],request=0,last=0;
 let fill=false,night=false;
 let active=5,speed=1,magnification=1,mode='orbit',leg=null,remaining=0,dwell=0,paused='';
 const routeNames=['io','europa','enceladus','titan'];
 const moonSheet=$('voyage-art')?.content;
 const stops=$('moonvoyage-stops');
 let voyage=[],voyageTabs=[],circuitStart='',voyageStop=-1;
 const voyagePanel=$('moonvoyage'), voyageLaunch=$('moonvoyage-start');
 const voyageNext=$('moonvoyage-next'), voyageSkip=$('moonvoyage-skip');
 const voyageResume=$('moonvoyage-resume');
 function orderVoyage(first){
   if(!routeNames.includes(first))first='';
   if(circuitStart===first&&voyage.length)return;
   circuitStart=first;
   const i=Math.max(0,routeNames.indexOf(first));
   const order=routeNames.slice(i).concat(routeNames.slice(0,i));
   voyage=order.map(id=>worlds.findIndex(world=>world.id===id));
   voyageTabs=voyage.map((index,stop)=>{
     const tab=document.createElement('button');
     tab.type='button';
     tab.textContent=worlds[index].name;
     tab.style.setProperty('--voyage-tone',tint[index]);
     const icon=moonSheet?.querySelector('svg[data-body="'+worlds[index].id+'"]');
     if(icon)tab.prepend(icon.cloneNode(true));
     tab.onclick=()=>flyVoyage(stop);
     return tab;
   });
   stops.replaceChildren(...voyageTabs);
 }
 // The route is an itinerary, never a claim that every stop was visited.
 const recapButton=$('voyage-recap'),recap=$('recap'),recapRoute=$('recap-route');
 function setRecap(first){
   const i=routeNames.indexOf(first);
   recapButton.hidden=i<0;
   if(i<0)return;
   for(const id of routeNames.slice(i).concat(routeNames.slice(0,i))){
     const link=$('recap-'+id);
     if(!link.querySelector('svg')){
       const art=moonSheet?.querySelector('svg[data-body="'+id+'"]')?.cloneNode(true);
       if(art){
         // The same artwork remains in the flight tabs. Isolate local paint IDs.
         for(const item of art.querySelectorAll('[id]'))item.id='log-'+item.id;
         for(const item of art.querySelectorAll('[fill],[stroke],[clip-path]')){
           for(const key of ['fill','stroke','clip-path']){
             const v=item.getAttribute(key);
             if(v?.startsWith('url(#'))item.setAttribute(key,v.replace('url(#','url(#log-'));
           }
         }
         link.prepend(art);
       }
     }
     recapRoute.append(link);
   }
 }
 function finishVoyage(){
   const first=worlds[voyage[0]].id;
   endVoyage(true);
   setRecap(first);
   try{history.replaceState({...history.state,recapFirst:first},'')}catch{}
   $('announce').textContent='Flight ended at '+worlds[active].name+'. Open Recap for the four moon stories.';
 }
 recapButton.onclick=()=>panel('recap');
 recap.addEventListener('close',()=>{
   if(document.activeElement===document.body&&!document.querySelector('dialog[open]'))
     recapButton.focus({preventScroll:true});
 });
 function showVoyage(stop){
   if(!recapButton.hidden||history.state?.recapFirst){
     setRecap(null);
     const state={...history.state};delete state.recapFirst;
     try{history.replaceState(state,'')}catch{}
   }
   voyageStop=stop;
   stops.setAttribute('aria-label','Voyage stops, '+(stop+1)+' of '+voyage.length);
   const index=voyage[stop], world=worlds[index];
   voyageTabs.forEach((tab,i)=>{
     if(i===stop)tab.setAttribute('aria-current','step');
     else tab.removeAttribute('aria-current');
   });
   $('moonvoyage-feature').textContent=world.feature;
   $('moonvoyage-caption').textContent=world.caption;
   $('moonvoyage-source').href=world.source;
   for(const [id,link] of voyageLinks)link.hidden=id!==world.id;
   $('voyage-name').hidden=world.id==='titan'||voyageLinks.has(world.id);
   $('voyage-radar').hidden=world.id!=='titan';
   voyageNext.textContent=stop+1<voyage.length?'Next: '+worlds[voyage[stop+1]].name+' →':'Finish voyage';
   voyagePanel.hidden=false;
   $('cockpit').classList.add('moonvoyage-active');
 }
 function flyVoyage(stop){
   showVoyage(stop);
   local=true;
   depart(voyage[stop]);saveCircuitView();
 }
 function hideVoyage(){
   voyageStop=-1;
   voyagePanel.hidden=true;
   voyageResume.hidden=true;
   $('cockpit').classList.remove('moonvoyage-active');
   queuePortraits();
 }
 function endVoyage(focus=false){
   if(voyageStop<0)return;
   hideVoyage();
   if(mode==='fly'||mode==='pause')reset();
   else route();
   if(focus)voyageLaunch.focus({preventScroll:true});
 }
 voyageLaunch.onclick=()=>{orderVoyage('');flyVoyage(0);voyageNext.focus({preventScroll:true})};
 voyageNext.onclick=event=>{
   if(voyageStop+1>=voyage.length){finishVoyage();return}
   const next=voyageStop+1;
   flyVoyage(next);
   // After a tap, the previous stop’s last line can leave the next heading
   // above the panel. Keep keyboard focus on Next for sequential travel.
   if(!event.detail||!matchMedia('(orientation:portrait) and (max-width:779px)').matches)return;
   requestAnimationFrame(()=>{
     if(voyageStop!==next)return;
     const pane=$('solar-controls');
     if(pane.scrollHeight<=pane.clientHeight+1)return;
     const start=$('moonvoyage-feature').getBoundingClientRect().top;
     pane.scrollTop+=start-pane.getBoundingClientRect().top-12;
   });
 };
 voyageSkip.onclick=()=>{reset();saveCircuitView();voyageNext.focus({preventScroll:true})};
 voyageResume.onclick=()=>{if(voyageStop>=0&&mode==='pause')fly()};
 $('moonvoyage-exit').onclick=()=>endVoyage(true);
 const voyageLinks=new Map();
 for(const [id,mission] of encounters){
   const link=$('voyage-'+mission);
   if(!link)continue;
   voyageLinks.set(id,link);
   const refresh=()=>{if(worlds[active].id===id)encounterLink(worlds[active],link)};
   for(const name of ['focus','pointerdown','contextmenu'])link.addEventListener(name,refresh);
   link.addEventListener('click',e=>{
     refresh();
     if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.button)return;
     const value=new URL(link.href).searchParams.get('flight');
     try{history.replaceState({...history.state,encounterReturn:{value,keyboard:!e.detail}},'')}catch{}
   });
 }
 addEventListener('pageshow',e=>{
   const saved=history.state?.encounterReturn||history.state?.galileoReturn;
   if(!saved)return;
   const state={...history.state};delete state.galileoReturn;delete state.encounterReturn;
   try{history.replaceState(state,'')}catch{}
   const id=worlds[active].id,link=voyageLinks.get(id);
   if(!link||link.hidden||voyagePanel.hidden||document.querySelector('dialog[open]')||!encounterView(saved.value,id))return;
   if(!e.persisted)resumeEncounter(new URLSearchParams({orbit:saved.value}));
   if(saved.keyboard)link.focus({preventScroll:true});
 });
 // History created by the earlier Titan reader.
 addEventListener('pageshow',e=>{
   if(!history.state?.radarReturn)return;
   const state={...history.state};delete state.radarReturn;
   try{history.replaceState(state,'')}catch{}
   if(!e.persisted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return;
   const link=$('voyage-radar');
   if(!link.hidden&&!voyagePanel.hidden&&!document.querySelector('dialog[open]'))link.focus();
 });
 // The two-world route is an invitation, consumed by the first departure.
 // A hash alone, another tour or a saved study always keeps its own controls.
 let boarding=null,flown=null;
 function directRoute(params,from){
   if(from<0||!params.has('leg')||[...params].length!==1)return null;
   const parts=params.get('leg').split('.');
   if(parts.length!==2||parts[0]!==worlds[from].id)return null;
   const to=worlds.findIndex(w=>w.id===parts[1]);
   return to<0||to===from?null:{from,to};
 }
 // The boarding invitation is consumed at departure. Keep the two endpoints
 // on this history entry only, so Back can restore them without relaunching.
 function pairedComparison(){
   const link=$('compare'),here=worlds[active],pair=boarding||flown;
   link.toggleAttribute('data-pair',!!pair);
   if(!pair){
     link.href='compare.html?a='+here.id+studyFragment;
     link.setAttribute('aria-label','Compare the size of '+here.name);
     link.removeAttribute('title');
     return;
   }
   const a=worlds[pair.from],b=worlds[pair.to];
   const label=w=>w.id==='moon'?'the Moon':w.name;
   const pending=boarding?'#depart='+a.id+'.'+b.id:'';
   link.href='compare.html?a='+a.id+'&b='+b.id+'&from='+here.id+pending;
   link.title='Compare the sizes of '+label(a)+' and '+label(b);
   link.setAttribute('aria-label',link.title);
 }
 $('compare').addEventListener('click',e=>{
   if(!(boarding||flown)||e.defaultPrevented||e.detail||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
   try{history.replaceState({...history.state,compareReturn:e.currentTarget.getAttribute('href')},'')}catch{}
 });
 addEventListener('pageshow',e=>{
   const saved=history.state?.compareReturn;
   if(!saved)return;
   const state={...history.state};delete state.compareReturn;
   try{history.replaceState(state,'')}catch{}
   if(!e.persisted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return;
   const link=$('compare');
   if(saved===link.getAttribute('href')&&document.activeElement===document.body&&link.offsetWidth)
     link.focus({preventScroll:true});
 });
 const hashIndex=()=>worlds.findIndex(v=>'#'+v.id===location.hash);
 const tiles=worlds.map((v,i)=>{
   const a=document.createElement('button');a.dataset.id=v.id;
   a.type='button';a.setAttribute('aria-label','Fly to '+v.name);a.title=v.name;
   a.style.setProperty('--tone',tint[i]);a.style.setProperty('--size',([9,14,15,12,25,19,17,16][i]??Math.round(10+worlds[i].r/worlds[homeOf(i)].r*33))+'px');
   a.innerHTML='<span class="icon" aria-hidden="true"><i></i></span><span>'+v.name+'</span>';
   a.onclick=()=>depart(i);return a;
 });
 // Flight buttons live for the life of the page, even when a different
 // family takes their place. Request only the final visible moon strip.
 const portraitRequests=new WeakSet();
 let portraitTimer;
 function queuePortraits(){
   clearTimeout(portraitTimer);
   if(!local||voyageStop>=0||navigator.connection?.saveData)return;
   portraitTimer=setTimeout(()=>{
     if(!local||voyageStop>=0||document.hidden||navigator.connection?.saveData||
        document.body.hasAttribute('data-solar-clear')||!$('strip').getClientRects().length)return;
     for(const i of track){
       const tile=tiles[i];
       if(portraitRequests.has(tile))continue;
       const disc=tile.querySelector('.icon i');
       const image=new Image(256,256);
       portraitRequests.add(tile);
       image.alt='';image.decoding='async';image.fetchPriority='low';
       image.onload=()=>disc.append(image);
       image.onerror=()=>portraitRequests.delete(tile);
       image.src='compass/discs/'+worlds[i].id+'.webp';
     }
   },120);
 }
 // Leaving a voyage or clear view can expose the same menu without
 // changing the active world. No request is needed while controls are hidden.
 addEventListener('pageshow',queuePortraits);
 document.addEventListener('visibilitychange',queuePortraits);
 // Keep tour timing independent of texture, viewport and camera updates.
 let dirty=true;
 const schedule=()=>{if(!request&&!document.hidden)request=requestAnimationFrame(frame)};
 const wake=()=>{dirty=true;schedule()};
 scene=window.createWorlds($('worlds'),data,wake);
 sky.addEventListener('webglcontextrestored',()=>{lastSky=[];wake()});
 space.dataset.renderer=scene.mode;
 let seed=451;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const stars=Array.from({length:3200},()=>[rand()*220,rand()*220,rand()*220,rand()]);
 const belt=Array.from({length:2100},()=>{
   const t=rand()*tau,r=474+rand()*76;
   return [r*sin(t),(rand()-.5)*(rand()*25+5),r*cos(t),rand()**4];
 });
 const wrap=x=>x-220*Math.floor(x/220+.5);
 // A veil of camera bloom behind the sunlit edge. No extra texture, timer or draw loop.
 function spill(b){
   if(!b||b.r<26||b.fade<=0||b.r>Math.max(w,h)*1.2)return;
   const [sx,sy]=b.sun;
   const power=clamp(hypot(sx,sy)*1.5,0,1)*clamp((b.r-26)/48,0,1)*b.fade;
   if(power<.02)return;
   const r=b.r,angle=atan2(-sy,sx),color=tint[b.i];
   g.save();g.translate(b.x,b.y);g.rotate(angle);
   g.globalCompositeOperation='lighter';
   const gradient=g.createRadialGradient(r*.34,0,r*.42,r*.34,0,r*1.57);
   gradient.addColorStop(0,color);
   gradient.addColorStop(.32,color+'70');
   gradient.addColorStop(.61,color+'19');
   gradient.addColorStop(1,color+'00');
   g.fillStyle=gradient;g.globalAlpha=power*(b.i>=8?.28:.49);
   g.fillRect(-r*1.24,-r*1.58,3.2*r,3.16*r);
   g.restore();
 }
 function draw(moved=0){
   if(!w||!h)return;
   const {p,az,el}=camera,front=forward(az,el),right=forward(az+PI/2,0),up=cross(front,right);
   const view=v=>[dot(v,right),dot(v,up),dot(v,front)];
   if(skyDraw&&(az!==lastSky[0]||el!==lastSky[1])){
     skyDraw(az,el,fov);lastSky=[az,el];
   }
   g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
   const phase=leg?clamp(leg.elapsed/leg.duration,0,1):1;
   const reveal=smooth(clamp(phase/.2,0,1));
   const shift=framing*(leg?leg.offset+(1-leg.offset)*reveal:clamp(2-magnification,0,1));
   const midX=w*(.5-(w<h?.12:.055)*shift),midY=h*.5+moonDrop*shift+portraitDrop*(1-framing);
   // A low-key hint only while facing the night side in a stationary orbit.
   const dark=mode==='orbit'&&dot(front,worlds[active].sun)>.23;
   if(night!==dark){night=dark;hint()}
   const bodies=[],restricted=local||active>=8;
   // Keep the departing moon and its host in the same 3D projection.
   // Both textures already belong to the flight's working set.
   const home=homeOf(active),departing=leg?homeOf(leg.prev):-1;
   for(const planet of worlds){
     if(planet.i>=8&&planet.i!==active&&planet.i!==leg?.prev)continue;
     if(restricted&&homeOf(planet.i)!==home&&homeOf(planet.i)!==departing)continue;
     const delta=plus(planet.position,p,-1),body=view(delta).map(v=>v/planet.r);
     if(body[2]<.025)continue;
     const r=focal/body[2];
     const x=midX+body[0]*r,y=midY-body[1]*r;
     const fade=clamp((hypot(...body)-1.02)*2.7,0,1);
     bodies.push({fill:leg?leg.lit===planet.i:fill&&planet.i===active,i:planet.i,x,y,r,body,sun:view(planet.sun),pole:view(planet.pole),zero:view(planet.zero),fade,orbit:planet.az-az});
   }
   bodies.sort((a,b)=>b.body[2]*radius[b.i]-a.body[2]*radius[a.i]);
   // Fade distant scenery around the focal world. The compressed route
   // otherwise places unrelated planets against its limb in portrait.
   const focus=bodies.find(o=>o.i===active);
   const isolate=!local&&active<8&&focus?
     smooth(clamp((focus.r/Math.min(w,h)-.065)/.11,0,1))*
     smooth(clamp(1-hypot(focus.x-midX,focus.y-midY)/Math.min(w,h)*1.7,0,1)):0;
   for(const body of bodies){
     let visibility=1;
     if(isolate&&body.i!==active&&body.i<8&&body.body[2]*radius[body.i]>focus.body[2]*radius[active])
       visibility=1-isolate;
     if(leg){
       const previousMoon=body.i>=8&&body.i===leg.prev&&body.i!==active;
       if(previousMoon||(restricted&&homeOf(body.i)!==home)){
         // Let the camera carry the old system out of frame. A close
         // moon-to-moon pass can keep the starting moon in sight longer.
         const leave=leg.nearby?(phase-.62)/.32:(phase-.16)/.26;
         visibility=1-smooth(clamp(leave,0,1));
       }
       if(reveal<1){
         const initial=leg.visible.get(body.i)??0;
         visibility=initial+(visibility-initial)*reveal;
       }
     }
     body.fade*=visibility;
     if(body.fade>0)spill(body);
   }
   projected=bodies;originX=midX;originY=midY;
   const host=bodies.find(b=>b.i===homeOf(active));
   const visible=active>=8&&mode==='orbit'&&!!host&&host.x>0&&host.x<w&&host.y>0&&host.y<h&&
     hypot(host.x-midX,host.y-midY)>focal/distance(active)*radius[active];
   if(visible!==canReturn){canReturn=visible;hint()}
   const sun=view(p.map(v=>-v));
   if(sun[2]>15){
     const r=Math.max(2,19*focal/sun[2]),x=midX+sun[0]*focal/sun[2],y=midY-sun[1]*focal/sun[2];
     const fire=g.createRadialGradient(x,y,0,x,y,r*7);
     for(const [offset,c] of [[0,'#ffffff'],[.1,'#fff2bf'],[.142,'#ffd176'],[.149,'#ffb14dc9'],[.22,'#ff8c3566'],[.55,'#ff733018'],[1,'#ef5d1600']])fire.addColorStop(offset,c);
     g.fillStyle=fire;g.fillRect(x-7*r,y-7*r,r*14,r*14);
   }
   for(const a of belt){
     const X=a[0]-p[0],Y=a[1]-p[1],Z=a[2]-p[2];
     const z=X*front[0]+Y*front[1]+Z*front[2];if(z<3)continue;
     const x=X*right[0]+Z*right[2],y=X*up[0]+Y*up[1]+Z*up[2];
     const u=midX+x*focal/z,v=midY-y*focal/z;
     if(u<0||u>w||v<0||v>h)continue;
     const sz=clamp((.07+.32*a[3])*focal/z,.5,7);
     g.globalAlpha=clamp(.11+a[3]*.61,0,1);g.fillStyle='#ffd2a2';g.fillRect(u,v,sz,sz*.73);
   }
   if(moved>.001&&!motion.matches){
     g.lineWidth=1;g.strokeStyle='#dceeff';
     for(const a of stars){
       const X=wrap(a[0]-p[0]),Y=wrap(a[1]-p[1]),Z=wrap(a[2]-p[2]),z=X*front[0]+Y*front[1]+Z*front[2];
       if(z<2||z>107)continue;
       const u=(X*right[0]+Z*right[2])*focal/z,v=-(X*up[0]+Y*up[1]+Z*up[2])*focal/z;
       if(u< -midX||u>w-midX||v< -midY||v>h-midY)continue;
       const tail=clamp(moved/z,0,.16);
       g.globalAlpha=clamp((108-hypot(X,Y,Z))*.05,0,1)*a[3]*.83*Math.min(1,moved*3);
       g.beginPath();g.moveTo(midX+u,midY+v);g.lineTo(midX+u*(1-tail),midY+v*(1-tail));g.stroke();
     }
   }
   // The Canvas fallback draws the full map in strips. Use its fast filter
   // while turning, then redraw the final pose at full quality.
   const turning=scene.mode==='canvas'&&(orbiting||held.size>0||dragging);
   g.globalAlpha=1;scene.draw(bodies,w,h,dpr,focal,midX,midY,mode==='fly'||turning);
   const state=views(active).every(i=>scene.loaded(i))?'ready':views(active).some(i=>scene.failed(i))?'unavailable':'loading';
   if(space.dataset.surface!==state){space.dataset.surface=state;hint()}
 }
 // On short portrait stages keep Saturn's limb and rings below the title.
 // Move the starting camera around the moon, preserving its size and the
 // common projection used for light, occultation and tapping the planet.
 let compactRings=0;
 function approach(v){
   if(!compactRings||voyageStop>=0||(v.id!=='enceladus'&&v.id!=='mimas'))return v;
   return {az:v.az-.04*compactRings,el:v.el+(v.id==='enceladus'?.17:.055)*compactRings};
 }
 function size(){
   w=space.clientWidth;h=space.clientHeight;
   if(!w||!h)return;
   // Keep the 1× moon clear of the pilot controls. Measure on resize only.
   const pilotTop=$('pilot').offsetTop;
   // Reserve room for the full title and pilot. Keep the moon/host composition separate.
   portraitRadius=portraitDrop=0;
   if(w<780&&matchMedia('(orientation:portrait)').matches){
     if(!pilotTop)portraitRadius=Math.min(w*.433,h*.42);
     else{
       const head=parseFloat(getComputedStyle(document.querySelector('header')).paddingTop)||0;
       const top=head+(innerHeight<=630?95:innerHeight<=710?127:159);
       const usable=pilotTop-top;
       portraitRadius=Math.max(48,Math.min(w*.414,usable*.452));
       portraitDrop=clamp((top+pilotTop-h)*.5,0,h*.14);
     }
   }
   // Large text can make the guided stage wider than tall on a portrait
   // phone. Fit the orbit between its heading and pilot controls in that case.
   voyageRadius=0;
   if(voyageStop>=0&&pilotTop&&portraitRadius&&w>=h){
     const heading=space.querySelector('.heading');
     const room=pilotTop-heading.offsetTop-heading.offsetHeight;
     voyageRadius=Math.max(36,Math.min(h*.18,(room-20)/2));
   }
   const preferred=h*(w<h?(h<510?.135:.143):.09);
   moonDrop=pilotTop?clamp(pilotTop-8-h*.5-discRadius(8),0,preferred):0;
   // Reframe only a resting default view. Preserve custom orbits and zoom.
   const v=worlds[active],prior=approach(v);
   compactRings=portraitRadius&&pilotTop&&w<h?clamp((600-h)/96,0,1):0;
   if(mode==='orbit'&&!orbiting&&magnification===1&&camera.az===prior.az&&camera.el===prior.el){
     const next=approach(v);
     camera.az=next.az;camera.el=next.el;
   }
   dpr=Math.min(3,devicePixelRatio||1,4096/Math.max(w,h));
   for(const c of [dust,sky]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
   fov=w<h?1.02:.96;focal=h/(2*Math.tan(fov/2));lastSky=[];
   if(mode==='orbit')place();
   wake();
 }
 function discRadius(i){
   if(voyageStop>=0&&i>=8&&voyageRadius)return voyageRadius;
   if(portraitRadius&&i<8){
     if(i===5)return Math.min(w*.199,portraitRadius*.79);
     if(i===6)return Math.min(w*.217,portraitRadius*.417);
     return portraitRadius;
   }
   if(i<8&&i!==5&&i!==6&&w>h&&innerHeight<600&&portraitRadius===0)
     return Math.min(w*.315,h*.285);
   const width=Math.min(w,h*(w<h?.73:.94));
   const frac=i>=8?(w<h?(h<510?.216:.238):.218):i===5?.199:i===6?(w<h?.168:.193):(w<h&&h<540?.305:.334);
   return width*frac;
 }
 function distance(i){
   return radius[i]*hypot(1,focal/(discRadius(i)*magnification));
 }
 function place(){
   camera.p=plus(worlds[active].position,forward(camera.az,camera.el),-distance(active));
 }
 function hint(){
   const assist=mode==='orbit'&&(fill||night&&!orbiting&&!canReturn);
   const visible=assist&&!views(active).some(i=>scene.failed(i));
   const choosing=local&&active<8&&mode==='orbit'&&!orbiting&&!assist&&!scene.failed(active);
   $('hint').toggleAttribute('data-choose',choosing);
   $('hint').toggleAttribute('data-light',visible);
   $('how').toggleAttribute('data-light',visible);
   if(visible){
     $('hint').textContent=fill?'Simulated fill light · Reset to clear':inCrescent?'Simulated crescent · ? for fill light':'In shadow · Tap ? for fill light';
     return;
   }
   if(choosing){
     const options=worlds[active].children;
     const only=options.length===1?worlds[options[0]]:null;
     $('hint').textContent=only?'Choose '+(only.id==='moon'?'the Moon':only.name)+' for a closer look':'Choose a moon to visit';
     return;
   }
   $('hint').textContent=views(active).some(i=>scene.failed(i))?'Full detail unavailable · Guide still works':orbiting?'Orbiting '+worlds[active].name+' · Drag to take control':mode==='fly'?'Flying to '+worlds[active].name:mode==='cruise'?'Drag to steer · Tap Stop to brake':mode==='pause'?'Flight paused':mode==='drift'?'Tap a planet to return to orbit':mode==='hold'?'Tour continues shortly':voyageStop<0&&canReturn&&active>=8?'Drag to orbit · Tap '+worlds[homeOf(active)].name+(canFlyHome()?' to visit':' to return'):matchMedia('(pointer:fine)').matches?'Drag to orbit · Scroll to zoom':'Drag to orbit · Pinch to zoom';
 }
 function displayOrbit(){
   $('orbit').setAttribute('aria-pressed',String(orbiting));
   $('orbit').lastElementChild.textContent=motion.matches?'Turn':orbiting?'Stop':'Orbit';
   $('orbit').setAttribute('aria-label',(motion.matches?'Turn around ':orbiting?'Stop orbiting ':'Orbit ')+worlds[active].name);
 }
 function circle(){
   leaveCrescent();
   if(mode!=='orbit')reset();
   if(motion.matches){rotate(PI/6,0);return}
   orbiting=!orbiting;last=0;update();
 }
 function chooseSystem(event){
   const parent=homeOf(active),host=worlds[parent];
   if(!host.children.length)return;
   endVoyage();
   if(active!==parent){
     // The destination button and a tap on the planet both leave this moon.
     local=false;
     depart(parent);
     return;
   }
   // Browsing destinations is separate from departing. Keep the current
   // orbit, lighting, magnification and any deliberately planned leg.
   local=!local;
   // Finish only a leg already in progress. A solar tour must never continue
   // using the new list of moons (or the reverse).
   remaining=0;
   if(mode==='hold'||(mode==='pause'&&paused==='hold')){mode='orbit';dwell=0}
   update();
   $('announce').textContent=local?host.name+' moon destinations. Choose a moon.':'Planet list. '+host.name+' selected.';
   if(local&&event?.detail===0)tiles[host.children[0]].focus({preventScroll:true});
 }
 // One optional trip home. Keep the ordinary tour independent.
 const homeButton=$('return-leg');
 function canFlyHome(){
   return !!flown&&!flown.returned&&flown.to===active&&mode==='orbit'&&
     !boarding&&!originStudy&&voyageStop<0&&recapButton.hidden;
 }
 function returnControl(){
   if(!homeButton)return;
   const visible=canFlyHome();
   homeButton.hidden=!visible;
   homeButton.parentElement.classList.toggle('with-return',visible);
   if(!visible)return;
   const w=worlds[flown.from],label=w.id==='moon'?'the Moon':w.name;
   if(homeButton.dataset.origin===w.id)return;
   homeButton.dataset.origin=w.id;
   homeButton.querySelector('b').textContent=label;
   homeButton.setAttribute('aria-label','Fly back to '+label);
   const icon=homeButton.querySelector('i');
   icon.style.setProperty('--home-tone',tint[flown.from]);
   icon.replaceChildren();
   if(!navigator.connection?.saveData){
     const img=document.createElement('img');
     img.alt='';img.width=24;img.height=24;img.decoding='async';
     img.onerror=()=>img.remove();
     img.src='compass/discs/'+w.id+'.webp';
     icon.append(img);
   }
 }
 if(homeButton)homeButton.onclick=()=>{
   if(!canFlyHome())return;
   const i=flown.from;
   flown={from:active,to:i,returned:true};
   local=i>=8;
   if(document.activeElement===homeButton)$('tour').focus({preventScroll:true});
   depart(i);
 };
 function update(){
   if(mode!=='orbit')fill=false;
   $('cockpit').toggleAttribute('data-moon-pick',local&&active<8);
   menu();displayOrbit();phaseState();returnControl();
   if(voyageStop>=0){
     const link=voyageLinks.get(worlds[active].id);
     if(link&&!link.hidden)encounterLink(worlds[active],link);
     const isPaused=mode==='pause',arriving=mode==='fly'||isPaused;
     const focused=document.activeElement;
     if((!arriving&&focused===voyageSkip)||(!isPaused&&focused===voyageResume)){
       voyageNext.focus({preventScroll:true});
     }
     voyageSkip.disabled=!arriving;
     voyageResume.hidden=!isPaused;
   }
   const v=worlds[active],home=worlds[homeOf(active)],moving=mode==='fly'||mode==='hold',moon=active>=8;
   $('target').textContent=v.name;
   $('kind').textContent=moon?v.feature:v.kind+' · '+v.au+' AU from the Sun';
   $('status').textContent=(mode==='cruise'||mode==='drift'?'Free flight':local?(moon?'Moon of '+home.name:home.name+' system'):remaining?'Solar tour':'Solar System')+(local?'':'  /  '+String(active+1).padStart(2,'0'));
   if(leg&&(mode==='fly'||mode==='pause')){
     // The starting world can still occupy the frame on departure.
     $('status').textContent='Destination';
     if(leg.prev!==active){
       const start=worlds[leg.prev];
       $('kind').textContent='From '+(start.id==='moon'?'the Moon':start.name);
     }
   }
   $('moons').hidden=!home.children.length;
   const system=$('moons'),destination='To '+home.name;
   system.classList.toggle('to-host',moon);
   system.lastElementChild.textContent=moon?destination:local?'Planets':'Moons';
   system.setAttribute('aria-label',moon?destination+' from '+(v.id==='moon'?'the Moon':v.name):
     local?'Planets · Show all eight planets':'Moons · Choose a moon of '+home.name);
   $('startLabel').textContent=mode==='pause'?'Resume':moving?'Pause':motion.matches?(local?'Next stop':'Next planet'):local?'Moon tour':'Tour all eight';
   $('play').hidden=!!boarding&&mode==='orbit';
   if(boarding&&mode==='orbit'){
     const target=worlds[boarding.to],name=target.id==='moon'?'the Moon':target.name;
     $('startLabel').textContent='To '+name;
     $('tour').setAttribute('aria-label','To '+name+' from '+(v.id==='moon'?'the Moon':v.name));
   }else $('tour').removeAttribute('aria-label');
   $('play').textContent=moving?'Ⅱ':'▶';
   $('cruise').lastElementChild.textContent=mode==='cruise'?'Stop':motion.matches?'Step':'Cruise';
   $('cruise').setAttribute('aria-pressed',mode==='cruise');
   $('progress').hidden=!(mode==='pause'||moving);
   $('speed').textContent=speed+'×';$('speed').setAttribute('aria-label','Flight speed '+speed+' times. Change speed');
   space.classList.toggle('close-view',magnification>1.001);
   $('minus').disabled=magnification<=.52;
   $('plus').disabled=magnification>=2.75;
   tiles.forEach((b,i)=>{if(i===active)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
   hint();wake();
 }
 function setTarget(i,crescent=false){
   fill=false;active=i;magnification=1;orbiting=false;
   space.dataset.surface='loading';
   inCrescent=crescent;
   route();
 }
 function route(){
   const url=new URL(location.href);
   if(boarding&&(active!==boarding.from||inCrescent||voyageStop>=0))boarding=null;
   if(flown&&(active!==flown.to||voyageStop>=0||originStudy))flown=null;
   pairedComparison();
   if(!boarding&&url.searchParams.has('leg'))url.searchParams.delete('leg');
   // Consume a replay snapshot only on arrival. Later world changes must not revive it.
   if(/^(?:io|europa|enceladus|titan)\./.test(url.searchParams.get('orbit')))url.searchParams.delete('orbit');
   if(voyageStop<0&&url.searchParams.get('voyage')==='moons')url.searchParams.delete('voyage');
   if(voyageStop>=0&&circuitStart)url.searchParams.set('start',circuitStart);
   else url.searchParams.delete('start');
   if(inCrescent)url.searchParams.set('view','crescent');
   else if(url.searchParams.get('view')==='crescent')url.searchParams.delete('view');
   url.hash=worlds[active].id;
   const previous=history.state;
   const voyageWorld=voyageStop<0?undefined:worlds[voyage[voyageStop]].id;
   const state={...previous};
   if(voyageWorld===undefined)delete state.voyageWorld;
   else state.voyageWorld=voyageWorld;
   if(flown)state.flownPair=worlds[flown.from].id+'.'+worlds[flown.to].id;
   else delete state.flownPair;
   if(flown?.returned)state.returnedPair=state.flownPair;
   else delete state.returnedPair;
   delete state.fileOrbit;
   delete state.circuitView;
   if(url.href!==location.href||state.flownPair!==previous?.flownPair||state.returnedPair!==previous?.returnedPair||voyageWorld!==previous?.voyageWorld||previous?.fileOrbit||previous?.circuitView){
     try{history.replaceState(Object.keys(state).length?state:null,'',url)}catch{
       // Some file viewers accept a fragment and entry state but reject query changes.
       // Ending a voyage or rotating out of crescent light may leave the hash unchanged.
       if(location.protocol==='file:'&&url.search!==location.search){
         state.fileOrbit={voyage:voyageStop>=0,start:url.searchParams.get('start')||'',crescent:inCrescent};
       }
       const next=Object.keys(state).length?state:null;
       try{
         if(location.hash===url.hash)history.replaceState(next,'');
         else history.replaceState(next,'',url.hash);
       }catch{}
     }
   }
 }
 function leaveCrescent(){
   if(!inCrescent)return;
   inCrescent=false;phaseState();route();hint();
 }
 function reset(i=active,crescent=false){
   setTarget(i,crescent);mode='orbit';leg=null;remaining=0;dwell=0;
   const start=approach(worlds[i]);
   camera.az=start.az;camera.el=start.el;framing=i>=8?1:0;
   if(crescent){
     // Measured against the existing illustrative sunlight, including a moon's host.
     const sun=worlds[i].sun;
     // Match the selected study's ideal phase, not its crop or terrain.
     // Sun vectors are horizontal. cos(phase) = cos(offset) × cos(elevation).
     const angle=originStudy?.body.id===worlds[i].id&&originStudy.light>90&&
       /^https?:$/.test(location.protocol)?originStudy.light:0;
     let offset=2.03;
     camera.el=.53;
     if(angle){
       const phase=angle*PI/180;
       // Keep the bright limb upper left as in the study, limiting the pole tilt.
       // Give Saturn's rings a clear opening even in the thinnest crescent.
       camera.el=worlds[i].id==='saturn'?-.58:-Math.min(.6,atan2(.544*sin(phase),-cos(phase)));
       offset=-Math.acos(clamp(cos(phase)/cos(camera.el),-1,1));
     }
     camera.az=atan2(-sun[0],-sun[2])+offset;
     magnification=(i===5||i===6) ? .8 : i>=8 ? 1.27 : 1.12;
     $('announce').textContent=worlds[i].name+' in simulated crescent light'+(angle?' at a phase angle of '+angle+' degrees':'')+'. Reset for the starting view.';
   }
   scene.keep(views(i));place();update();
 }
 function depart(i,count=0){
   // A planned leg can start from the main button, the world strip or the planet itself.
   if(boarding?.to===i&&mode==='orbit'&&!count&&voyageStop<0){
     flown=boarding;boarding=null;
   }
   if(motion.matches){reset(i);$('announce').textContent='Viewing '+data[i].name;return}
   const prev=active,offset=clamp(2-magnification,0,1),lit=fill?prev:-1;
   const visible=new Map(projected.map(b=>[b.i,b.fade]));
   if(!projected.length)for(const id of views(prev))visible.set(id,1);
   setTarget(i);
   if(i===prev&&mode==='orbit'&&!count){reset(i);return}
   const v=worlds[i],travel=hypot(...plus(v.position,camera.p,-1));
   remaining=count;mode='fly';dwell=0;
   scene.keep([...new Set([...views(prev),...views(i)])]);
   const nearby=homeOf(prev)===homeOf(i);
   leg={from:camera.p.slice(),az:camera.az,el:camera.el,framing,prev,nearby,visible,offset,lit,
     duration:nearby?3.25:clamp(2.35+travel/235,3.1,5.4),elapsed:0,lift:clamp(.14*travel,26,148)};
   $('progress').firstElementChild.style.transform='scaleX(0)';
   update();$('announce').textContent='Flying to '+v.name;
 }
 function nextStop(){
   return track[(track.indexOf(active)+1)%track.length];
 }
 function advanceLeg(dt){
   leg.elapsed+=dt;
   // Ease the initial climb and final descent without changing the path,
   // elapsed-time indicator or the timing of nearby flights.
   const v=worlds[active],phase=clamp(leg.elapsed/leg.duration,0,1);
   const t=leg.nearby?phase:smooth(phase),s=smooth(t);
   framing=leg.framing*(1-s)+(active>=8?s:0);
   const end=approach(v);
   const theta=end.az+(leg.nearby?.38:.83)*(1-s),el=end.el+.19*sin(t*PI);
   const to=plus(v.position,forward(theta,el),-distance(active));
   camera.p=leg.from.map((x,j)=>x+(to[j]-x)*s);
   if(leg.nearby){
     // Bend the route out around the planet. Keep the destination in view
     // during the approach instead of snapping immediately to the new heading.
     const host=worlds[homeOf(active)],arc=sin(PI*s);
     const offset=plus(camera.p,host.position,-1);
     const span=Math.max(hypot(...offset),host.r*(host.i===5||host.i===6?2.65:1.22));
     camera.p=plus(host.position,unit(offset),span+arc*host.r*.86);
     camera.p[1]+=arc*host.r*.46;
   }else camera.p[1]+=leg.lift*sin(t*PI);
   const [az,pitch]=angles(plus(v.position,camera.p,-1)),q=smooth(Math.min(1,t*(leg.nearby?1.68:3.25)));
   camera.az=leg.az+atan2(sin(az-leg.az),cos(az-leg.az))*q;camera.el=leg.el+(pitch-leg.el)*q;
   $('progress').firstElementChild.style.transform='scaleX('+phase+')';
   if(phase<1)return;
   camera.az=end.az;camera.el=end.el;place();leg=null;
   mode=remaining>1?'hold':'orbit';dwell=2.85;
   if(mode==='orbit')remaining=0;
   scene.keep([...new Set([...views(active),...(mode==='hold'?views(nextStop()):[])])]);
   $('announce').textContent='Arrived at '+v.name;update();saveCircuitView();
 }
 function fly(){
   if(mode==='fly'||mode==='hold'){brake();return}
   if(mode==='pause'){mode=paused;last=0;update();return}
   if(boarding&&mode==='orbit'){
     const i=boarding.to;
     local=i>=8;
     depart(i);return;
   }
   if(motion.matches){reset(nextStop());return}
   // From the host, visit each moon once and finish at the host.
   const tour=local&&active<8?[...track.slice(1),track[0]]:track;
   depart(tour[0],tour.length);scene.prepareTour(tour);
 }
 function brake(){
   points.clear();held.clear();orbiting=false;dragging=false;tap=null;
   if(mode==='fly'||mode==='hold'){paused=mode;mode='pause'}
   else if(mode==='cruise')mode='drift';
   update();
 }
 function takeOver(){
   if(mode==='hold'||(mode==='pause'&&paused==='hold'))mode='orbit';
   if(mode==='fly'||mode==='pause')mode='drift';
   remaining=0;leg=null;
 }
 function zoom(f){
   if(mode!=='orbit')reset();
   magnification=clamp(magnification*f,.52,2.75);
   place();update();
 }
 function rotate(dx,dy){
   leaveCrescent();
   if(orbiting){orbiting=false;update()}
   if(mode!=='orbit'&&mode!=='cruise'&&mode!=='drift'){takeOver();update()}
   camera.az+=dx;camera.el=clamp(camera.el+dy,-1.45,1.45);
   if(mode==='orbit')place();
   wake();
 }
 function steer(step){
   if(step>4){
     const n=Math.ceil(step/4);
     for(let j=0;j<n;j++)if(steer(step/n)===false)return false;
     return true;
   }
   const p=plus(camera.p,forward(camera.az,camera.el),step);
   // A grazing path cannot enter a solid world. The pilot can always turn away.
   for(const v of worlds){
     if(v.i>=8&&v.i!==active)continue;
     if(local&&homeOf(v.i)!==homeOf(active))continue;
     const offset=plus(p,v.position,-1),min=v.r*1.35;
     if(hypot(...offset)<min){camera.p=plus(v.position,unit(offset),min);mode='drift';update();$('hint').textContent='Closest approach · Turn to fly past';return false}
   }
   camera.p=p;
 }
 function cruise(){
   if(boarding||flown){boarding=flown=null;route()}
   leaveCrescent();
   orbiting=false;
   if(mode==='cruise'){brake();return}
   // Leave an orbit on a grazing course so the pilot has a clear path past the limb.
   if(mode==='orbit'){
     const d=distance(active);
     camera.az+=Math.asin(clamp(radius[active]*1.85/d,0,.91));
   }
   takeOver();mode=motion.matches?'drift':'cruise';
   if(motion.matches)steer(speed*cruiseRate()/4);
   update();
 }
 function cruiseRate(){
   // Small moons pass the camera far faster than planets at a fixed speed.
   // Ease the pilot away from the limb, then accelerate into open space.
   if(!local)return 28;
   const target=worlds[active];
   return Math.min(28,Math.max(target.r*.86,hypot(...plus(camera.p,target.position,-1))*.21));
 }
 // Apply the actual cockpit dimensions before the first paint. The moon
 // strip can change the viewport before ResizeObserver delivers its first size.
 let firstFrame=true;
 function frame(now){
   if(firstFrame){
     firstFrame=false;
     if(w!==space.clientWidth||h!==space.clientHeight)size();
   }
   request=0;
   const repaint=dirty;dirty=false;
   const dt=last?clamp((now-last)*.001,0,.055):0;last=now;
   const prev=camera.p;
   if(mode==='hold'){
     dwell-=dt;
     if(dwell<=0)depart(nextStop(),remaining-1);
     else if(!repaint&&!orbiting&&!held.size){schedule();return}
   }
   if(orbiting){
     camera.az+=dt*.25*speed;
     place();
   }
   if(mode==='fly')advanceLeg(dt*Math.sqrt(speed));
   if(mode==='cruise')steer(dt*cruiseRate()*speed);
   if(held.size)rotate(dt*(held.has('ArrowRight')-held.has('ArrowLeft')),dt*(held.has('ArrowUp')-held.has('ArrowDown')));
   draw(mode==='orbit'?0:hypot(...plus(prev,camera.p,-1)));
   if(orbiting||mode==='fly'||mode==='hold'||mode==='cruise'||held.size)schedule();else last=0;
 }
 function separation(){const [a,b]=points.values();return Math.max(1,hypot(a.x-b.x,a.y-b.y))}
 // Trace a tap through the same off-centre lens as the renderer. Resolve the
 // nearest visible disc first so a foreground moon never activates its planet.
 function hitsParent(e){
   if(!local||active<8||mode!=='orbit')return false;
   const box=space.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
   const ray=unit([x-originX,originY-y,focal]);
   let nearest=Infinity,hit=-1;
   for(const b of projected){
     if(b.fade<=0)continue;
     const d=dot(ray,b.body),miss=plus(b.body,ray,-d);
     const stretch=b.i===9?1.32:b.i===10?1.22:1;
     const edge=dot(miss,miss)+(stretch*stretch-1)*dot(miss,b.pole)**2;
     const inDisc=scene.mode==='canvas'?hypot(x-b.x,(y-b.y)*stretch)<=b.r:edge<=1&&d>0;
     const depth=(d-Math.sqrt(Math.max(0,1-edge)))*radius[b.i];
     if(inDisc&&depth<nearest){nearest=depth;hit=b.i}
   }
   return hit===homeOf(active);
 }
 space.onpointerdown=e=>{
   if(e.button||e.target.closest('button')||points.size>1)return;
   tap=points.size===0&&hitsParent(e)?e:null;
   space.setPointerCapture(e.pointerId);points.set(e.pointerId,e);
 };
 space.onpointermove=e=>{
   const p=points.get(e.pointerId);if(!p)return;
   if(tap&&hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<7)return;
   tap=null;
   dragging=scene.mode==='canvas';
   const d=points.size===2?separation():0;
   points.set(e.pointerId,e);
   if(d)zoom(separation()/d);
   else rotate((p.clientX-e.clientX)*2.9/Math.min(w,h),(e.clientY-p.clientY)*2.4/Math.min(w,h));
 };
 function releasePoint(e){
   if(!points.delete(e.pointerId))return;
   tap=null;
   if(dragging){dragging=false;wake()}
 }
 space.onpointerup=e=>{
   const go=tap&&tap.pointerId===e.pointerId&&hypot(e.clientX-tap.clientX,e.clientY-tap.clientY)<7&&hitsParent(e);
   releasePoint(e);
   if(go)chooseSystem();
 };
 space.onlostpointercapture=space.onpointercancel=releasePoint;
 space.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-120,120)*.003))}},{passive:false});
 $('orbit').onclick=circle;$('moons').onclick=chooseSystem;
 $('center').onclick=()=>reset();$('tour').onclick=fly;$('cruise').onclick=cruise;
 $('speed').onclick=()=>{speed=speed===1?3:speed===3?6:1;update()};
 $('plus').onclick=()=>zoom(1.3);$('minus').onclick=()=>zoom(1/1.3);
 // Chromium may clear focus while restoring the previous entry after popstate.
 $('manual').addEventListener('close',()=>{
   if(document.activeElement===document.body&&!document.querySelector('dialog[open]'))
     $('how').focus({preventScroll:true});
 });
 $('fill').onclick=()=>{
   if(mode!=='orbit')return;
   fill=!fill;lightControl();hint();wake();
   $('announce').textContent=fill?'Simulated fill light on':'Fill light off';
   history.back();
 };
 let pendingCrescent=false,inCrescent=false;
 $('crescent').onclick=()=>{
   if(mode!=='orbit'||history.state?.orbitPanel!=='manual')return;
   pendingCrescent=true;
   history.back();
 };
 function lightControl(){
   $('phase-control').hidden=mode!=='orbit';
   const title=lightName();
   $('crescent').querySelector('span').textContent=inCrescent?'Return to daylight':'See the crescent';
   $('crescent').querySelector('use')?.setAttribute('href',inCrescent?'#flight-to-daylight':'#flight-to-crescent');
   $('phase-note').textContent=inCrescent?'Reset the camera and turn off fill light.':'See sunlight trace the edge of '+title+' from a new angle. This view is simulated.';
   $('lighting').hidden=mode!=='orbit';
   $('fill').setAttribute('aria-pressed',String(fill));
   $('fill').querySelector('b').textContent=fill?'On':'Off';
 }
 // Restore a search or article from the same Library. Always build the
 // destination here, using only the fixed catalogue and a bounded query.
 function articleForFlight(here,previous){
   if(!previous||here.search||!/^https?:$/.test(here.protocol))return null;
   const world=/^#([a-z]+)$/.exec(here.hash)?.[1];
   if(!world)return null;
   let source;
   try{source=new URL(previous)}catch{return null}
   if(source.origin!==here.origin||source.username||source.password||source.hash)return null;
   const direct=source.pathname===new URL('library.html',here.href).pathname;
   const id=direct?world:/^read-([a-z0-9-]+)\.html$/.exec(source.pathname.split('/').pop())?.[1];
   if(!id||id.length>96)return null;
   const file='read-'+id+'.html';
   if(!direct&&source.pathname!==new URL(file,here.href).pathname)return null;
   const topics={"jupiter":{"assist":"Voyager’s Jupiter flyby","field-juno-long-orbit":"Juno trajectory redesign","field-juno-vault":"Juno electronics vault","near-jupiter-stratosphere-rhythm":"The slow rhythm above Jupiter’s equator","path-galileo-umbrella":"Galileo antenna","sol-comet-bruises":"Shoemaker–Levy 9","sol-dust-rings":"Jupiter’s rings","sol-jupiter-dilute":"Jupiter’s interior","sol-polar-pentagon":"Jovian polar cyclones","sol-red-spot-depth":"Great Red Spot","terrain-jupiter-fading-belt":"Jupiter’s faded South Equatorial Belt","terrain-jupiter-great-blue-spot":"Jupiter’s Great Blue Spot","terrain-jupiter-great-cold-spot":"Jupiter’s Great Cold Spot","terrain-jupiter-upper-jet":"A fast current over Jupiter’s equator","world-jupiter-equator-ammonia":"Ammonia under Jupiter’s equator","world-jupiter-xray-pulse":"Jupiter’s pulsing X-ray aurora"},"earth":{"aurora":"The northern lights","field-apollo-upright":"Apollo 11 flotation","field-dragon-hoist":"Crew Dragon recovery","field-loftid-opening":"LOFTID inflatable shield","field-nisar-reflector":"NISAR radar reflector","field-orbit-weathering":"Long Duration Exposure Facility","field-orion-skip":"Artemis I Orion","field-shuttle-turning-final":"Space Shuttle approach","field-soyuz-final-metres":"Soyuz descent module","field-vostok-two-landings":"Vostok 1","near-agulhas-rings":"Agulhas rings off southern Africa","near-antarctic-hidden-lakes":"Antarctica’s lakes beneath the ice","near-australian-smoke-vortex":"The fire smoke that kept climbing","near-bardarbunga-caldera":"Bárðarbunga’s distant eruption","near-february-drag":"The storm that thickened near-Earth air","near-forbush-shadows":"A temporary shadow in cosmic rays","near-fundy-resonance":"The Bay of Fundy’s amplified tide","near-greenland-dark-ice":"Life in Greenland’s dark ice","near-harvey-rain-towers":"The tall storms inside Hurricane Harvey","near-oco2-breathing-season":"The seasonal fall of atmospheric carbon dioxide","near-quebec-1989":"The magnetic storm of March 1989","near-san-joaquin-compaction":"The sinking floor of the San Joaquin Valley","near-ship-no2-trails":"Invisible exhaust lines over the sea","near-smap-rain-memory":"The marks rain leaves in soil","near-south-atlantic-weak-field":"A weak patch in Earth’s magnetic shield","path-gp-b-guide":"Gravity Probe B","sol-water-gravity":"Earth’s water","world-antarctic-meteorites":"Antarctica’s meteorite traps","world-aral-shore":"The Aral Sea shoreline","world-cloud-radiation":"Clouds in Earth’s energy budget","world-columbia-front":"Columbia Glacier’s retreat","world-earthquake-clock":"Earthquakes and Earth’s rotation","world-freeboard":"The hidden thickness of sea ice","world-ozone-spring":"Antarctica’s spring ozone hole","world-pacific-tsunami":"A tsunami in open ocean","world-plankton-colours":"Signs of plankton in ocean colour","world-tonga-vapour":"Tonga’s stratospheric water","world-transatlantic-dust":"Dust between the Sahara and Amazon"},"saturn":{"field-cassini-corridor":"Cassini’s Grand Finale","near-dione-hidden-mass":"The ice shell that might float on Dione","near-saturn-string-pearls":"Saturn’s infrared string of pearls","sol-iapetus-ice":"Iapetus’s two faces","sol-ring-infall":"Saturn’s ring rain","sol-saturn-hexagon":"Saturn’s hexagon","sol-saturn-storm":"Saturn’s great storm","terrain-iapetus-equatorial-ridge":"The wall around Iapetus","terrain-janus-epimetheus-swap":"Janus and Epimetheus trade places","terrain-phoebe-composition":"Ice beneath Phoebe’s dark surface","terrain-saturn-b-ring-spokes":"Saturn’s elusive ring spokes","terrain-saturn-polar-heat":"Heat in Saturn’s upper air","terrain-saturn-straight-field":"Saturn’s nearly upright magnetic field","terrain-tethys-red-arcs":"The faint arcs on Tethys","world-b-ring-shadow-peaks":"Peaks at the edge of the B ring","world-daphnis-keeler-waves":"Daphnis and the Keeler Gap","world-dione-fractures":"Dione’s bright cliff terrain","world-hyperion-porosity":"Saturn’s spongy moon","world-pan-waist":"Pan’s equatorial ridge","world-saturn-propellers":"Moonlets in Saturn’s rings"},"mars":{"field-curiosity-wheel-load":"Curiosity wheel wear","field-mars-command-pause":"Mars conjunction","field-moxie-output":"Perseverance MOXIE","fly-chemcam-first-zap":"Curiosity ChemCam","fly-insight-mole":"InSight","fly-jezero-map":"Perseverance","fly-mars-hover":"Ingenuity","near-aeolis-inverted-rivers":"Rivers that now stand above the plain","near-black-beauty-zircon":"The ancient wet clue in Black Beauty","near-gale-daily-pressure":"The daily pulse of air pressure on Mars","near-home-plate-silica":"The bright soil beside Spirit’s track","near-homestake-vein":"Opportunity’s pale Homestake vein","near-jezero-dust-whirl":"The dust devil that crossed Perseverance","near-mars-basal-echo":"Radar reflections under Mars’s south pole","near-mars-seasonal-streaks":"Mars’s recurring dark streaks","near-martian-twilight-clouds":"Clouds that shine after a Martian sunset","near-yellowknife-lake":"A quieter lake at Yellowknife Bay","path-beagle-last-panel":"Beagle 2","path-drill-feed":"Curiosity drill","path-lost-impulse":"Mars Climate Orbiter","path-pathfinder-bounces":"Mars Pathfinder","path-purgatory-slip":"Opportunity","path-roubion-tube":"Perseverance Roubion","path-surveyors-brake":"Mars Global Surveyor","quest-insight-parachute":"InSight descent","sol-jezero-flood":"Mars river deltas","sol-mars-dust":"Martian dust storms","sol-marsquake-path":"Martian seismology","terrain-bagnold-large-ripples":"Mars’s middle-sized sand ripples","terrain-gale-methane-disagreement":"Mars’s hard-to-find methane","terrain-gale-repeated-drying":"Repeated drying at Gale crater","terrain-mars-magnetic-bands":"Magnetic bands in Mars’s ancient crust","terrain-mars-north-spirals":"Spiral troughs in Mars’s north polar ice","terrain-mars-south-dry-ice":"The buried dry ice at Mars’s south pole","terrain-mawrth-clay-stack":"The clay layers of Mawrth Vallis","terrain-nili-carbonates":"Carbonate around Nili Fossae","terrain-noctis-mineral-pockets":"Water-altered pockets in Noctis Labyrinthus","terrain-olympus-aureole":"Olympus Mons and its broken skirt","world-mars-proton-aurora":"Mars’s daylight aurora","world-martian-blueberries":"Opportunity’s Martian blueberries","world-martian-spiders":"Spiders carved into the Martian pole","world-medusae-echoes":"What lies under Medusae Fossae?","world-valles-landslides":"Mars’s canyon-floor landslides"},"moon":{"field-free-return-loop":"Apollo 13 trajectory","field-lugre-fix":"LuGRE","field-lunar-crosslink":"CAPSTONE and LRO","field-moon-dust-lift":"Electrodynamic Dust Shield","field-moonless-window":"Moonrise","field-queqiao-high-route":"Queqiao","fly-eagle-alarm":"Apollo 11","fly-folded-rover":"Lunar Roving Vehicle","fly-lunar-x":"Lunar terminator","fly-sealed-core":"Apollo 17 core","near-apollo-melt-inclusions":"Water sealed in lunar crystals","near-clavius-sunlit-water":"Molecular water near Clavius","path-ascent-camera":"Apollo 17","path-capstone-detour":"CAPSTONE","path-earthrise-window":"Apollo 8","path-grail-separation":"GRAIL Ebb and Flow","path-lunar-thumper":"Apollo 14","path-lunar-ultraviolet":"Apollo 16","path-snoopy-radar":"Apollo 10","path-surveyor-highland":"Surveyor 7","path-surveyors-neighbour":"Apollo 12","sol-lunar-impact":"Lunar cold traps","sol-lunar-mascon":"Lunar gravity","terrain-aristarchus-mantle":"Ash on the Aristarchus Plateau","terrain-compton-belkovich":"Heat beneath Compton–Belkovich","terrain-hadley-lava":"Hadley Rille’s exposed walls","terrain-ina-young-or-old":"Ina’s irregular lava terrain","terrain-lunar-cold-spots":"Cold halos around lunar craters","terrain-lunar-glass-water":"Water inside lunar impact glass","terrain-orientale-rings":"Orientale’s concentric mountains","terrain-schrodinger-canyons":"The canyons outside Schrödinger","terrain-shorty-orange-glass":"Orange soil at Shorty crater","terrain-tycho-melt":"Tycho’s impact melt","world-earthshine-crescent":"Moonlight   /   Two paths","world-farside-basalt":"Lava on the Moon’s far side","world-lunar-scarps":"Faults on a shrinking Moon","world-reiner-gamma":"Reiner Gamma’s bright markings","world-tranquillitatis-pit":"Shade in the Sea of Tranquillity"},"mercury":{"fly-bepi-brake":"BepiColombo","sol-mercury-core":"Mercury’s core","sol-mercury-day":"Mercury’s solar day","sol-mercury-hollows":"Mercury’s hollows","terrain-mercury-electron-showers":"Electron showers on Mercury","terrain-mercury-ghost-rims":"Ghost craters in Mercury’s north","terrain-mercury-magnesium-province":"Mercury’s magnesium-rich province","terrain-nathair-facula":"Mercury’s Nathair Facula","terrain-pantheon-fossae":"The spokes inside Caloris","world-caloris-antipode":"The far side of the Caloris impact","world-mercury-carbon":"Dark carbon on Mercury","world-mercury-field-offset":"Mercury’s shifted magnetic field","world-mercury-scarps":"Mercury’s young cliffs","world-mercury-tail":"Mercury’s sodium tail"},"titan":{"fly-titan-radar":"Cassini radar on Titan","fly-titan-relay":"Huygens and the Titan relay","near-titan-detached-haze":"Titan’s floating high haze","near-titan-receding-orbit":"Titan moves outwards","near-titan-tide-delay":"Titan’s delayed tidal response","sol-titan-sand":"Titan’s dune seas","terrain-titan-cold-cloud":"Ice high above Titan’s winter pole","terrain-titan-magic-island":"A transient patch in Ligeia Mare","world-kraken-glint":"Sunlight on Titan’s Kraken Mare"},"enceladus":{"near-enceladus-ocean-phosphate":"Phosphate in Enceladus’s ice grains","near-enceladus-tidal-brightness":"The orbital rhythm of Enceladus’s plume","sol-enceladus-ring":"Enceladus and the E ring","terrain-enceladus-shell-rock":"Enceladus’s rocking ice shell"},"europa":{"near-europa-oxygen-flow":"Oxygen produced from Europa’s ice","near-europa-salt-colour":"The yellow mark on Europa’s ice","quest-clipper-dust":"Europa Clipper dust analyser","quest-clipper-gravity":"Europa Clipper gravity science","quest-clipper-magnetometer":"Europa Clipper magnetometer","quest-clipper-radar":"Europa Clipper radar","sol-europa-carbon":"Europa’s surface chemistry","terrain-europa-peroxide":"Peroxide in Europa’s irradiated ice","terrain-europa-ridge-pairs":"Europa’s double ridges","world-europa-transit-plume":"Europa’s possible water plumes"},"ganymede":{"near-ganymede-salt-patches":"Salt signatures on Ganymede’s sheltered ground","sol-ganymede-rocking":"Ganymede’s auroral ovals","terrain-uruk-sulcus":"Ganymede’s grooved Uruk Sulcus"},"neptune":{"near-neptune-cloud-cycle":"When Neptune’s high clouds faded","sol-neptune-arcs":"Neptune’s ring arcs","sol-neptune-shadows":"Neptune’s clouds","terrain-hippocamp-proteus":"Hippocamp’s crowded neighbourhood","terrain-neptune-southern-warmth":"Neptune’s sunlit south pole","terrain-neptune-true-colour":"Neptune’s calibrated visible colour","world-neptune-heat":"Neptune’s internal heat","world-neptune-infrared-clouds":"Neptune’s bright infrared clouds"},"uranus":{"near-uranus-august-storms":"Uranus’s unusually bright August storm","sol-uranus-polar-cap":"Uranus’s seasons","terrain-oberon-dark-craters":"Oberon’s dark crater floors","terrain-titania-messina-faults":"Titania’s Messina Chasmata","terrain-umbriel-wunda-ring":"A bright ring in Umbriel’s Wunda crater","terrain-uranus-auroral-clock":"An auroral clock for Uranus","terrain-uranus-corkscrew-field":"Uranus’s twisted magnetic tail","terrain-uranus-mab-ring":"The blue outer ring of Uranus","world-uranus-aurora":"Uranus’s infrared aurora","world-uranus-starlight-rings":"Uranus’s rings in starlight"},"venus":{"near-venus-cold-collar":"The cold collar around Venus’s pole","near-venus-heavy-hydrogen":"Venus’s heavy hydrogen","near-venus-moving-edge":"A sharp front in Venus’s deeper clouds","path-venera-colour":"Venera 13","sol-venus-vent":"A vent on Venus","terrain-maxwell-radar-line":"Maxwell Montes’ radar snow line","terrain-vega-deep-air":"Vega 2’s deep Venus profile","terrain-venus-corona-weight":"Gravity under a Venusian corona","terrain-venus-pancake-domes":"The flat volcanic domes of Venus","terrain-venus-sulphur-timing":"Sulphur dioxide over Venus’s clouds","world-venus-ion-tail":"Venus’s induced magnetic tail","world-venus-nightglow":"Venus’s infrared nightglow","world-venus-superrotation":"Venus’s racing atmosphere","world-venus-tessera":"Venus’s tessera terrain","world-venus-vortex":"Venus’s south polar vortex"},"io":{"path-voyager-navigation-plume":"Voyager optical navigation","sol-io-hotspots":"Io’s volcanoes","terrain-io-eclipse-air":"Io’s eclipse and the vanishing atmosphere","terrain-io-lake-margins":"The hot rims of Io’s lava lakes","world-io-orbital-clock":"The orbital timing that heats Io","world-io-radio-cone":"Io’s radio connection to Jupiter"},"callisto":{"sol-callisto-craters":"Callisto’s old terrain","terrain-callisto-carbon-air":"Callisto’s thin carbon dioxide atmosphere"},"triton":{"sol-triton-capture":"Triton’s orbit","terrain-triton-cantaloupe":"Triton’s cantaloupe landscape","world-triton-air-pressure":"Triton’s changing atmosphere"}};
   const title=topics[world]?.[id];
   const body=data.find(v=>v.id===world);
   const primary=id===world&&!!body;
   if(!primary&&typeof title!=='string')return null;
   const query=source.searchParams;
   if([...query.keys()].some(k=>k!=='q')||query.getAll('q').length>1)return null;
   const term=query.get('q')||'';
   if(term.length>100||/[\u0000-\u001f\u007f]/.test(term))return null;
   if(primary){
     if(!term.trim()||term.includes('\uFFFD')||/%(?![0-9a-f]{2})/i.test(source.search))return null;
     // Only a complete request for this world can lead back to a Library card.
     // Use the Flight catalogue to check satellite names against their own parent.
     if(direct){
       const name=term.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').replace(/[?!.]+$/,'').trim();
       let match=name===world;
       if(world==='moon')match ||= /^(?:the moon|earth's moon|(?:the )?moon of earth)$/.test(name);
       else if(!match&&body.parent){
         const text=name.replace(/[, ]+/g,' ').replace(/^(?:show me|explore|fly around) /,'').replace(/^the /,'');
         const parent=body.parent;
         const hosts=[parent,parent+"'s",parent+"'"];
         if(!parent.endsWith('s'))hosts.push(parent+'s');
         if(parent==='jupiter')hosts.push('galilean',...hosts.map(h=>h+' galilean'));
         match=hosts.some(h=>text===h+' moon '+world||text===world+' '+h+' moon')||
           ['moon of ','a moon of ','the moon of '].some(s=>text===world+' '+s+parent);
       }
       if(!match)return null;
     }
     const q='?q='+encodeURIComponent(term);
     return {world,primary:true,direct,href:file+q,results:'library.html'+q+'#chapters'};
   }
   return {world,title,href:file+(term?'?q='+encodeURIComponent(term):'')};
 }
 const articleOrigin=articleForFlight(location,document.referrer);
 // A family search can reopen the moon picker. It never supplies article context.
 function familyForFlight(here,previous){
   if(!previous||here.search||!/^https?:$/.test(here.protocol))return null;
   const moon=data.find(v=>v.parent&&'#'+v.id===here.hash);
   if(!moon)return null;
   let source;
   try{source=new URL(previous)}catch{return null}
   const library=new URL('library.html',here.href);
   if(source.origin!==library.origin||source.pathname!==library.pathname||
      source.username||source.password||source.hash||!/^\?q=[^&]+$/.test(source.search))return null;
   const term=source.searchParams.get('q');
   if(!term||term.length>100||/[\u0000-\u001f\u007f\uFFFD]/.test(term))return null;
   // Match only named moon groups offered by the Library, for this moon's parent.
   const text=term.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ')
     .replace(/[?!.]+$/,'').replace(/[, ]+/g,' ').replace(/^(?:show me|explore|fly around) /,'').replace(/^the /,'');
   const host=moon.parent;
   const forms=[host,host+"'s",host+"'"];
   if(!host.endsWith('s'))forms.push(host+'s');
   const paired=text==='moons of '+host||forms.some(word=>text===word+' moons');
   const galilean=host==='jupiter'&&/^(?:jupiter(?:'s|s)? )?(?:(?:four|4) )?galilean (?:moons|satellites)(?: of jupiter)?$/.test(text);
   if(!paired&&!galilean)return null;
   return {world:moon.id,label:host==='earth'?'Moon search':'Moons of '+data.find(v=>v.id===host).name,
     results:'library.html?q='+encodeURIComponent(term)+'#chapters'};
 }
 const familyOrigin=articleOrigin?null:familyForFlight(location,document.referrer);
 function readingLink(v,keepLight){
   // A search belongs to the originating world. Leave Flight and its shared URL clean.
   const back=$('results-return'),link=$('reading');
   const search=!keepLight&&articleOrigin?.primary&&articleOrigin.world===v.id;
   const family=!keepLight&&familyOrigin?.world===v.id?familyOrigin:null;
   const results=search?articleOrigin.results:family?.results;
   back.hidden=!results;
   if(results)back.href=results;
   else back.removeAttribute('href');
   back.querySelector('span').textContent=family?family.label:'Search results';
   if(family)back.setAttribute('aria-label','Back to search results · '+family.label);
   else back.removeAttribute('aria-label');
   link.href=search?articleOrigin.href:'read-'+v.id+'.html'+(keepLight?originStudy.reader:'');
   link.querySelector('span').textContent=search&&!articleOrigin.direct?'Back to article':'Read about '+(v.id==='moon'?'the Moon':v.name);
 }
 function showArticleReturn(id){
   const link=$('article-return');
   if(!link)return;
   const show=articleOrigin?.world===id&&!articleOrigin.primary;
   link.hidden=!show;
   if(show){
     link.href=articleOrigin.href;
     link.querySelector('strong').textContent=articleOrigin.title;
   }else{
     link.removeAttribute('href');
     link.querySelector('strong').textContent='';
   }
 }
 function nameInBar(){
   const dialog=$('record');
   if(!dialog.open)return;
   const label=$('class'),title=$('title');
   const clipped=title.getBoundingClientRect().top<dialog.querySelector('.bar').getBoundingClientRect().bottom-2;
   const text=clipped?title.textContent:label.dataset.full;
   if(label.textContent!==text)label.textContent=text;
 }
 $('record').addEventListener('scroll',nameInBar,{passive:true});
 addEventListener('resize',nameInBar);
 // Chapter starts from The Long Light. Load one still when the card comes into view.
 const chapters={"mercury":["Mercury against the Sun","#sun",0,"cinema/solar-small.jpg"],"venus":["Clouds over Venus","#venus",6,"cinema/stops/venus.jpg"],"earth":["Earth and the Nile","#earth",12,"cinema/stops/earth.jpg"],"mars":["Canyons of Mars","#mars",20,"cinema/stops/mars.jpg"],"jupiter":["Jupiter’s great storm","#jupiter",26,"cinema/stops/jupiter.jpg"],"saturn":["Saturn’s rings","#saturn",34,"cinema/stops/saturn.jpg"],"uranus":["The rings of Uranus","#uranus",44,"cinema/stops/uranus.jpg"],"neptune":["Clouds on Neptune","#neptune",50,"cinema/stops/neptune.jpg"]};
 const film=$('film');
 let posterWatch;
 function offerScene(v){
   posterWatch?.disconnect();
   const scene=chapters[v.id];
   const prior=film.querySelector('img');
   const images=scene&&!navigator.connection?.saveData;
   if(!images||prior?.getAttribute('src')!==scene[3])prior?.remove();
   film.hidden=!scene;
   if(!scene){
     film.removeAttribute('href');
     return;
   }
   const [label,fragment,seconds,poster]=scene;
   const study=originStudy&&chapters[originStudy.body.id]&&/^https?:$/.test(location.protocol)&&!navigator.connection?.saveData;
   film.href='solar.html'+(study?'?study='+encodeURIComponent(originStudy.token):'')+fragment;
   $('filmTitle').textContent=label;
   $('filmTime').dateTime='PT'+seconds+'S';
   $('filmTime').textContent='00:'+String(seconds).padStart(2,'0');
   if(!images||film.querySelector('img'))return;
   function showStill(){
     const img=document.createElement('img');
     img.alt='';img.decoding='async';
     img.addEventListener('error',()=>img.remove(),{once:true});
     img.src=poster;
     film.prepend(img);
   }
   if(!('IntersectionObserver' in window)){showStill();return}
   const observer=new IntersectionObserver(entries=>{
     if(posterWatch!==observer||!entries.some(entry=>entry.isIntersecting))return;
     observer.disconnect();
     if($('record').open&&!film.hidden)showStill();
   },{root:$('record'),rootMargin:'72px 0px'});
   posterWatch=observer;
   observer.observe(film);
 }
 // The record and its heading use the same rounded value, including tiny moons.
 // Match the Library's size comparisons. Flight's camera radii are compressed.
 const cue=$('diameter-cue'),pair=$('diameter-pair');
 const peers={earth:'moon',phobos:'deimos',deimos:'phobos',ganymede:'mercury',titan:'mercury',mercury:'ganymede'};
 function diameter(r){
   return (2*r).toLocaleString('en-GB',{maximumFractionDigits:r<50?1:0})+' km';
 }
 function sizePair(v){
   const id=peers[v.id]||(v.parent&&v.id!=='moon'?'moon':'earth');
   const other=worlds.find(w=>w.id===id),largest=Math.max(v.radius,other.radius);
   const value='≈ '+diameter(v.radius);
   $('quick-size').textContent=value;
   cue.setAttribute('aria-label','Mean diameter '+value+' · Compare '+v.name+' with '+other.name);
   cue.setAttribute('aria-expanded','false');
   pair.hidden=true;
   pair.querySelectorAll('div').forEach((cell,i)=>{
     const body=i?other:v;
     cell.style.setProperty('--ratio',body.radius/largest);
     cell.style.setProperty('--tone',tint[body.i]);
     cell.querySelector('strong').textContent=body.name;
     cell.querySelector('span').textContent=diameter(body.radius);
   });
 }
 cue.onclick=()=>{
   pair.hidden=!pair.hidden;
   cue.setAttribute('aria-expanded',String(!pair.hidden));
 };
 function recordHeading(v){
   sizePair(v);
   const title=$('title'),slot=$('record-disc');
   title.classList.toggle('long-name',v.name.length>=8);
   slot.style.setProperty('--glow',tint[v.i]);
   const src='compass/discs/'+v.id+'.webp';
   if(navigator.connection?.saveData){
     slot.replaceChildren();
     return;
   }
   if(slot.firstElementChild?.getAttribute('src')===src)return;
   const img=document.createElement('img');
   img.width=img.height=256;
   img.alt='';
   img.decoding='async';
   img.addEventListener('error',()=>img.remove(),{once:true});
   img.src=src;
   slot.replaceChildren(img);
 }
 function panel(id){
   brake();const el=$(id);
   if(id==='manual')lightControl();
   if(id==='record'){
     const v=worlds[active];
     const moon=active>=8,host=worlds[homeOf(active)];
     $('title').textContent=v.name;$('class').textContent=moon?'Moon of '+host.name:v.kind+' · 0'+(active+1)+' / 08';
     for(const k of ['feature','caption'])$(k).textContent=v[k];
     $('class').dataset.full=$('class').textContent;
     $('record-radar').hidden=v.id!=='titan';
     for(const link of el.querySelectorAll('.visit-links [data-planet]'))link.hidden=link.dataset.planet!==v.id;
     const keepLight=originStudy?.body.id===v.id&&/^https?:$/.test(location.protocol)&&!navigator.connection?.saveData;
     readingLink(v,keepLight);
     showArticleReturn(v.id);
     const days=moon?parseFloat(v.period):0;
     $('year').textContent=moon?(days<1?(days*24).toFixed(1)+' hours':Number(days.toPrecision(2))+' Earth days'):v.year;
     $('radius').textContent=v.radius.toLocaleString('en-GB',{maximumFractionDigits:v.radius<50?2:1})+' km';
     recordHeading(v);
     $('reference').textContent=moon?'Orbits':'Mean distance from Sun';
     $('duration').textContent=moon?'One orbit, approx.':'One orbit';
     $('au').textContent=moon?host.name:v.au+' AU';
     $('details').textContent=moon?'Distances and sizes are compressed for flight. The artwork, lighting and camera paths are illustrative. The orbital period describes the real moon.':'1 AU is the average Earth–Sun distance. The figures are rounded. The flight uses compressed distances and invented planet positions.';
     encounterLink(v);
     lightLink(v);
     $('atlas').href='worlds.html'+(originStudy?'?'+studyFragment.slice(1):'')+'#'+v.id;
     // A return from the Lab needs its link before syncPanel restores focus.
     $('atlas').dispatchEvent(new Event('flight-target'));
     $('source').href=v.source;$('radii').href=v.secondary;
     $('radii').textContent='JPL sizes ↗';$('periodLink').hidden=!moon;
     offerScene(v);
   }
   if(!history.state?.orbitPanel){
     const pose=mode==='orbit'?{world:worlds[active].id,az:camera.az,el:camera.el,zoom:magnification,fill}:null;
     history.pushState({...history.state,orbitPanel:id,pose},'');
   }
   el.showModal();el.scrollTop=0;el.querySelector('.close').focus({preventScroll:true});
 }
 $('explore').onclick=()=>panel('record');$('how').onclick=()=>panel('manual');
 for(const d of document.querySelectorAll('dialog')){
   d.querySelector('button').onclick=()=>history.back();
   d.oncancel=e=>{e.preventDefault();history.back()};
 }
 // The dialog already owns one history entry. Remember the link in that entry
 // so a freshly loaded flight page can return to the same part of the guide.
 for(const sheet of [$('record'),recap]){
   sheet.addEventListener('click',e=>{
     const link=e.target.closest('a[href]');
     if(!link?.id||history.state?.orbitPanel!==sheet.id||e.metaKey||e.ctrlKey||e.shiftKey)return;
     history.replaceState({...history.state,returnLink:link.id},'');
   });
   // A focused link can still be hidden underneath the sticky close bar.
   sheet.addEventListener('focusin',({target:link})=>{
     if(!link.matches('a[href]'))return;
     requestAnimationFrame(()=>{
       if(link!==document.activeElement||!link.matches(':focus-visible,[data-returned]'))return;
       const dialog=sheet,r=link.getBoundingClientRect();
       const bar=dialog.querySelector('.bar');
       const top=Math.max(dialog.getBoundingClientRect().top,bar.getBoundingClientRect().bottom)+6;
       const bottom=dialog.getBoundingClientRect().bottom-12;
       if(r.top<top)dialog.scrollTop+=Math.floor(r.top-top);
       else if(r.bottom>bottom)dialog.scrollTop+=Math.ceil(r.bottom-bottom);
     });
   });
 }
 function syncPanel(){
   const {orbitPanel:id,returnLink}=history.state||{};
   const open=document.querySelector('dialog[open]');
   if(id==='record'||id==='manual'||(id==='recap'&&!recapButton.hidden)){
     if(open?.id===id)return;
     panel(id);
     const link=returnLink&&$(returnLink);
     if(link&&link.matches('a[href]')&&link.closest('dialog')?.id===id&&link.getClientRects().length){
       link.setAttribute('data-returned','');
       link.addEventListener('blur',()=>link.removeAttribute('data-returned'),{once:true});
       link.focus();
     }
   }else if(open){
     open.close();
     if(pendingCrescent&&open.id==='manual'){
       pendingCrescent=false;
       reset(active,!inCrescent);
     }
     saveCircuitView();
     $(open.id==='recap'?'voyage-recap':open.id==='record'?'explore':'how').focus({preventScroll:true});
   }
 }
 addEventListener('popstate',syncPanel);
 addEventListener('pageshow',e=>{
   const {orbitPanel,pose}=history.state||{};
   if(!orbitPanel)return;
   if(!e.persisted&&mode==='orbit'&&pose?.world===worlds[active].id&&
      [pose.az,pose.el,pose.zoom].every(Number.isFinite)){
     // A source visit can evict this page. Restore the lighting with this orbit only.
     fill=pose.fill===true;
     magnification=clamp(pose.zoom,.52,2.75);
     camera.az=pose.az;camera.el=clamp(pose.el,-1.45,1.45);
     place();update();
   }
   syncPanel();
 });
 function restore(){
   const params=new URLSearchParams(location.search);
   const saved=location.protocol==='file:'?history.state?.fileOrbit:null;
   const linkedVoyage=saved?.voyage??(params.get('voyage')==='moons');
   const first=params.getAll('start').length===1&&params.getAll('voyage').length===1?params.get('start'):'';
   orderVoyage(linkedVoyage?(saved?saved.start:first):'');
   const hash=hashIndex();
   boarding=directRoute(params,hash);
   // A fresh destination URL has no previous leg. A history return may have
   // the exact ordered pair, even if the browser discarded the Flight page.
   flown=null;
   const prior=history.state?.flownPair;
   if(!boarding&&!linkedVoyage&&!originStudy&&typeof prior==='string'&&hash>=0){
     const from=worlds.findIndex(w=>w.id===prior.split('.')[0]);
     const pair=directRoute(new URLSearchParams({leg:prior}),from);
     if(pair?.to===hash){
       flown=pair;
       if(history.state?.returnedPair===prior)flown.returned=true;
     }
   }
   const i=linkedVoyage&&!voyage.includes(hash)?voyage[0]:hash;
   const stop=voyage.indexOf(i);
   // A linked voyage opts in explicitly. A plain moon URL needs this entry's saved stop.
   if(stop>=0&&(linkedVoyage||history.state?.voyageWorld===worlds[i].id))showVoyage(stop);
   else {hideVoyage();setRecap(history.state?.recapFirst)}
   local=i>=8;
   const crescent=i>=0&&(saved?.crescent??(params.get('view')==='crescent'));
   reset(i<0?5:i,crescent);
 }
 addEventListener('hashchange',restore);
 const viewButton=$('clear-view');
 function setClearView(active){
   document.body.toggleAttribute('data-solar-clear',active);
   if(!active)queuePortraits();
   viewButton.setAttribute('aria-expanded',String(!active));
   viewButton.lastElementChild.textContent=active?'Show controls':'Clear view';
   if(!window.ResizeObserver)size();
 }
 viewButton.onclick=()=>setClearView(!document.body.hasAttribute('data-solar-clear'));
 addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return;
   if(e.key.startsWith('Arrow')){
     e.preventDefault();
     if(!e.repeat)rotate(.13*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),.1*((e.key==='ArrowUp')-(e.key==='ArrowDown')));
     if(!motion.matches)held.add(e.key);wake();
   }else if(e.key==='Home'){e.preventDefault();reset()}
   else if(e.key==='+'||e.key==='=')zoom(1.2);
   else if(e.key==='-')zoom(1/1.2);
   else if(e.key==='Escape'){
     if(document.body.hasAttribute('data-solar-clear')){
       setClearView(false);
       viewButton.focus({preventScroll:true});
     }else if(voyageStop>=0){endVoyage(true)}
     else if(local&&active<8&&mode==='orbit'&&!orbiting){
       chooseSystem();
       $('moons').focus({preventScroll:true});
     }
     else brake();
   }
   else if(e.key===' '&&!e.repeat&&!e.target.closest('button,a')){e.preventDefault();if(['hold','fly','pause'].includes(mode))fly();else if(voyageStop<0)cruise()}
 });
 addEventListener('keyup',e=>{
   if(held.delete(e.key)&&!held.size&&scene.mode==='canvas')wake();
 });
 addEventListener('blur',brake);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(request);request=0;last=0;brake()}else wake()});
 motion.addEventListener('change',()=>{brake();if(motion.matches)reset()});
 const guideLink=document.activeElement?.closest('#fallback a,#fallback summary'),guideChoice=guideLink?.id;
 $('cockpit').hidden=false;$('fallback').hidden=true;$('how').hidden=false;
 viewButton.hidden=false;
 // WebKit can keep Tab on the body when a flight fragment points into the
 // hidden static guide. The working cockpit owns these routes from here.
 for(const link of document.querySelectorAll('#fallback nav a[id]'))link.removeAttribute('id');
 // This entry alone owns the last view. Changing stops still starts a fresh camera.
 function saveCircuitView(){
   if(!circuitStart||voyageStop<0||mode!=='orbit'||history.state?.voyageWorld!==worlds[active].id)return;
   const link=voyageLinks.get(worlds[active].id);
   if(!link||link.hidden)return;
   encounterLink(worlds[active],link);
   const value=new URL(link.href).searchParams.get('flight');
   if(history.state?.circuitView?.value===value&&history.state.circuitView.first===circuitStart)return;
   try{history.replaceState({...history.state,circuitView:{first:circuitStart,value}},'')}catch{}
 }
 // Save on the originating entry only. WebKit can expose the destination's
 // history state during pagehide, and Chrome can snapshot reloads before it.
 for(const id of ['plus','minus','speed','center','orbit'])$(id).addEventListener('click',saveCircuitView);
 addEventListener('keyup',event=>{if(event.key.startsWith('Arrow')||['+','=','-'].includes(event.key))saveCircuitView()});
 space.addEventListener('pointerup',()=>{if(!points.size)saveCircuitView()});
 let wheelTimer;
 space.addEventListener('wheel',()=>{
   if(!circuitStart||voyageStop<0)return;
   clearTimeout(wheelTimer);wheelTimer=setTimeout(saveCircuitView,150);
 },{passive:true});

 const arrival=new URLSearchParams(location.search);
 const lastView=history.state?.circuitView;
 size();restore();
 // A guide link can have focus while the deferred scripts are loading.
 if(guideLink)document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(()=>{
   if(history.state?.orbitPanel||(document.activeElement!==document.body&&document.activeElement!==guideLink)||document.querySelector('dialog[open]'))return;
   const tile=tiles.find(t=>t.dataset.id===guideChoice&&t.getClientRects().length);
   const control=guideLink.closest('details')?voyageLaunch:guideChoice===worlds[active].id?$('explore'):tile;
   (control?.getClientRects().length?control:space).focus({preventScroll:true});
 }),{once:true});

 if(circuitStart&&lastView?.first===circuitStart&&encounterView(lastView.value,worlds[active].id))
   resumeEncounter(new URLSearchParams({orbit:lastView.value}));
 else resumeEncounter(arrival);
 saveCircuitView();
 if(window.ResizeObserver)new ResizeObserver(size).observe(space);else addEventListener('resize',size);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
   try{skyDraw=window.makeSky(sky,true);lastSky=[];wake()}catch{sky.hidden=true}
 }));
})();
