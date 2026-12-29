(()=>{
 'use strict';
 // The page fixes the destination. No world, URL or markup comes from a query.
 if(!location.search)return;
 const pages=new Map([["read-sol-mercury-day.html",["mercury","Mercury"]],["read-world-venus-superrotation.html",["venus","Venus"]],["read-world-earthshine-crescent.html",["earth","Earth"]],["read-sol-marsquake-path.html",["mars","Mars"]],["read-world-jupiter-xray-pulse.html",["jupiter","Jupiter"]],["read-sol-saturn-hexagon.html",["saturn","Saturn"]],["read-world-uranus-starlight-rings.html",["uranus","Uranus"]],["read-near-neptune-cloud-cycle.html",["neptune","Neptune"]],["read-moon.html",["moon","The Moon"]],["read-phobos.html",["phobos","Phobos"]],["read-deimos.html",["deimos","Deimos"]],["read-io.html",["io","Io"]],["read-europa.html",["europa","Europa"]],["read-ganymede.html",["ganymede","Ganymede"]],["read-callisto.html",["callisto","Callisto"]],["read-titan.html",["titan","Titan"]],["read-enceladus.html",["enceladus","Enceladus"]],["read-mimas.html",["mimas","Mimas"]],["read-miranda.html",["miranda","Miranda"]],["read-ariel.html",["ariel","Ariel"]],["read-triton.html",["triton","Triton"]],["read-mercury.html",["mercury","Mercury"]],["read-venus.html",["venus","Venus"]],["read-earth.html",["earth","Earth"]],["read-mars.html",["mars","Mars"]],["read-jupiter.html",["jupiter","Jupiter"]],["read-saturn.html",["saturn","Saturn"]],["read-uranus.html",["uranus","Uranus"]],["read-neptune.html",["neptune","Neptune"]]]);
 const story=pages.get(location.pathname.split('/').pop());
 if(!story)return;
 const [world,label]=story;
 if(!/^https?:$/.test(location.protocol)||navigator.connection?.saveData||
    !window.URLSearchParams||!window.CSS?.supports('display','grid'))return;
 const q=new URLSearchParams(location.search);
 const angle=q.get('light'),detail=q.get('detail'),centre=q.get('centre');
 const integer=n=>n!==null&&Number.isInteger(Number(n))&&String(Number(n))===n;
 if(!integer(angle)||Number(angle)<0||Number(angle)>145)return;
 const keys=Array.from(q.keys()).length;
 const out=new URLSearchParams({world,light:angle});
 if(keys===3&&detail==='2'&&centre!==null){
   const offsets=centre.split(',');
   if(offsets.length!==2||!offsets.every(integer)||Math.hypot(...offsets.map(Number))>85)return;
   out.set('detail','2');out.set('centre',centre);
 }else if(keys!==1||detail!==null||centre!==null)return;
 const target='index.html?'+out+'#sky-orbits';
 const link=document.querySelector('a[href="index.html?world='+world+'&light=46#sky-orbits"]');
 if(link)link.setAttribute('href',target);
 const snapshot=world+'.'+angle+(detail?'.'+centre.replace(',','.'):'');
 // Carry this validated illustration into Flight only for the same world.
 // Mission resume links and the Earthshine article's trip to the Moon stay separate.
 const fly=document.querySelector(':is(.actions,.context) > a[href="planets.html#'+world+'"]:not([hidden])');
 if(fly&&!fly.closest('[hidden]')){
   fly.setAttribute('href','planets.html?study='+snapshot+'#'+world);
   // Compare strips the study from its share URL and keeps it for the flight back.
   const pair='compare.html?a='+world;
   const compare=document.querySelector('.actions > a[href="'+pair+'"]');
   if(compare&&!compare.closest('[hidden]'))compare.setAttribute('href',pair+'#study='+snapshot);
 }
 const entry=document.querySelector('body > header > a:first-child');
 if(!entry)return;
 const back=document.createElement('a');
 back.id='light-resume';
 back.href=target;
 back.setAttribute('aria-label','Resume light study on ' + label + ' at '+angle+' degrees'+(detail?', 2× detail':', full view'));
 const ratio=Math.cos(Number(angle)*Math.PI/180);
 const edge=Math.abs(ratio)<1e-5?'L12 22':'A'+(10*Math.abs(ratio)).toFixed(3)+' 10 0 0 '+(ratio>0?1:0)+' 12 22';
 back.innerHTML='<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#162937" stroke="#93b4ce"/><path fill="#ffe0ae"/></svg><strong>Resume<i> light</i></strong><span></span>';
 back.querySelector('path').setAttribute('d','M12 2'+edge+'A10 10 0 0 1 12 2Z');
 back.querySelector('span').textContent=angle+'° · '+(detail?'2×':'1×');
 entry.parentElement.classList.add('light-context');
 entry.after(back);
 // The itinerary starts here. Only the return trip uses the study lighting.
 const circuit='planets.html?voyage=moons&start='+world;
 const voyage=document.querySelector('a.passage[href="'+circuit+'#'+world+'"]');
 if(voyage){
   voyage.setAttribute('href',circuit+'&study='+snapshot+'#'+world);
   const cue=document.createElement('span'),reading=document.createElement('span');
   cue.id='passage-study';
   reading.textContent=back.querySelector('span').textContent;
   const caption=document.createElement('span'),when=document.createElement('span');
   when.className='after-flight';
   when.textContent=' after flight';
   caption.append('Light study',when);
   cue.append(back.querySelector('svg').cloneNode(true),caption,reading);
   voyage.append(cue);
   voyage.setAttribute('aria-describedby','passage-track passage-study');
 }
 // Keep the credit destination fixed by the reader. Its portrait still has
 // published lighting. The second line describes the separate light study.
 const atlas=document.querySelector('a[href="worlds.html#'+world+'"]');
 if(atlas&&!atlas.closest('[hidden]')){
   atlas.setAttribute('href','worlds.html?study='+snapshot+'#'+world);
   atlas.classList.add('atlas-return');
   const caption=document.createElement('span'),study=document.createElement('span');
   caption.append(...atlas.childNodes);
   study.className='atlas-light';
   study.append(back.querySelector('svg').cloneNode(true),'Light study · '+back.querySelector('span').textContent);
   atlas.append(caption,study);
 }
 // Some illustrated openers extend under a single-line header. At high text
 // sizes a wrapped navigation row must push the opener down instead.
 const header=entry.parentElement;
 const fit=()=>header.classList.toggle('light-wrap',header.offsetHeight>80);
 fit();
 if('ResizeObserver' in window)new ResizeObserver(fit).observe(header);
})();
