// The opening Earth keeps first priority. Only start a second renderer when this plate is visible.
(() => {
  'use strict';
  const root=document.getElementById('daybreak');
  if(!root||!window.URLSearchParams||!window.CSS?.supports('display','grid'))return;
  const section=root.closest('section'), get=id=>root.querySelector('#db-'+id);
  const range=get('phase'),canvas=get('canvas'),still=get('still'),notice=get('notice');
  const buttons=Array.from(root.querySelectorAll('[data-pick]'));
  const worlds=[["mercury","Mercury","4,879","solar.html#sun","Sun and Mercury","read-sol-mercury-day.html","Why does Mercury orbit twice between noons?"],["venus","Venus","12,104","solar.html#venus","Venus","read-world-venus-superrotation.html","How can clouds race around a slow-turning planet?"],["earth","Earth","12,742","solar.html#earth","Earth","read-world-earthshine-crescent.html","What lights the dark part of a crescent Moon?"],["mars","Mars","6,779","solar.html#mars","Mars","read-sol-marsquake-path.html","How can a distant marsquake probe the core?"],["jupiter","Jupiter","139,822","solar.html#jupiter","Jupiter","read-world-jupiter-xray-pulse.html","What made Jupiter’s X-ray aurora pulse in 2017?"],["saturn","Saturn","116,464","solar.html#saturn","Saturn","read-sol-saturn-hexagon.html","Why is there a hexagon at Saturn’s north pole?"],["uranus","Uranus","50,724","solar.html#uranus","Uranus","read-world-uranus-starlight-rings.html","How did a flickering star reveal Uranus’s rings?"],["neptune","Neptune","49,244","solar.html#neptune","Neptune","read-near-neptune-cloud-cycle.html","Why did many of Neptune’s bright clouds fade?"],["moon","The Moon","3,475","earth","Illustrated map","read-moon.html","How did Apollo mirrors measure the Moon’s retreat?"],["phobos","Phobos","22.2","mars","Spacecraft mosaic","read-phobos.html","Could Mars’s tides help explain the grooves on Phobos?"],["deimos","Deimos","12.4","mars","Artist’s model","read-deimos.html","Could one collision have smoothed the surface of Deimos?"],["io","Io","3,643","jupiter","Spacecraft mosaic","read-io.html","How did Juno test for a shallow magma ocean?"],["europa","Europa","3,122","jupiter","Spacecraft mosaic","read-europa.html","How did Galileo sense salty water beneath Europa’s ice?"],["ganymede","Ganymede","5,262","jupiter","Spacecraft mosaic","read-ganymede.html","What might power Ganymede’s own magnetic field?"],["callisto","Callisto","4,821","jupiter","Spacecraft mosaic","read-callisto.html","How did one impact leave rings across Callisto?"],["titan","Titan","5,150","saturn","Artist’s model","read-titan.html","How did Cassini spot the aftermath of methane rain?"],["enceladus","Enceladus","504","saturn","Cassini mosaic","read-enceladus.html","What did Cassini find inside Enceladus’s icy plume?"],["mimas","Mimas","396","saturn","Cassini mosaic","read-mimas.html","Why does Mimas’s shifting orbit hint at an ocean?"],["miranda","Miranda","472","uranus","Artist’s model","read-miranda.html","Could slowly flowing ice explain Miranda’s ridges and grooves?"],["ariel","Ariel","1,158","uranus","Artist’s model","read-ariel.html","How did Webb spot carbon dioxide ice on Ariel?"],["triton","Triton","2,705","neptune","Voyager 2 mosaic","read-triton.html","Could faint sunlight help launch Triton’s icy plumes?"]];
  const src=new URL('sun.js?v=loupe1',document.currentScript.src);
  const count=8, byId=id=>worlds.findIndex(w=>w[0]===id);
  const palette=i=>buttons[i].style.getPropertyValue('--orb').trim();
  const hosts=new Map();
  const credits=Array.from(root.querySelectorAll('[data-credit]'));
  const picker=root.querySelector('.db-picker');
  const caption=root.querySelector('.db-caption label');
  let active=4,phase=46,renderer=null,started=false,loaded=false;
  let lastPlanet=4,lastMoon=byId('europa');
  const lunar=()=>active>=count;
  const relative=(i,delta)=>{
    const start=i<count?0:count, length=i<count?count:worlds.length-count;
    return start+((i-start+delta+length)%length);
  };
  let frame=0,swipe=null,loadTimer=0,photoId=0,loadSequence=0;
  const play=get('cycle');
  let timer=0;
  // Scene links are independent of the current chapter and incoming query.
  function copyControl(){
    const copy=get('copy'),address=get('address'),manual=get('manual');
    if(!copy||!address||!manual||!/^https?:$/.test(location.protocol))return;
    const label=copy.querySelector('span'),status=get('copy-status');
    let revision=0,feedback=0,dirty=false;
    function reset(){
      if(!dirty)return;
      dirty=false;
      ++revision;
      clearTimeout(feedback);
      if(!manual.hidden){manual.hidden=true;address.value=''}
      if(status.textContent)status.textContent='';
      if(label.textContent!=='Copy view'){
        copy.classList.remove('db-copied');
        label.textContent='Copy view';
      }
    }
    function update(){
      reset();
      copy.hidden=!root.classList.contains('db-ready')||!!navigator.connection?.saveData;
    }
    function dismiss(){reset();copy.focus({preventScroll:true})}
    get('dismiss').addEventListener('click',dismiss);
    manual.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss()}
    });
    address.addEventListener('click',()=>address.select());
    copy.addEventListener('click',async()=>{
      if(copy.hidden||!root.classList.contains('db-ready'))return;
      pauseInPlace();
      reset();
      dirty=true;
      const ticket=revision;
      const [id,name]=worlds[active];
      const query=new URLSearchParams({world:id,light:String(phase)});
      if(detail&&root.classList.contains('db-detail-view')){
        query.set('detail','2');
        query.set('centre',cx+','+cy);
      }
      const url='https://www.voidastra.com/?'+query+'#sky-orbits';
      try{
        await navigator.clipboard.writeText(url);
        if(ticket!==revision)return;
        copy.classList.add('db-copied');
        label.textContent='Copied';
        status.textContent=name+' view link copied.';
        feedback=setTimeout(reset,2600);
      }catch{
        if(ticket!==revision)return;
        address.value=url;
        manual.hidden=false;
        status.textContent='Select and copy the link below.';
        if(document.activeElement===copy||document.activeElement===document.body){
          address.focus();
          address.select();
        }
      }
    });
    return {reset,update};
  }
  const shareView=copyControl();
  function stopCycle(save=false){
    if(!timer)return;
    cancelAnimationFrame(timer);
    timer=0;
    play.querySelector('span').textContent='Play cycle';
    play.setAttribute('aria-label','Play one light cycle');
    play.querySelector('path').setAttribute('d','M3 2v12l10-6z');
    if(save)remember();
  }
  play.addEventListener('click',()=>{
    leaveHalf();
    shareView?.reset();
    if(timer){stopCycle(true);return}
    const start=performance.now(),initial=phase;
    const angle=Math.acos(1-2*initial/145);
    play.querySelector('span').textContent='Pause';
    play.setAttribute('aria-label','Pause light cycle');
    play.querySelector('path').setAttribute('d','M3 2h3v12H3zM10 2h3v12h-3z');
    function step(now){
      const part=Math.max(0,(now-start)/11200);
      if(part>=1){
        setPhase(initial);
        stopCycle();
        return;
      }
      const position=72.5*(1-Math.cos(angle+part*2*Math.PI));
      if(Math.round(position)!==phase)setPhase(position);
      timer=requestAnimationFrame(step);
    }
    timer=requestAnimationFrame(step);
  });
  // Snapshot the exact angle before a visitor follows a story, comparison or flight.
  root.addEventListener('click',event=>{
    if(event.target.closest('a[href]'))pauseInPlace();
  },true);
  function pauseInPlace(){
    // Keep an automatically paused view shareable without redirecting a different chapter.
    stopCycle(!location.hash||location.hash==='#sky-orbits');
    flushAddress();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseInPlace()});
  const settings=()=>{
    const q=new URLSearchParams(location.search);
    const chosen=worlds.findIndex(w=>w[0]===q.get('world'));
    const value=q.get('light')||'';
    return [chosen<0?4:chosen,/^\d{1,3}$/.test(value)&&Number(value)<=145?Number(value):46];
  };
  // Offsets are screen-space percentages of the projected radius, never coordinates on the sky.
  const zoomButton=get('zoom'),locator=get('locator');
  let detail=false, cx=0, cy=0, aimed=false;
  function centre(x,y){
    const ratio=Math.min(1,84/Math.max(1,Math.hypot(x,y)));
    cx=Math.round(x*ratio);cy=Math.round(y*ratio);
  }
  // Frame distinctive terrain from each map. Favour the sunward limb at crescent phases.
  const focalPoints={
    moon:[-32,3], phobos:[-9,24], deimos:[-26,-8], io:[-25,29],
    europa:[-23,-8], ganymede:[-16,-33], callisto:[-13,-45], titan:[-18,-4],
    enceladus:[-22,-15], mimas:[-52,12], miranda:[-9,1], ariel:[-14,-13], triton:[-31,-9]
  };
  function origin(){
    aimed=false;
    if(!detail){centre(0,0);return}
    const [x,y]=focalPoints[worlds[active][0]]||[0,0];
    const blend=Math.max(0,Math.min(1,(phase-68)/60));
    centre(x*(1-blend)-49*blend,y*(1-blend)-32*blend);
  }
  function readCamera(){
    const q=new URLSearchParams(location.search);
    aimed=false;
    detail=q.get('detail')==='2'&&byId(q.get('world'))>=0;
    const m=/^(-?\d{1,2}),(-?\d{1,2})$/.exec(q.get('centre')||'');
    if(detail&&m&&Math.hypot(+m[1],+m[2])<=85){cx=+m[1];cy=+m[2]}
    else origin();
  }
  // Show the whole disc for the lesson. A previous 2× crop might contain
  // only daylight or only night, so retain it for an exact return.
  const half=get('half'),edge=get('edge'),restore=get('restore');
  let previousView=null;
  function leaveHalf(){
    if(!previousView)return;
    previousView=null;
    edge.hidden=true;
    half.setAttribute('aria-expanded','false');
    half.removeAttribute('aria-describedby');
  }
  function previewReturn(){
    const title=get('edge-world'),saved=get('saved-view');
    if(!title||!saved)return;
    const name=worlds[active][1];
    title.textContent=name;
    const close=get('close-edge'),mark=get('saved-lit');
    if(close){
      const same=phase===90&&!detail;
      close.hidden=!same;
      saved.parentElement.hidden=same;
      if(same){
        mark.ownerSVGElement.setAttribute('hidden','');
        restore.setAttribute('aria-label','Close the terminator guide for '+name);
        return;
      }
    }
    saved.textContent=phase+'° · '+(detail?'2×':'1×');
    restore.setAttribute('aria-label','Restore '+phase+(phase===1?' degree':' degrees')+
      (detail?', 2× close-up':', full view')+' of '+name);
    // Take the same projected disc shown beside the slider, before switching to 90°.
    mark.setAttribute('d',get('lit').getAttribute('d'));
    mark.ownerSVGElement.removeAttribute('hidden');
  }
  function showHalf(){
    if(!half||half.hidden)return;
    stopCycle();
    if(previousView){
      ({phase,detail,cx,cy,aimed}=previousView);
      leaveHalf();
      half.focus({preventScroll:true});
    }else{
      previousView={phase,detail,cx,cy,aimed};
      previewReturn();
      detail=false;
      origin();
      phase=90;
      const rings=['saturn','uranus'].includes(worlds[active][0]);
      get('ring-note').hidden=!rings;
      edge.hidden=false;
      half.setAttribute('aria-expanded','true');
      half.setAttribute('aria-describedby','db-edge-title db-boundary'+(rings?' db-ring-note':''));
    }
    cameraUI();
    setPhase(phase);
    remember();
  }
  restore?.addEventListener('click',showHalf);
  section.addEventListener('keydown',e=>{
    if(previousView&&e.key==='Escape'&&!e.defaultPrevented){
      e.preventDefault();
      showHalf();
    }
  });
  function cameraUI(){
    if(half){
      half.hidden=!root.classList.contains('db-ready');
      if(half.hidden)leaveHalf();
    }
    shareView?.update();
    const available=root.classList.contains('db-ready')&&typeof renderer?.radius==='function';
    const open=available&&detail;
    zoomButton.hidden=!available;
    zoomButton.setAttribute('aria-pressed',String(open));
    zoomButton.title=open?'Return to full view':'See a 2× close-up';
    root.classList.toggle('db-detail-view',open);
    // cx and cy are signed percentages of the projected disc radius.
    // The SVG has a ten-unit radius and the same downward-positive y.
    if(locator){
      get('glass').setAttribute('display',open?'none':'inline');
      locator.setAttribute('display',open?'inline':'none');
      if(open){
        const point=get('point');
        point.setAttribute('cx',(120+cx)/10);
        point.setAttribute('cy',(120+cy)/10);
      }
    }
    get('tip').hidden=!open||aimed;
    const locationText=[cx&&Math.abs(cx)+'% '+(cx<0?'left':'right'),cy&&Math.abs(cy)+'% '+(cy<0?'up':'down')].filter(Boolean).join(', ');
    get('aim').textContent=open?(locationText?'View offset in disc radii, '+locationText:'View centred on disc'):'';
  }
  function paint(){
    renderer.set(active,phase,detail?2:1,cx/100,cy/100);
  }
  function inspect(open,x,y){
    leaveHalf();
    if(!renderer||!root.classList.contains('db-ready'))return;
    detail=open;
    if(open&&Number.isFinite(x)){centre(x,y);aimed=true}else origin();
    cameraUI();
    try{paint()}catch{useStill();return}
    remember();
  }
  zoomButton.addEventListener('click',()=>inspect(!detail));
  zoomButton.addEventListener('keydown',e=>{
    if(!detail||e.altKey||e.metaKey||e.ctrlKey)return;
    const move={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12],Home:[-cx,-cy]}[e.key];
    if(!move)return;
    e.preventDefault();inspect(true,cx+move[0],cy+move[1]);
  });
  root.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&detail&&!e.defaultPrevented&&!zoomButton.hidden){
      e.preventDefault();inspect(false);
    }
  });
  function inspectPoint(x,y){
    if(zoomButton.hidden)return;
    const box=canvas.getBoundingClientRect();
    const r=renderer.radius()*(detail?2:1);
    if(!(r>0))return;
    const px=cx+100*(x-box.left-box.width/2)/r;
    const py=cy+100*(y-box.top-box.height/2)/r;
    if(!detail&&Math.hypot(px,py)>102)return;
    inspect(true,px,py);
  }
  [active,phase]=settings();readCamera();
  // Only the Library's explicit day/night lesson opens the explanation.
  // Remove its cue on this entry so a reload or shared view stays independent.
  function readLesson(){
    const url=new URL(location.href),q=url.searchParams;
    if(!/^https?:$/.test(url.protocol)||!q.getAll('lesson').includes('terminator'))return '';
    const requested=url.hash==='#sky-orbits'&&[...q].length===3&&
      q.get('world')===worlds[active][0]&&q.get('light')==='90';
    q.delete('lesson');
    try{history.replaceState(history.state,'',url)}catch{return ''}
    return requested?url.href:'';
  }
  let lessonAddress=readLesson();
  // Keep the study crop for the return. Only a working light study can board in crescent light.
  function flightLink(){
    const id=worlds[active][0];
    const dynamic=location.protocol!=='file:'&&!root.classList.contains('db-static');
    const state=dynamic?'?study='+id+'.'+phase+(detail?'.'+cx+'.'+cy:''):'';
    const crescent=dynamic&&phase>90&&root.classList.contains('db-ready');
    const href='planets.html'+state+(crescent?'&view=crescent':'')+'#'+id;
    const fly=get('fly');
    if(fly.getAttribute('href')!==href)fly.setAttribute('href',href);
    if(crescent){
      const label='Fly to '+(id==='moon'?'the Moon':worlds[active][1])+' in simulated crescent light';
      if(fly.getAttribute('aria-label')!==label)fly.setAttribute('aria-label',label);
    }else fly.removeAttribute('aria-label');
  }
  function studyLink(){
    const [id,,,scene,,story]=worlds[active];
    const link=get('story'),compare=get('compare');
    let pair='compare.html?a='+id+(lunar()?'&b='+scene+'&from='+id:'');
    let href=story,atlas='worlds.html#'+id,film=scene;
    // A still illustration has no adjustable light or crop to resume.
    if(root.classList.contains('db-ready')&&
        /^https?:$/.test(location.protocol)&&!navigator.connection?.saveData){
      const q=new URLSearchParams({light:String(phase)});
      if(detail&&typeof renderer?.radius==='function'){
        q.set('detail','2');
        q.set('centre',cx+','+cy);
      }
      href+='?'+q;
      const study='study='+id+'.'+phase+(q.has('centre')?'.'+cx+'.'+cy:'');
      atlas='worlds.html?'+study+'#'+id;
      if(!lunar())film=scene.replace('#','?'+study+'#');
      // Compare moves the fragment into its history entry and shares only the pair.
      pair+='#'+study;
    }
    if(link.getAttribute('href')!==href)link.setAttribute('href',href);
    if(compare.getAttribute('href')!==pair)compare.setAttribute('href',pair);
    const cue=get('film');
    if(lunar())cue.removeAttribute('href');
    else if(cue.getAttribute('href')!==film)cue.setAttribute('href',film);
    const plate=get('atlas');
    if(plate.getAttribute('href')!==atlas)plate.setAttribute('href',atlas);
    const quick=get('open-atlas');
    if(quick&&quick.getAttribute('href')!==atlas){
      quick.setAttribute('aria-label','4K portrait and source for '+worlds[active][1]);
      quick.setAttribute('href',atlas);
      quick.hidden=false;
    }
  }
  // WebKit can reject rapid history updates. Keep the image and all links
  // immediate, grouping only bursts of address-bar changes on this entry.
  let pendingAddress=null,addressTimer=0;
  const writes=[];
  function cancelAddress(){
    clearTimeout(addressTimer);
    pendingAddress=null;
  }
  function flushAddress(){
    const next=pendingAddress;
    cancelAddress();
    if(!next||next.from!==location.href)return;
    try{
      history.replaceState(history.state,'',next.url);
      writes.push(performance.now());
    }catch{}
  }
  function syncAddress(url){
    cancelAddress();
    if(url.href===location.href)return;
    const now=performance.now();
    while(writes.length&&now-writes[0]>=30000)writes.shift();
    pendingAddress={from:location.href,url};
    const wait=writes.length<30?0:650-(now-writes[writes.length-1]);
    if(wait>0)addressTimer=setTimeout(flushAddress,wait);
    else flushAddress();
  }
  function remember(){
    lessonAddress='';
    flightLink();studyLink();
    // Keep the current stop shareable without adding a browser history entry per degree.
    if(location.protocol==='file:')return;
    const url=new URL(location.href);
    url.searchParams.set('world',worlds[active][0]);
    url.searchParams.set('light',String(phase));
    if(detail){
      url.searchParams.set('detail','2');
      url.searchParams.set('centre',cx+','+cy);
    }else{
      url.searchParams.delete('detail');url.searchParams.delete('centre');
    }
    url.hash='sky-orbits';
    syncAddress(url);
  }
  // Project a sphere's terminator. This small cue shows the same angle as the illustration.
  function phaseDisc(){
    const r=Math.cos(phase*Math.PI/180);
    // Ideal projected disc, independent of the camera crop or surface brightness.
    const lit=50*(1+r);
    const exact=phase===0||phase===90;
    const almostFull=phase>0&&lit>99;
    const number=almostFull?99:Math.round(lit);
    const fraction=get('fraction');
    if(fraction)fraction.textContent=(almostFull?'>':'')+number+'% lit';
    const qualifier=almostFull?'over ':exact?'':'about ';
    const shape=phase===0?', full disc':phase===90?', half lit':phase===145?', crescent':'';
    range.setAttribute('aria-valuetext',phase+(phase===1?' degree':' degrees')+shape+', '+qualifier+number+' percent of the model disc lit');
    const curve=Math.abs(r)<1e-5?'L12 22':'A'+(10*Math.abs(r)).toFixed(3)+' 10 0 0 '+(r>0?1:0)+' 12 22';
    get('lit').setAttribute('d','M12 2'+curve+'A10 10 0 0 1 12 2Z');
  }
  function setPhase(n,render=true){
    shareView?.reset();
    phase=Math.min(145,Math.max(0,Math.round(n)));
    phaseDisc();flightLink();studyLink();
    range.value=String(phase);
    range.style.setProperty('--db-stop',phase/1.45+'%');
    get('value').textContent=phase+'°';
    if(!render||frame||!renderer)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(renderer)paint();
    });
  }
  function useStill(){
    lessonAddress='';
    const ticket=++photoId,[id,name]=worlds[active];
    clearTimeout(loadTimer);
    root.classList.remove('db-ready');
    root.classList.add('db-static');cameraUI();flightLink();studyLink();
    get('value').hidden=true;
    caption.textContent='';
    range.disabled=true;play.disabled=true;stopCycle();
    still.hidden=true;
    notice.hidden=false;
    notice.textContent='Loading portrait…';
    still.onload=()=>{
      if(photoId!==ticket)return;
      caption.textContent='Still illustration · fixed light';
      still.hidden=false;
      notice.hidden=true;
    };
    still.onerror=()=>{
      if(photoId!==ticket)return;
      notice.textContent='Portrait unavailable. You can still explore '+name+' below.';
    };
    still.src=id==='earth'?'horizon/globe.webp':'meridian/'+id+'.webp';
  }
  function ready(index,ok){
    if(index!==active)return;
    clearTimeout(loadTimer);
    if(!ok){useStill();return}
    ++photoId;
    still.hidden=true;
    still.removeAttribute('src');
    notice.hidden=true;
    range.disabled=false;play.disabled=false;
    get('value').hidden=false;
    caption.textContent='Move the light';
    root.classList.remove('db-static');
    root.classList.add('db-ready');cameraUI();flightLink();studyLink();
    if(lessonAddress){
      const open=lessonAddress===location.href&&phase===90&&!detail;
      lessonAddress='';
      if(open)showHalf();
    }
  }
  function draw(){
    if(!started)return;
    if(!renderer){if(loaded)useStill();return}
    clearTimeout(loadTimer);
    loadTimer=setTimeout(()=>{if(!root.classList.contains('db-ready'))useStill()},12000);
    try{paint()}catch{useStill()}
  }
  function select(index,save=true){
    const next=index;
    if(save&&next===active)return;
    stopCycle();play.disabled=true;
    active=next;
    if(save)origin();
    const [id,name,diameter,scene,label,,tease]=worlds[active];
    const isMoon=lunar(),parent=isMoon?byId(scene):active;
    if(isMoon){
      lastMoon=active;
      hosts.set(parent,active);
      if(!save)lastPlanet=parent;
    }else lastPlanet=active;
    get('planets').setAttribute('aria-pressed',String(!isMoon));
    get('moons').setAttribute('aria-pressed',String(isMoon));
    previewDestinations();
    picker.hidden=isMoon;
    get('moon-list').hidden=!isMoon;
    root.classList.toggle('db-lunar',isMoon);
    get('host').hidden=!isMoon;
    const note=['europa','ganymede','callisto'].includes(id)?'Dark patches at the poles mark gaps in the map.':
      id==='triton'?'Hatching marks gaps in the map of the north.':
      ['phobos','deimos'].includes(id)?'The real moon has a more irregular shape than this model.':'';
    get('note').textContent=note;
    get('note').hidden=!note;
    get('film').hidden=isMoon;
    get('homeworld').hidden=!isMoon;
    get('lunar-source').hidden=!isMoon;
    if(isMoon){
      const parentName=worlds[parent][1];
      get('host').textContent='Moon of '+parentName;
      get('homeworld').querySelector('span').textContent=parentName;
      get('homeworld').setAttribute('aria-label','See '+parentName+' in the same light');
      get('homeworld').style.setProperty('--host',palette(parent));
      get('homeworld').dataset.planet=scene;
      get('compare').setAttribute('aria-label','Compare '+name+' with '+parentName+'. Mean diameter '+diameter+' km');
      credits.forEach(c=>{c.hidden=c.dataset.credit!==id});
    }else get('compare').removeAttribute('aria-label');
    root.dataset.world=id;
    const rgb=palette(active).slice(1).match(/../g).map(v=>parseInt(v,16));
    section.style.setProperty('--db-axis',rgb.join(','));
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===active)));
    get('name').textContent=name;
    get('position').textContent=String(1+active-(isMoon?count:0)).padStart(2,'0')+(isMoon?' / 13':' / 08');
    get('name').classList.toggle('db-long',name.length>8);
    get('diameter').textContent=diameter+' km';
    flightLink();
    get('fly').querySelector('span').textContent='Fly to '+(id==='moon'?'the Moon':name);
    if(!isMoon){
      get('film').setAttribute('aria-label','Film scene, '+label+' in The Long Light');
    }
    get('story').querySelector('span').textContent=tease;
    get('model').textContent=isMoon?label:active>5?'Artist’s model':'Illustrated map';
    get('map-source').hidden=active>5;
    get('drawn-source').hidden=isMoon||active<=5;
    root.classList.remove('db-ready','db-static');cameraUI();studyLink();
    caption.textContent='Move the light';
    get('value').hidden=false;
    range.disabled=false;
    notice.hidden=false;
    notice.textContent='Lighting '+name+'…';
    ++photoId;
    still.hidden=true;
    if(save)remember();
    draw();
  }
  function begin(){
    if(started)return;
    started=true;
    if(location.protocol==='file:'||navigator.connection?.saveData){loaded=true;useStill();return}
    const script=document.createElement('script');
    const ticket=++loadSequence;
    script.src=src.href;
    script.async=true;
    script.onload=script.onerror=()=>{
      if(ticket!==loadSequence)return;
      loaded=true;
      clearTimeout(loadTimer);
      try{renderer=window.createSunPortrait(canvas,ready)}catch{}
      draw();
    };
    loadTimer=setTimeout(useStill,9500);
    document.head.append(script);
  }
  function moonDestination(){
    const first=worlds.findIndex((w,i)=>i>=count&&w[3]===worlds[active][0]);
    // Mercury and Venus open the most recently explored moon.
    const initial=active===4?byId('europa'):first;
    return hosts.get(active)??(initial<0?lastMoon:initial);
  }
  function previewStep(control,index,label){
    const [,name,,parent]=worlds[index];
    const host=index<count?'':', moon of '+worlds[byId(parent)][1];
    control.setAttribute('aria-label',label+name+host);
    control.dataset.destination=name;
    control.style.setProperty('--db-ahead',palette(index));
    const hint=control.querySelector('.db-step');
    if(hint)hint.textContent=name;
  }
  function previewDestinations(){
    const moon=lunar(),kind=moon?'moon':'planet';
    previewStep(get('prev'),relative(active,-1),'Previous '+kind+', ');
    previewStep(get('next'),relative(active,1),'Next '+kind+', ');
    const current=get(moon?'moons':'planets');
    current.removeAttribute('aria-label');
    current.removeAttribute('data-destination');
    current.style.removeProperty('--db-ahead');
    if(moon)previewStep(get('planets'),lastPlanet,'Planets, open ');
    else previewStep(get('moons'),moonDestination(),'Moons, open ');
  }
  function enterMoons(){
    if(!lunar())select(moonDestination());
  }
  get('moons').addEventListener('click',enterMoons);
  get('planets').addEventListener('click',()=>{if(lunar())select(lastPlanet)});
  get('homeworld').addEventListener('click',()=>{
    if(!lunar())return;
    const focused=document.activeElement===get('homeworld');
    select(byId(worlds[active][3]));
    if(focused)get('moons').focus({preventScroll:true});
    if(get('portrait').getBoundingClientRect().top < -22)section.scrollIntoView({block:'start',behavior:'instant'});
  });
  get('next').addEventListener('click',()=>select(relative(active,1)));
  get('prev').addEventListener('click',()=>select(relative(active,-1)));
  buttons.forEach((button,i)=>{
    button.addEventListener('click',e=>{
      select(i);
      // On a short phone the picker can be well below the sky.
      if(e.detail>0&&get('portrait').getBoundingClientRect().top < -22){
        section.scrollIntoView({block:'start',behavior:'instant'});
      }
    });
    button.addEventListener('keydown',ev=>{
      const next={ArrowRight:relative(i,1),ArrowLeft:relative(i,-1),Home:i<count?0:count,End:i<count?count-1:worlds.length-1}[ev.key];
      if(!Number.isInteger(next))return;
      ev.preventDefault();select(next);buttons[active].focus({preventScroll:true});
      buttons[active].scrollIntoView({block:'nearest',behavior:'instant'});
    });
  });
  const portrait=get('portrait');
  portrait.addEventListener('pointerdown',e=>{
    swipe=e.isPrimary&&e.button===0&&!e.target.closest('button')?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
    if(swipe)try{portrait.setPointerCapture(e.pointerId)}catch{}
  });
  portrait.addEventListener('pointercancel',()=>{swipe=null});
  portrait.addEventListener('pointerup',e=>{
    if(!swipe||e.pointerId!==swipe.id)return;
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
    swipe=null;
    if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.5)select(relative(active,dx>0?-1:1));
    else if(Math.hypot(dx,dy)<8)inspectPoint(e.clientX,e.clientY);
  });
  range.addEventListener('pointerdown',()=>stopCycle(true));
  range.addEventListener('input',()=>{leaveHalf();stopCycle();setPhase(range.valueAsNumber)});
  range.addEventListener('change',remember);
  root.querySelectorAll('[data-degrees]').forEach(btn=>btn.addEventListener('click',()=>{
    if(btn===half){showHalf();return}
    leaveHalf();stopCycle();setPhase(Number(btn.dataset.degrees));remember();
  }));
  section.classList.add('db-active');
  section.setAttribute('aria-label','Solar System light study');
  section.removeAttribute('aria-labelledby');
  root.hidden=false;
  select(active,false);
  setPhase(phase,false);
  // Track the top of the study while the portrait is on screen. A shared
  // fragment can remain in the address long after its reader has scrolled on.
  const orientation=matchMedia('(orientation:landscape)');
  let wide=orientation.matches,near=false,aligned=false;
  function notePosition(){
    if(wide!==(innerWidth>innerHeight))return;
    aligned=near&&innerWidth<=950&&Math.abs(section.getBoundingClientRect().top)<=Math.min(72,innerHeight*.18);
  }
  function trackPortrait(visible){
    near=visible;
    if(near)addEventListener('scroll',notePosition,{passive:true});
    else removeEventListener('scroll',notePosition);
    notePosition();
  }
  function turn(){
    if(wide===orientation.matches)return;
    wide=orientation.matches;
    if(aligned&&innerWidth<=950&&!document.hidden&&!document.querySelector('dialog[open]')&&
       (!window.visualViewport||visualViewport.scale===1)){
      const top=section.getBoundingClientRect().top;
      if(Math.abs(top)>2)scrollBy({top,behavior:'instant'});
    }
    aligned=false;
    requestAnimationFrame(notePosition);
  }
  if(orientation.addEventListener)orientation.addEventListener('change',turn);
  else orientation.addListener(turn);
  addEventListener('pagehide',()=>{aligned=false});
  addEventListener('pageshow',notePosition);
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(records=>{
      trackPortrait(records[records.length-1].isIntersecting);
      if(records.some(e=>e.isIntersecting))begin();else pauseInPlace()
    },{threshold:.01});
    observer.observe(portrait);
  }else{begin();trackPortrait(true)}
  root.addEventListener('focusin',begin,{once:true});
  root.addEventListener('pointerdown',begin,{once:true});
  addEventListener('popstate',()=>{
    lessonAddress='';
    leaveHalf();
    cancelAddress();
    stopCycle();const [i,a]=settings();setPhase(a);readCamera();cameraUI();studyLink();
    if(active!==i)select(i,false);
  });
  // WebKit can discard the scroll position on a reload after rapid URL replacements.
  // Repair only a missed, explicit close-up fragment. Preserve Back and manual scrolling.
  addEventListener('pageshow',event=>{
    if(event.persisted||!detail||location.hash!=='#sky-orbits')return;
    requestAnimationFrame(()=>{
      if(!scrollY&&location.hash==='#sky-orbits'&&section.getBoundingClientRect().top>=innerHeight)
        section.scrollIntoView({block:'start',behavior:'instant'});
    });
  },{once:true});
  addEventListener('pagehide',event=>{
    flushAddress();
    shareView?.reset();
    stopCycle();if(event.persisted)return;
    ++loadSequence;++photoId;
    clearTimeout(loadTimer);cancelAnimationFrame(frame);renderer?.destroy();renderer=null;
  });
})();
