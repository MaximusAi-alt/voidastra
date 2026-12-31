'use strict';
(() => {
  const id = name => document.getElementById(name);
  const data = JSON.parse(id('points').textContent);
  const viewer = id('viewer'), map = id('map'), sky = id('sky');
  const bins = data.grid.length;
  const clamp = n => Math.min(bins-1,Math.max(0,Math.floor(n)));
  const known = (v,choices) => choices.includes(v) ? v : choices[0];
  let x,y,date,layer,index;
  function position() {
    const {cosd,ra0,dec0}=data;
    const ra = ra0 + (bins/2-x-.5)*1.5/bins/cosd, dec = dec0 + (bins/2-y-.5)*1.5/bins;
    return 'RA '+ra.toFixed(3)+'° Dec +'+dec.toFixed(3)+'°';
  }
  // All three viewports sample the exact same map position. Keep each
  // date's outline independent of the layer selected for the large map.
  const visits=Array.from(id('dates').querySelectorAll('label'),label=>({
    mask:{all:30,oct:6,nov:24}[label.querySelector('input').value],
    detail:label.querySelector('svg'),answer:label.querySelector('small')
  }));
  function magnify(sample){
    const view=[x+.5-24,y+.5-24,48,48].join(' ');
    for(const {mask,detail,answer} of visits){
      const webb=!!(sample&1),roman=!!(sample&mask);
      detail.setAttribute('viewBox',view);
      detail.querySelector('.aim').setAttribute('transform','translate('+(x+.5)+' '+(y+.5)+')');
      answer.textContent=webb?(roman?'Both':'Webb only'):(roman?'Roman only':'Neither');
    }
  }
  function revealPoint(showDates){
    // Reflow the selected position into view, leaving room to compare visits.
    const box=name=>id(name).getBoundingClientRect();
    const target=box('probe'),reading=box('reading'),edge=box('edge'),dates=box('dates');
    const h=innerHeight-20;
    let top=Math.min(target.top,reading.top);
    let bottom=Math.max(target.bottom,showDates?edge.bottom:reading.bottom);
    if(showDates && reading.left>=map.getBoundingClientRect().right && dates.bottom-reading.top<=h){
      top=reading.top;bottom=dates.bottom;
    }else if(showDates&&Math.max(bottom,dates.bottom)-top<=h)bottom=Math.max(bottom,dates.bottom);
    if(bottom-top>h){
      top=reading.top;bottom=showDates?edge.bottom:reading.bottom;
      if(bottom-top>h)return;
    }
    const dy=top<10?top-10:bottom>innerHeight-10?bottom-innerHeight+10:0;
    if(dy)window.scrollBy({top:dy,behavior:'instant'});
  }
  function read() {
    const row=data.grid[y], sample=row.find(item => (item>>5)>=x)&31;
    const webb=!!(sample&1), roman=!!(sample&({all:30,oct:6,nov:24})[date]);
    const state=webb ? (roman ? 'Both footprints' : 'Webb only') : (roman ? 'Roman only' : 'Outside both');
    const pos=position();
    magnify(sample);
    const onEdge=x===data.edge[0]&&y===data.edge[1];
    const oct=!!(sample&6), nov=!!(sample&24);
    id('edge').textContent=!onEdge?'Test the survey edge →':date==='oct'?'Check 12 Nov at this point →':'Check 24 Oct at this point →';
    id('explain').textContent=onEdge&&oct&&!nov?'Same position, different framing. Roman covered this point on 24 October and missed it on 12 November. It stays inside Webb’s map.':'';
    id('state').textContent=state; id('position').textContent=pos;
    map.setAttribute('aria-label','Sky position, '+state+', '+pos);
    id('probe').setAttribute('transform','translate('+(x+.5)+' '+(y+.5)+')');
  }
  function update() {
    viewer.dataset.date=date; viewer.dataset.layer=layer;
    document.querySelectorAll('.r-outline').forEach(el=>el.setAttribute('href','#'+date+'-shape'));
    for(const el of viewer.querySelectorAll('input'))el.checked=el.value===(el.name==='date'?date:layer);
    const stats=data.counts[date];
    id('web-percent').textContent=Math.round(100*stats.both/stats.webb)+'%';
    id('roman-percent').textContent=Math.round(100*stats.both/stats.roman)+'%';
    read();
  }
  function save() {
    const hash='#'+new URLSearchParams({layer,date,x,y});
    try {history.replaceState(null,'',location.href.split('#')[0]+hash);} catch {}
  }
  function restore() {
    const hash=new URLSearchParams(location.hash.slice(1));
    layer=known(hash.get('layer'),['both','webb','roman','shared']);
    date=known(hash.get('date'),['all','oct','nov']);
    const coords=['x','y'].map(key=>hash.get(key));
    [x,y]=coords.every(n=>/^\d{1,3}$/.test(n)&&+n<bins)?coords.map(Number):data.pins[0];
    index=data.pins.findIndex(([a,b])=>a===x&&b===y);
    update();
  }
  viewer.addEventListener('change',e=>{
    if(e.target.name==='date')date=e.target.value;
    else if(e.target.name==='layer')layer=e.target.value;
    else return;
    update();save();
  });
  function locate(a,b){
    x=clamp(a);y=clamp(b);index=-1;
    read();save();
  }
  map.addEventListener('click',e=>{
    const box=sky.getBoundingClientRect();
    const side=Math.min(box.width-2*sky.clientLeft,box.height-2*sky.clientTop);
    locate((e.clientX-box.left-(box.width-side)/2)*bins/side,(e.clientY-box.top-(box.height-side)/2)*bins/side);
  });
  map.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const step=e.shiftKey?15:1;
    const moves={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
    if(Object.hasOwn(moves,e.key)){
      e.preventDefault();const [a,b]=moves[e.key];locate(x+a,y+b);
    }else if(e.key==='Home'){
      e.preventDefault();index=0;[x,y]=data.pins[index];read();save();
    }else if(e.key==='Enter'||e.key===' '){e.preventDefault();next();}
  });
  function next(){
    index=(index+1)%data.pins.length;[x,y]=data.pins[index];read();save();
  }
  id('next').addEventListener('click',()=>{next();revealPoint(false);});
  id('edge').addEventListener('click',()=>{
    const onEdge=x===data.edge[0]&&y===data.edge[1];
    date=onEdge&&date==='oct'?'nov':'oct';layer='both';index=-1;
    [x,y]=data.edge;update();save();
    revealPoint(true);
  });
  for(const detail of document.querySelectorAll('details'))detail.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&detail.open){e.preventDefault();detail.open=false;detail.querySelector('summary').focus();}
  });
  const dialog=id('offline'),url=id('url'),msg=id('message');
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="https://"]');
    if(!a||navigator.onLine!==false||!dialog.showModal)return;
    e.preventDefault();url.value=a.href;msg.textContent='';dialog.showModal();
  });
  id('copy').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(url.value);msg.textContent='Address copied.'}
    catch{url.focus();url.select();msg.textContent='Use Copy on the selected address.'}
  });
  for(const a of document.querySelectorAll('a[href="#galaxy"]'))a.addEventListener('click',e=>{
    e.preventDefault();const g=id('galaxy');g.tabIndex=-1;g.focus({preventScroll:true});g.scrollIntoView();
  });
  map.tabIndex=0; map.setAttribute('role','group');
  map.setAttribute('aria-keyshortcuts','ArrowUp ArrowDown ArrowLeft ArrowRight Home Enter');
  for(const name of ['layers','dates','reading','help','edge-guide','invitation'])id(name).hidden=false;
  restore();
  window.addEventListener('hashchange',restore);
  window.addEventListener('pageshow',restore);
})();
