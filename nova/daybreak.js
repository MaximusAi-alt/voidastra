// The opening Earth keeps first priority. Only start a second renderer when this plate is visible.
(() => {
  'use strict';
  const root=document.getElementById('daybreak');
  if(!root||!window.URLSearchParams||!window.CSS?.supports('display','grid'))return;
  const section=root.closest('section'), get=id=>root.querySelector('#db-'+id);
  const range=get('phase'),canvas=get('canvas'),still=get('still'),notice=get('notice');
  const buttons=Array.from(root.querySelectorAll('[data-pick]'));
  const worlds=[["mercury","Mercury","4,879","solar.html#sun","Sun and Mercury","read-sol-mercury-day.html","Why does Mercury orbit twice between noons?"],["venus","Venus","12,104","solar.html#venus","Venus","read-world-venus-superrotation.html","How can clouds race around a slow-turning planet?"],["earth","Earth","12,742","solar.html#earth","Earth","read-world-earthshine-crescent.html","What lights the dark part of a crescent Moon?"],["mars","Mars","6,779","solar.html#mars","Mars","read-sol-marsquake-path.html","How can a distant marsquake probe the core?"],["jupiter","Jupiter","139,822","solar.html#jupiter","Jupiter","read-world-jupiter-xray-pulse.html","What made Jupiter’s X-ray aurora pulse in 2017?"],["saturn","Saturn","116,464","solar.html#saturn","Saturn","read-sol-saturn-hexagon.html","Why is there a hexagon at Saturn’s north pole?"],["uranus","Uranus","50,724","solar.html#uranus","Uranus","read-world-uranus-starlight-rings.html","How did a flickering star reveal Uranus’s rings?"],["neptune","Neptune","49,244","solar.html#neptune","Neptune","read-near-neptune-cloud-cycle.html","Why did many of Neptune’s bright clouds fade?"]];
  const src=new URL('sun.js',document.currentScript.src);
  let active=4,phase=46,renderer=null,started=false,loaded=false,waiting=false;
  let frame=0,swipe=null,loadTimer=0,photoId=0,loadSequence=0;
  const play=get('cycle');
  let timer=0;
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
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCycle()});
  const settings=()=>{
    const q=new URLSearchParams(location.search);
    const chosen=worlds.findIndex(w=>w[0]===q.get('world'));
    const value=q.get('light')||'';
    return [chosen<0?4:chosen,/^\d{1,3}$/.test(value)&&Number(value)<=145?Number(value):46];
  };
  [active,phase]=settings();
  function remember(){
    // Keep the current stop shareable without adding a browser history entry per degree.
    if(location.protocol==='file:')return;
    const url=new URL(location.href);
    url.searchParams.set('world',worlds[active][0]);
    url.searchParams.set('light',String(phase));
    url.hash='sky-orbits';
    try{history.replaceState(history.state,'',url)}catch{}
  }
  function setPhase(n,render=true){
    phase=Math.min(145,Math.max(0,Math.round(n)));
    range.value=String(phase);
    range.setAttribute('aria-valuetext',phase+' degrees'+(phase===0?', full disc':phase===90?', half lit':phase===145?', crescent':''));
    range.style.setProperty('--db-stop',phase/1.45+'%');
    get('value').textContent=phase+'°';
    if(!render||frame||!renderer)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(renderer)renderer.set(active,phase);
    });
  }
  function useStill(){
    const ticket=++photoId,[id,name]=worlds[active];
    clearTimeout(loadTimer);
    root.classList.remove('db-ready');
    root.classList.add('db-static');
    get('value').hidden=true;
    root.querySelector('.db-caption label').textContent='Still illustration · fixed light';
    range.disabled=true;play.disabled=true;stopCycle();
    still.hidden=true;
    notice.hidden=false;
    notice.textContent='Loading portrait…';
    still.onload=()=>{
      if(photoId!==ticket)return;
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
    root.querySelector('.db-caption label').textContent='Move the light';
    root.classList.remove('db-static');
    root.classList.add('db-ready');
  }
  function draw(){
    if(!started)return;
    if(!renderer){if(loaded)useStill();return}
    clearTimeout(loadTimer);
    loadTimer=setTimeout(()=>{if(!root.classList.contains('db-ready'))useStill()},12000);
    try{renderer.set(active,phase)}catch{useStill()}
  }
  function select(index,save=true){
    const next=(index+worlds.length)%worlds.length;
    if(save&&next===active)return;
    stopCycle();play.disabled=true;
    active=next;
    const [id,name,diameter,scene,label,story,tease]=worlds[active];
    root.dataset.world=id;
    const rgb=buttons[active].style.getPropertyValue('--orb').trim().slice(1).match(/../g).map(v=>parseInt(v,16));
    section.style.setProperty('--db-axis',rgb.join(','));
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===active)));
    get('name').textContent=name;
    get('position').textContent='0'+(active+1)+' / 08';
    get('diameter').textContent=diameter+' km';
    get('compare').href='compare.html?a='+id;
    get('fly').href='planets.html#'+id;
    get('fly').querySelector('span').textContent='Fly to '+name;
    get('film').href=scene;
    get('film').setAttribute('aria-label','Film scene, '+label+' in The Long Light');
    get('story').href=story;
    get('story').querySelector('span').textContent=tease;
    get('atlas').href='worlds.html#'+id;
    get('model').textContent=active>5?'Artist’s model':'Illustrated map';
    get('map-source').hidden=active>5;
    get('drawn-source').hidden=active<=5;
    root.classList.remove('db-ready');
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
  get('next').addEventListener('click',()=>select(active+1));
  get('prev').addEventListener('click',()=>select(active-1));
  buttons.forEach((button,i)=>{
    button.addEventListener('click',e=>{
      select(i);
      // On a short phone the picker can be well below the sky.
      if(e.detail>0&&get('portrait').getBoundingClientRect().top < -22){
        section.scrollIntoView({block:'start',behavior:'instant'});
      }
    });
    button.addEventListener('keydown',ev=>{
      const next={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:worlds.length-1}[ev.key];
      if(!Number.isInteger(next))return;
      ev.preventDefault();select(next);buttons[active].focus({preventScroll:true});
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
    if(Math.abs(dx)>38&&Math.abs(dx)>Math.abs(dy)*1.5)select(active+(dx>0?-1:1));
  });
  range.addEventListener('pointerdown',()=>stopCycle(true));
  range.addEventListener('input',()=>{stopCycle();setPhase(range.valueAsNumber)});
  range.addEventListener('change',remember);
  root.querySelectorAll('[data-degrees]').forEach(btn=>btn.addEventListener('click',()=>{
    stopCycle();setPhase(Number(btn.dataset.degrees));remember();
  }));
  section.classList.add('db-active');
  section.setAttribute('aria-label','Solar System light study');
  section.removeAttribute('aria-labelledby');
  root.hidden=false;
  select(active,false);
  setPhase(phase,false);
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(records=>{
      if(records.some(e=>e.isIntersecting))begin();else stopCycle()
    },{threshold:.01});
    observer.observe(portrait);
  }else begin();
  root.addEventListener('focusin',begin,{once:true});
  root.addEventListener('pointerdown',begin,{once:true});
  addEventListener('popstate',()=>{
    stopCycle();const [i,a]=settings();setPhase(a);
    if(active!==i)select(i,false);
  });
  addEventListener('pagehide',event=>{
    stopCycle();if(event.persisted)return;
    ++loadSequence;++photoId;
    clearTimeout(loadTimer);cancelAnimationFrame(frame);renderer?.destroy();renderer=null;
  });
})();
