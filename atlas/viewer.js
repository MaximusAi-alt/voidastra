'use strict';
(() => {
  const $ = q => document.querySelector(q);
  const sky = $('#explore'), img = $('#wide'), canvas = $('#sky-image');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const slider = $('#zoom'), target = $('#target'), intro = $('.intro');
  const dialog = $('#handoff'), sound = $('#sound'), score = $('#score');
  const F = window.CARINA;
  const clamp = n => Math.min(1, Math.max(0, n));
  const smooth = n => (n = clamp(n), n*n*(3-2*n));
  const mix = (a,b,t) => a+(b-a)*t;
  let zoom = 0, goal = 0, fov = .1, frame = 0, ready = false, noticeTimer;
  const dive=$('#dive'), diveLabel=dive.querySelector('span');
  let rim, webb, current='', mixed, overview=img;
  let fetchingWebb=false, fetchingRim=false, failedRim=false, retryZoom=0;
  const compare=$('#compare'), split=$('#split'), curtain=$('#curtain');
  let comparing=false, maxZoom=16, resumeAfterLoad=null, loadingTimer;
  let pendingSplit=null, queued=null;
  function showCompare(on){
    comparing=on;
    split.hidden=!on;
    compare.setAttribute('aria-pressed',String(on));
    compare.querySelector('span').textContent=on?'End comparison':'Compare views';
  }
  compare.onclick=()=>{
    if(!rim){
      if(!fetchingRim){
        pendingSplit??=Number(curtain.value);
        loadRim();
        paint();
      }
      return;
    }
    showCompare(!comparing);
    paint();
    if(comparing)curtain.focus();
  };
  curtain.oninput=paint;
  // Drag from the inset handle without a jump.
  const handle=$('.divider span');
  let grip;
  handle.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    curtain.focus({preventScroll:true});
    grip={id:e.pointerId,x:e.clientX,value:Number(curtain.value),width:split.clientWidth};
    handle.setPointerCapture(e.pointerId);
  });
  function moveHandle(e){
    if(grip?.id!==e.pointerId)return;
    const delta=(e.clientX-grip.x)/grip.width;
    curtain.value=Math.round(100*clamp(grip.value/100+delta));
    paint();
  }
  handle.addEventListener('pointermove',moveHandle);
  handle.addEventListener('pointerup',moveHandle);
  handle.addEventListener('lostpointercapture',()=>{grip=null});
  curtain.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.stopPropagation();showCompare(false);paint();compare.focus()}
  });
  const ctx = canvas.getContext('2d', {alpha:false});
  function notice(message,persistent=false) {
    clearTimeout(noticeTimer);
    $('.notice').textContent = message;
    if(message&&!persistent)noticeTimer = setTimeout(()=>$('.notice').textContent = '', 4200);
  }
  const soundFailure='First Light couldn’t play. Select sound to try again.';
  function soundState() {
    const on=!score.paused&&!score.error;
    const action=on?'Pause':score.error?'Retry':'Play';
    sound.setAttribute('aria-pressed',String(on));
    sound.setAttribute('aria-label',action+' First Light');
    sound.title=action+' First Light, the VOID score';
    sound.querySelector('span').textContent=on?'Sound on':score.error?'Retry sound':'Sound off';
  }
  if(score.canPlayType('audio/mp4')){
    sound.hidden=false;
    score.volume=.48;
    score.onplay=score.onpause=soundState;
    score.onerror=()=>{soundState();notice(soundFailure)};
    sound.onclick=async()=>{
      if(!score.paused&&!score.error){score.pause();return}
      if($('.notice').textContent===soundFailure)notice('');
      // Pausing while buffering can reject play().
      if(score.error)score.load();
      try{await score.play()}
      catch(error){
        soundState();
        if(error.name!=='AbortError'&&!score.error)notice(soundFailure);
      }
    };
    document.addEventListener('visibilitychange',()=>{if(document.hidden)score.pause()});
  }
  let qrRequest;
  function loadQR(){
    if(window.qrcode)return Promise.resolve(window.qrcode);
    if(!qrRequest){
      qrRequest=new Promise(resolve=>{
        const script=document.createElement('script');
        script.src='vendor/qrcode-1.4.4.js';
        script.onload=script.onerror=()=>{
          script.remove();
          qrRequest=null;
          resolve(window.qrcode);
        };
        document.head.append(script);
      });
    }
    return qrRequest;
  }
  function drawCode(make,link){
    const code=$('#code'), g=code.getContext('2d');
    if(!g||!make)return false;
    const qr=make(0,'M');
    qr.addData(link);qr.make();
    const count=qr.getModuleCount(), step=6;
    code.width=code.height=(count+8)*step;
    g.fillStyle='#fff';g.fillRect(0,0,code.width,code.height);
    g.fillStyle='#080b11';
    for(let y=0;y<count;y++)for(let x=0;x<count;x++)
      if(qr.isDark(y,x))g.fillRect((x+4)*step,(y+4)*step,step,step);
    return true;
  }
  function holdView(){
    queued=null;
    if(fetchingRim)pendingSplit=null;
    if(ready&&(goal!==zoom||resumeAfterLoad!==null))go(zoom,0);
  }
  function carinaDestination(profile,field){
    const target='void-sky://explore/carina';
    if(profile!=='field'&&profile!=='target')return null;
    if(profile==='target'||!Number.isFinite(field)||field<=0)return {href:target};
    const angle=Math.max(.1,Math.min(10,field));
    return {href:target+'?fov='+angle.toFixed(5),angle};
  }
  let handoffNumber=0;
  async function handoff() {
    holdView();
    const request=++handoffNumber;
    const route=carinaDestination(dialog.dataset.carinaLink,ready?fov:null);
    const link=$('#open-app'), help=$('#scan-help');
    $('.transfer-details').hidden=!route;
    link.removeAttribute('href');
    $('#copied').textContent='';
    $('#code').hidden=true;
    $('#framing').textContent=route?.angle
      ?'Carina Nebula · '+route.angle.toFixed(2)+'° field on iPhone'+(fov<.1?' (closest app view)':'')
      :'Carina Nebula · NGC 3324';
    if(!route){dialog.showModal();return}
    link.href=route.href;
    $('#scan').hidden=$('#scan span').hidden=false;
    help.textContent='Open in a compatible development build of VOID.';
    dialog.showModal();
    const make=await loadQR();
    if(!dialog.open||request!==handoffNumber)return;
    if(drawCode(make,route.href)){
      $('#scan span').hidden=true;
      $('#code').hidden=false;
      help.textContent='With a compatible build, scan the code or open on iPhone.';
    }else{
      $('#scan').hidden=true;
      help.textContent='QR code unavailable. Open on iPhone or use Search below.';
    }
  }
  // WebKit can reuse an image error for the same URL.
  let attempt=0;
  function retry(pic){
    const small=pic.parentElement.querySelector('source');
    const chosen=small&&matchMedia(small.media).matches;
    const url=new URL(chosen?small.srcset:pic.src,location.href);
    url.searchParams.set('retry',++attempt);
    if(chosen)small.srcset=url.href;
    else pic.src=url.href;
  }
  const capture=$('.capture img'), captureLink=$('.capture'), captureStatus=$('#capture-status');
  capture.hidden=false;
  capture.onerror=()=>{
    captureStatus.textContent='Retry iPhone capture';
    captureStatus.hidden=false;
    captureLink.setAttribute('aria-label','Retry iPhone capture');
  };
  capture.onload=()=>{
    captureStatus.hidden=true;
    captureLink.href=capture.src;
    captureLink.setAttribute('aria-label','Open the full iPhone capture');
  };
  captureLink.onclick=e=>{
    if(captureStatus.hidden)return;
    e.preventDefault();
    if(!capture.complete)return;
    captureStatus.textContent='Loading iPhone capture…';
    retry(capture);
  };
  function loadCapture(){
    if(!capture.hasAttribute('src'))capture.src=capture.dataset.src;
  }
  if('IntersectionObserver' in window&&location.hash!=='#iphone'){
    const watcher=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){watcher.disconnect();loadCapture()}
    },{rootMargin:'320px'});
    watcher.observe(capture);
    $('nav a[href="#iphone"]').addEventListener('click',loadCapture);
  }else loadCapture();
  if (dialog.showModal) {
    document.querySelectorAll('.transfer').forEach(button=>{button.onclick=handoff;button.hidden=false});
    $('#copy').onclick=async()=>{
      try{await navigator.clipboard.writeText('Cosmic Cliffs');$('#copied').textContent='Copied Cosmic Cliffs.'}
      catch{const selection=window.getSelection();selection.selectAllChildren($('#search-name'));$('#copied').textContent='Copy the selected name.'}
      if(dialog.open)$('#copied').scrollIntoView({block:'nearest'});
    };
  }
  if(!F || !ctx || !window.ResizeObserver){
    $('#guide-picture').hidden=false;
    $('#guide-picture source').srcset=$('#guide-picture source').dataset.srcset;
    $('#observation').src=$('#observation').dataset.src;
    return;
  }
  const guide=$('#guide'), observation=$('#observation'), plate=$('#plate');
  const features=$('#features'),lens=$('#lens'),lensCanvas=$('#lens canvas');
  const starLink=$('#star-link');
  if(starLink&&'decode' in Image.prototype&&CSS.supports('clip-path','circle(20px at 10px 10px)')){
    starLink.href='../telescope.html?field=carina&focus=star';
    starLink.querySelector('span').textContent='Compare the spikes with Roman';
  }
  const spots=Array.from(document.querySelectorAll('.spot'));
  const pages=Array.from(document.querySelectorAll('#guide-pages article'));
  const ruler=$('#ruler'), pins=Array.from(document.querySelectorAll('.pin'));
  const names={pillar:'Pillar','webb-star':'Star',mist:'Mist'};
  const markers=spots.map(({dataset:d})=>({name:names[d.id],x:+d.x,y:+d.y}));
  const markerAt=([x,y])=>markers.find(m=>m.x===x&&m.y===y);
  const nextMarker=()=>markers[(selected+1)%markers.length];
  let savedPoints=null;
  const initialPoints=()=>[[.193,.309],[.757,.315]];
  const web=/^https?:$/.test(location.protocol);
  let selected=0,measuring=false,points=initialPoints(),copyTimer,announcement;
  function locate(el,x,y) {
    el.style.setProperty('--u',(x*100)+'%');
    el.style.setProperty('--v',(y*100)+'%');
  }
  function drawDetail(){
    if(measuring||!observation.naturalWidth||!plate.clientWidth)return;
    const {x,y}=spots[selected].dataset;
    locate(lens,+x,+y);
    const size=lens.offsetWidth;
    if(!size)return;
    plate.style.setProperty('--radius',size/2+'px');
    const pixels=Math.round(size*Math.min(window.devicePixelRatio||1,2));
    const dw=size*observation.naturalWidth/(plate.clientWidth*2.35);
    lensCanvas.width=lensCanvas.height=pixels;
    const context=lensCanvas.getContext('2d');
    context.imageSmoothingQuality='high';
    context.drawImage(observation,x*observation.naturalWidth-dw/2,y*observation.naturalHeight-dw/2,dw,dw,0,0,pixels,pixels);
  }
  function inspect(index){
    selected=(index+spots.length)%spots.length;
    $('#see-scale span').textContent='Measure to '+nextMarker().name.toLowerCase();
    spots.forEach((el,i)=>{
      el.setAttribute('aria-pressed',i===selected);
      pages[i].hidden=selected!==i;
    });
    drawDetail();
  }
  // Invert the app’s gnomonic WCS. Rotation preserves angular distance.
  function sightline([x,y]){
    const w=F.webbField, u=x-w.referenceU,v=y-w.referenceV;
    const det=w.uEast*w.vNorth-w.vEast*w.uNorth;
    const a=(u*w.vNorth-v*w.uNorth)/det, b=(v*w.uEast-u*w.vEast)/det;
    const n=Math.hypot(a,b,1);
    return [a/n,b/n,1/n];
  }
  function measureSpans(){
    const matches=points.map(markerAt);
    const pair=$('#pair-label');
    pair.hidden=!matches.every(Boolean)||matches[0]===matches[1];
    ruler.toggleAttribute('data-pair',!pair.hidden);
    if(!pair.hidden)pair.querySelectorAll('span span').forEach((el,i)=>el.textContent=matches[i].name);
    $('#restore-points').hidden=!savedPoints;
    const [a,b]=points.map(sightline);
    // Chord at a common distance of 7,600 light-years (NASA, linked on Sources).
    const span=7600*Math.hypot(...a.map((c,i)=>c-b[i]));
    const value=span.toFixed(1);
    $('#reading').textContent=value;
    $('#units').textContent=value==='1.0'?'light-year':'light-years';
    const w=plate.clientWidth;
    points.forEach(([x,y],i)=>{
      const pin=pins[i];
      locate(pin,x,y);
      pin.style.setProperty('--inset',Math.max(0,12-x*w)-Math.max(0,12-(1-x)*w)+'px');
      pin.setAttribute('aria-label',(i?'End':'Start')+' point '+(i?'B':'A')+', '+Math.round(x*100)+'% across, '+Math.round(y*100)+'% down'+(matches[i]?', '+matches[i].name:''));
      ruler.querySelectorAll('line').forEach(line=>{
        line.setAttribute('x'+(i+1),x*100+'%');
        line.setAttribute('y'+(i+1),y*100+'%');
      });
    });
    clearTimeout(announcement);
    announcement=setTimeout(()=>{$('#spoken-distance').textContent=value+' '+$('#units').textContent+' projected at Carina’s distance.'},220);
  }
  const waiting=$('#guide-wait'), recovery=$('#guide-recovery'), retryGuide=$('#retry-guide');
  function mode(measure){
    measuring=measure;
    if(!recovery.hidden)return;
    $('#discover').setAttribute('aria-pressed',!measure);
    $('#measure').setAttribute('aria-pressed',measure);
    $('#features-copy').hidden=features.hidden=measure;
    $('#measurement').hidden=ruler.hidden=!measure;
    $('#share-guide span').textContent=measure?'Copy measurement link':'Copy feature link';
    if(measure)measureSpans();else inspect(selected);
  }
  spots.forEach((button,i)=>{
    locate(button,+button.dataset.x,+button.dataset.y);
    button.onclick=()=>inspect(i);
  });
  $('#previous').onclick=()=>inspect(selected-1);
  $('#next').onclick=()=>inspect(selected+1);
  $('#measure').onclick=()=>mode(true);
  $('#see-scale').onclick=()=>{
    // Preserve a free measurement when starting a guided one.
    const defaults=initialPoints();
    if(!points.every(markerAt)&&points.some(([x,y],i)=>x!==defaults[i][0]||y!==defaults[i][1])){
      savedPoints=points.map(p=>p.slice());
    }
    points=[markers[selected],nextMarker()].map(({x,y})=>[x,y]);
    mode(true);
    (waiting.hidden?pins[0]:$('#measure')).focus({preventScroll:true});
    if(plate.getBoundingClientRect().top<12)plate.scrollIntoView({block:'start'});
    else if($('#measurement .method').getBoundingClientRect().bottom>innerHeight&&plate.clientWidth<600){
      $('#guide-options').scrollIntoView({block:'start'});
    }
  };
  $('#restore-points').onclick=()=>{
    if(!savedPoints)return;
    points=savedPoints;savedPoints=null;measureSpans();
    pins[0].focus({preventScroll:true});
    plate.scrollIntoView({block:'start'});
  };
  $('#discover').onclick=()=>mode(false);
  $('#across').onclick=()=>{points=[[0,.5],[1,.5]];measureSpans()};
  $('#reset-rule').onclick=()=>{points=initialPoints();measureSpans()};
  let drag;
  function atPointer(e){
    const r=plate.getBoundingClientRect();
    return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)];
  }
  function reposition(i,x,y){
    points[i]=[x,y].map(n=>Math.round(clamp(n)*10000)/10000);
    measureSpans();
  }
  ruler.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    const idx=pins.indexOf(e.target.closest('.pin'));
    drag={id:e.pointerId,idx,x:e.clientX,y:e.clientY,point:points[idx]};
    if(idx>=0)pins[idx].setPointerCapture(e.pointerId);
  });
  function movePin(e){
    const {width,height}=plate.getBoundingClientRect();
    const {point:[u,v],x,y,idx}=drag;
    reposition(idx,u+(e.clientX-x)/width,v+(e.clientY-y)/height);
  }
  ruler.addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId&&drag.idx>=0)movePin(e);
  });
  ruler.addEventListener('pointercancel',()=>{drag=null});
  ruler.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.idx<0&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7){
      const [x,y]=atPointer(e);
      const d=points.map(([u,v])=>Math.hypot((x-u)*plate.clientWidth,(y-v)*plate.clientHeight));
      reposition(d[0]<d[1]?0:1,x,y);
    }else if(drag.idx>=0&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>2)movePin(e);
    drag=null;
  });
  pins.forEach((pin,i)=>pin.onkeydown=e=>{
    const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
    if(!dir||e.ctrlKey||e.altKey||e.metaKey)return;
    e.preventDefault();
    const step=e.shiftKey ? .05 : .01;
    reposition(i,points[i][0]+dir[0]*step,points[i][1]+dir[1]*step);
  });
  let plateObserver;
  function loadGuide(){
    plateObserver?.disconnect();
    if(observation.hasAttribute('src'))return;
    waiting.hidden=false;
    const small=$('#guide-picture source');
    small.srcset=small.dataset.srcset;
    observation.src=observation.dataset.src;
  }
  $('#guide-picture').hidden=false;
  document.querySelectorAll('a[href="#guide"]').forEach(el=>el.addEventListener('click',loadGuide));
  if('IntersectionObserver' in window && !/^#(guide|measure)/.test(location.hash)){
    plateObserver=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting))loadGuide();
    },{rootMargin:'65px'});
    plateObserver.observe(plate);
  }else loadGuide();
  observation.addEventListener('load',()=>{
    waiting.hidden=true;
    if(recovery.hidden){drawDetail();return}
    const returnFocus=recovery.contains(document.activeElement);
    recovery.hidden=true;
    $('#guide-options').hidden=$('.guide-step').hidden=false;
    $('#share-guide').hidden=!web;
    mode(measuring);
    if(returnFocus)$(measuring?'#measure':'#discover').focus({preventScroll:true});
  });
  observation.addEventListener('error',()=>{
    waiting.hidden=true;
    const restoreFocus=guide.contains(document.activeElement);
    features.hidden=ruler.hidden=$('#guide-options').hidden=true;
    $('#measurement').hidden=$('#share-guide').hidden=$('.guide-step').hidden=true;
    $('#features-copy').hidden=false;pages.forEach(el=>el.hidden=false);
    recovery.hidden=false;
    retryGuide.textContent='Retry photograph';
    retryGuide.removeAttribute('aria-disabled');
    if(restoreFocus)retryGuide.focus({preventScroll:true});
  });
  retryGuide.onclick=()=>{
    if(retryGuide.getAttribute('aria-disabled')==='true')return;
    retryGuide.setAttribute('aria-disabled','true');
    retryGuide.textContent='Loading photograph…';
    retry(observation);
  };
  new ResizeObserver(()=>requestAnimationFrame(()=>measuring?measureSpans():drawDetail())).observe(plate);
  $('#guide-options').hidden=$('.guide-step').hidden=false;
  mode(false);
  async function share(fragment){
    const link=new URL(location.pathname,location.origin);
    link.hash=fragment;
    try {
      await navigator.clipboard.writeText(link.href);
      clearTimeout(copyTimer);
      const label={compare:'Comparison',sky:'View',guide:'Feature',measure:'Measurement'}[fragment.split('-')[0]];
      $('#share-notice').textContent=label+' link copied.';
      copyTimer=setTimeout(()=>$('#share-notice').textContent='',3500);
    }catch{
      const field=$('#share-address');
      field.value=link.href;
      $('#share-fallback').showModal();field.focus();field.select();
    }
  }
  $('#share-guide').hidden=$('#share-view').hidden=!web;
  const viewKey=()=>comparing?'compare-'+curtain.value:'sky-'+Math.round(zoom*1000);
  function returnKey(){
    if(queued)return queued==='dive'?'sky-1000':queued;
    if(pendingSplit!==null)return 'compare-'+pendingSplit;
    const waiting=resumeAfterLoad||retryZoom;
    return waiting?'sky-'+Math.round(waiting*1000):viewKey();
  }
  const guideKey=()=>measuring
    ? 'measure-'+points.flat().map(n=>Math.round(n*10000)).join('-')
    : 'guide-'+spots[selected].dataset.id;
  $('#share-guide').onclick=()=>share(guideKey());
  $('#share-view').onclick=()=>{
    // Preserve requests that are waiting for a photograph or a retry.
    // During a normal animation the visitor can still capture the visible frame.
    if(!queued&&pendingSplit===null&&resumeAfterLoad===null&&!retryZoom)holdView();
    share(returnKey());
  };

  // Back restores this tab. Reload follows the original link.
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(!e.target.closest('a[href]:not(#dive,#open-app)'))return;
    const carina={sky:returnKey(),guide:guideKey(),selected};
    if(e.detail===0&&starLink?.contains(e.target))carina.restoreStarFocus=true;
    try{history.replaceState({...history.state,carina},'')}catch{}
  },true);
  const returning=performance.getEntriesByType('navigation')[0]?.type==='back_forward'&&history.state?.carina;
  function restoreSharedView(key=location.hash.slice(1),scroll=true){
    queued=null;
    const length=/^measure-(\d{1,5})-(\d{1,5})-(\d{1,5})-(\d{1,5})$/.exec(key);
    const feature=spots.findIndex(el=>key==='guide-'+el.dataset.id);
    if(feature>=0||length){
      if(length){
        const q=length.slice(1).map(Number);
        if(q.some(v=>v>10000))return;
        points=[[q[0]/10000,q[1]/10000],[q[2]/10000,q[3]/10000]];
        mode(true);
      }else{selected=feature;mode(false)}
      if(scroll){loadGuide();guide.scrollIntoView({block:'start'})}
      return;
    }
    const splitMatch=/^compare-(\d{1,3})$/.exec(key),skyMatch=/^sky-(\d{1,4})$/.exec(key);
    if(!splitMatch&&!skyMatch)return;
    if((skyMatch&&+skyMatch[1]>1000)||(splitMatch&&+splitMatch[1]>100))return;
    if(!ready){queued=key;return}
    clearRetry();
    if(scroll)sky.scrollIntoView({block:'start'});
    showCompare(false);
    pendingSplit=splitMatch?Number(splitMatch[1]):null;
    go(splitMatch?1:Number(skyMatch[1])/1000,0);
  }
  window.addEventListener('hashchange',e=>{
    const saved=history.state?.carina;
    if(saved){
      const reading=/^#(guide|measure)/.test(location.hash),phone=location.hash==='#iphone';
      restoreSharedView(reading?saved.guide:saved.sky,!phone);
      // Back can leave keyboard focus below the sky.
      const link=[...sky.querySelectorAll('a')].find(a=>a.href===e.oldURL);
      (reading?guide:phone?$('#iphone'):link)?.focus({preventScroll:true});
    }else if(location.hash==='#explore'&&goal)reset();
    else restoreSharedView();
  });
  if(returning){
    if(Number.isInteger(returning.selected)&&spots[returning.selected])inspect(returning.selected);
    restoreSharedView(returning.guide,false);
    queued=returning.sky;
    if(returning.restoreStarFocus)window.addEventListener('pageshow',()=>{
      if(document.activeElement===document.body&&starLink?.getClientRects().length){
        starLink.focus({preventScroll:true});
      }
    },{once:true});
  }else restoreSharedView();

  // Feather only inside the measured Webb footprint.
  function feather(plate) {
    const mask=document.createElement('canvas');
    const w=mask.width=plate.width,h=mask.height=plate.height;
    const g=mask.getContext('2d');
    g.drawImage(plate,0,0);
    g.globalCompositeOperation='destination-in';
    for(const [x,y] of [[w,0],[0,h]]) {
      const grad=g.createLinearGradient(0,0,x,y);
      for(let i=0;i<=20;i++){
        const t=i/20, alpha='rgba(0,0,0,'+smooth(t)+')';
        grad.addColorStop(.09*t,alpha);
        grad.addColorStop(1-.09*t,alpha);
      }
      g.fillStyle=grad;
      g.fillRect(0,0,w,h);
    }
    return mask;
  }
  const tried=new Set();
  async function photo(name){
    const src='assets/'+name;
    if(web&&window.ImageDecoder&&window.createImageBitmap){
      const cache=tried.has(src)?'reload':'default';
      tried.add(src);
      const response=await fetch(src,{cache});
      if(!response.ok)throw Error('Image unavailable');
      const blob=await response.blob();
      let decoder,image;
      try{
        decoder=new ImageDecoder({type:'image/webp',data:await blob.arrayBuffer()});
        image=(await decoder.decode()).image;
        return await createImageBitmap(image);
      }catch{return createImageBitmap(blob)}
      finally{image?.close();decoder?.close()}
    }
    const pic=new Image();
    pic.decoding='async';
    await new Promise((ok,fail)=>{pic.onload=ok;pic.onerror=fail;pic.src=src});
    try{await pic.decode();return await createImageBitmap(pic)}
    catch{return pic}
  }
  async function loadRim(){
    if(rim||fetchingRim)return;
    fetchingRim=true;
    try{
      rim=await photo('rim.webp?level=16');
      if(failedRim)notice('');
      failedRim=false;
    }catch{
      failedRim=goal>0;
      if(failedRim&&!retryZoom)notice('Roman detail is unavailable. Webb’s view still works.');
    }
    fetchingRim=false;
    paint();
  }
  async function detail(){
    if(!failedRim)loadRim();
    if(webb||fetchingWebb)return;
    fetchingWebb=true;
    let pic;
    try{
      pic=await photo(sky.clientWidth<=760?'webb-small.webp':'webb.webp');
    }catch{
      fetchingWebb=false;
      if(!goal)return;
      const requested=resumeAfterLoad??goal;
      const requestedSplit=pendingSplit;
      go(0,0);
      retryZoom=requested;
      pendingSplit=requestedSplit;
      notice('Webb’s view is unavailable. Try again when you’re connected.');
      diveLabel.textContent='Retry Webb view';
      return;
    }
    fetchingWebb=false;
    webb=feather(pic);
    pic.close?.();
    if(resumeAfterLoad!==null){
      const next=resumeAfterLoad;
      resumeAfterLoad=null;
      clearTimeout(loadingTimer);
      notice('');
      go(next,Math.max(120,(next-zoom)*1800));
    }else paint();
  }
  // Share one grid cell so changing the credit cannot reframe the sky.
  const credits={
    rim:['Roman · WFI','Visible + near-infrared',F.roman],
    both:['Roman WFI + Webb NIRCam','',F.roman+' / '+F.webb],
    webb:['Cosmic Cliffs · Webb NIRCam','Near-infrared',F.webb]
  };
  const captions=$('.captions'),label=captions.firstElementChild;
  function fill(node,lines){
    lines.forEach((line,i)=>node.children[i].textContent=line);
  }
  for(const lines of Object.values(credits)){
    const size=label.cloneNode(true);
    size.setAttribute('aria-hidden','true');
    for(const el of size.children)el.removeAttribute('id');
    fill(size,lines);
    captions.append(size);
  }
  function describe(state) {
    if(current===state)return;
    current=state;
    const roman=state==='roman'||state==='rim',both=state==='both'||state==='split';
    fill(label,state==='roman'?[credits.rim[0],'',F.roman]:both?credits.both:credits[state]);
    $('#source-link').href=roman?'sources.html#roman':both?'sources.html':'sources.html#webb';
    const desc=state==='rim'?'Roman’s Cosmic Cliffs through seven visible and near-infrared filters.':
      state==='split'?'The Cosmic Cliffs. Roman on the left, Webb on the right. Each photograph combines several filters.':
      roman?'Roman’s view of Gum 31 in the Carina Nebula. Young stars light up a cavity in the gas.':
      both?'Webb’s Cosmic Cliffs appear along the rim of the cavity in Roman’s wider view.':
      'The Cosmic Cliffs through Webb’s six near-infrared filters. Jagged pillars of amber dust rise into a field of blue light.';
    canvas.setAttribute('aria-label',desc);
    $('#description').textContent=desc;
  }
  function fitMarker(){
    if(zoom>.065)return;
    const text=intro.getBoundingClientRect(), marker=target.getBoundingClientRect();
    const crowded=text.top<marker.bottom && text.bottom>marker.top &&
      text.left<marker.right && text.right>marker.left;
    if(crowded&&document.activeElement===target)dive.focus({preventScroll:true});
    sky.classList.toggle('crowded',crowded);
  }
  function paint() {
    if(!ready||!overview.naturalWidth)return;
    const w=sky.clientWidth,h=sky.clientHeight;
    if(!w||!h)return;
    const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(5500000/(w*h)));
    const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
    if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
    const compact=w<=760&&h>=w;
    const [ax,ay]=F.anchor;
    const initialX=compact?.435:.665, initialY=compact?.395:.605;
    const move=smooth(zoom/.65);
    const tx=mix(initialX,.5,move),ty=mix(initialY,.5,move);
    // All crops share a 2,000 × 1,244 frame.
    const [u,v,iw0,ih0]=overview===backup?[0,0,6000,3731]:
      overview.currentSrc.includes('sky-portrait')?[2100,1870,1860,1800]:[720,1260,3540,2370];
    const sx=u/3,sy=v*1244/3731,sw=iw0/3,sh=ih0*1244/3731;
    const nominal=Math.max(w/1040,h/(compact?526:685));
    const opening=Math.max(nominal,
      w*initialX/(ax-sx),w*(1-initialX)/(sx+sw-ax),
      h*initialY/(ay-sy),h*(1-initialY)/(sy+sh-ay));
    maxZoom=(compact?9:16)*(nominal/opening);
    const scale=opening*maxZoom**zoom;
    const span=h/scale;
    fov=2*Math.atan(span/(2*F.pxPerRadian))*180/Math.PI;
    const alpha=webb?Math.min(smooth(zoom/.15),smooth(Math.log(F.start/fov)/Math.log(F.start/F.full))):0;
    const x=w*tx-scale*ax,y=h*ty-scale*ay;
    ctx.setTransform(pw/w*scale,0,0,ph/h*scale,pw/w*x,ph/h*y);
    ctx.globalAlpha=1;
    ctx.imageSmoothingEnabled=true;
    ctx.fillStyle='#07090f';
    ctx.fillRect(-x/scale-2,-y/scale-2,w/scale+4,h/scale+4);
    ctx.drawImage(overview,sx,sy,sw,sh);
    // Roman DZI level 16 centre, only when it covers the complete viewport.
    const left=21248/45680*2000,top=18944/28406*1244,iw=2560/45680*2000,ih=2560/28406*1244;
    if(rim && -x/scale>left && -y/scale>top && (w-x)/scale<left+iw && (h-y)/scale<top+ih) {
      ctx.drawImage(rim,left,top,iw,ih);
    }
    const canCompare=Boolean(rim&&webb&&zoom>=.998);
    const offerComparison=Boolean(webb&&zoom>=.998);
    if(!offerComparison && (document.activeElement===compare || document.activeElement===curtain)){
      const destination=slider.getClientRects().length ? slider : $('#in');
      destination.focus();
    }
    compare.hidden=!offerComparison;
    sky.classList.toggle('can-compare',offerComparison);
    if(offerComparison&&!comparing){
      const label=canCompare?'Compare views':fetchingRim?'Loading Roman…':'Retry comparison';
      if(compare.querySelector('span').textContent!==label)compare.querySelector('span').textContent=label;
      compare.setAttribute('aria-disabled',String(!canCompare&&fetchingRim));
    }
    if(canCompare&&pendingSplit!==null){
      curtain.value=pendingSplit;
      pendingSplit=null;showCompare(true);
      if(document.activeElement===compare)curtain.focus();
    }
    if(!canCompare&&comparing)showCompare(false);
    const t=comparing?Number(curtain.value):0;
    if(alpha>0){
      ctx.save();
      if(comparing){
        split.style.setProperty('--division',t+'%');
        split.style.setProperty('--edge',w*t/100+'px');
        const clearance=Number.parseFloat(getComputedStyle($('.side-roman')).left)+116;
        $('.side-roman').hidden=w*t/100<clearance;
        $('.side-webb').hidden=w*(1-t/100)<clearance;
        curtain.setAttribute('aria-valuetext',t+'% Roman and '+(100-t)+'% Webb');
        curtain.setAttribute('aria-description','Left '+t+'% Roman, right '+(100-t)+'% Webb.');
        ctx.beginPath();
        ctx.rect((w*t/100-x)/scale,-y/scale,w/scale,h/scale);
        ctx.clip();
      }
      ctx.globalAlpha=alpha;
      ctx.scale(2000,1244);
      ctx.transform(...F.matrix);
      ctx.drawImage(webb,0,0,1,1);
      ctx.restore();
    }
    // Keep Roman credited unless all four corners are inside opaque Webb.
    const [a,b,c,d,e,f]=F.matrix;
    const allWebb=alpha===1&&[0,w].every(cx=>[0,h].every(cy=>{
      const u=(cx-x)/scale/2000-e,v=(cy-y)/scale/1244-f;
      const i=(u*d-v*c)/(a*d-b*c),j=(v*a-u*b)/(a*d-b*c);
      return Math.min(i,j,1-i,1-j)>.09;
    }));
    describe(t===100?'rim':t?'split':allWebb?'webb':alpha>0?'both':'roman');
    sky.style.setProperty('--x',tx*100+'%');sky.style.setProperty('--y',ty*100+'%');
    sky.style.setProperty('--veil',1-smooth(zoom/.15));
    sky.style.setProperty('--pin',1-smooth((zoom-.035)/.1));
    const away=zoom>.065;
    if(away!==mixed){
      const from=document.activeElement;
      mixed=away;
      $('.journey').hidden=!away;
      if(away&&(intro.contains(from)||target===from))$('#return').focus({preventScroll:true});
      intro.inert=target.inert=away;
      if(!away&&$('.journey').contains(from))dive.focus({preventScroll:true});
      if(!away)fitMarker();
    }
    slider.value=Math.round(1000*zoom);
    slider.style.setProperty('--position',zoom*100+'%');
    const magnification=(maxZoom**zoom).toFixed(1);
    slider.setAttribute('aria-valuetext',magnification+' times');
    // Some browsers expose the raw range (0–1000) even with aria-valuetext.
    slider.setAttribute('aria-description','Magnification '+magnification+'× of '+Number(maxZoom.toFixed(1))+'×.');
    $('#out').setAttribute('aria-disabled',zoom===0);
    $('#in').setAttribute('aria-disabled',zoom===1);
    $('#reset').setAttribute('aria-disabled',zoom===0);
    $('#how span').textContent=zoom>.005?magnification+'×   ·   '+fov.toFixed(3)+'° high':'Scroll or pinch to zoom';
  }
  function clearRetry(){
    if(!retryZoom)return;
    retryZoom=0;
    diveLabel.textContent='Zoom to the cliffs';
    notice('');
  }
  function go(to,ms=220) {
    cancelAnimationFrame(frame);
    if(to<=0)clearRetry();
    if(retryZoom){
      slider.value=Math.round(1000*zoom);
      notice('Webb’s view is unavailable. Choose “Retry Webb view”.');
      return;
    }
    let start=zoom;
    goal=clamp(to);
    if(goal!==1)pendingSplit=null;
    if(goal>0)detail();
    if(!webb&&goal>.145){
      if(resumeAfterLoad===null)loadingTimer=setTimeout(()=>notice('Loading Webb’s view…',true),200);
      resumeAfterLoad=goal;
      goal=.145;
      ms=Math.min(ms,260);
    }else if(resumeAfterLoad!==null){
      clearTimeout(loadingTimer);resumeAfterLoad=null;notice('');
    }
    const end=goal;
    if(!ms||motion.matches||start===end){zoom=goal;paint();return}
    const time=performance.now();
    function tick(now) {
      const t=motion.matches?1:clamp((now-time)/ms);
      zoom=t===1?end:mix(start,end,smooth(t));
      paint();
      if(t<1)frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  function watchOrientation(){
    if(overview===backup)return;
    const source=$('.field source'), media=matchMedia(source.media);
    const initial=img.currentSrc.includes('sky-portrait');
    const next=initial?img.src:source.srcset;
    source.media=initial?'all':'not all';
    let alternate;
    function select(){
      if(media.matches===initial){overview=img;paint();return}
      if(alternate){
        if(alternate.naturalWidth){overview=alternate;paint()}
        return;
      }
      alternate=new Image();
      alternate.onload=select;
      alternate.onerror=()=>{alternate=null};
      alternate.src=next;
    }
    media.addEventListener('change',select);
  }
  const reset=()=>go(0,1050);
  document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',async e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
    queued=null;
    if(a.hash==='#explore'){if(ready)reset()}
    else if(document.fullscreenElement===sky){
      e.preventDefault();
      try{await document.exitFullscreen();a.click()}
      catch{notice('Exit full screen to follow this link.')}
    }
  }));
  function start() {
    if(ready||!overview.naturalWidth)return;
    ready=true;
    watchOrientation();
    paint();
    canvas.hidden=false;
    img.hidden=true;
    sky.classList.add('ready');
    document.querySelectorAll('.interactive').forEach(el=>el.hidden=false);
    $('#return').onclick=$('#reset').onclick=reset;
    dive.onclick=target.onclick=ev=>{
      ev.preventDefault();
      const to=ev.currentTarget===dive&&retryZoom?retryZoom:1;
      if(ev.currentTarget===target)pendingSplit=null;
      clearRetry();
      go(to,1950);
    };
    $('#out').onclick=()=>go(goal-.125);
    $('#in').onclick=()=>go(goal+.125);
    slider.oninput=()=>go(Number(slider.value)/1000,0);
    const expand=$('#expand');
    if(document.fullscreenEnabled&&sky.requestFullscreen){
      expand.hidden=false;
      expand.onclick=async()=>{
        try{await(document.fullscreenElement?document.exitFullscreen():sky.requestFullscreen())}
        catch{notice('Full screen is unavailable in this window.')}
      };
      document.addEventListener('fullscreenchange',()=>{
        expand.title=document.fullscreenElement?'Exit full screen':'Full screen';
        expand.setAttribute('aria-label',expand.title);
        expand.querySelector('use').setAttribute('href',document.fullscreenElement?'#shrink':'#enlarge');
        paint();
      });
    }
    document.addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||dialog.open||e.target.closest('header,footer,#iphone,#guide,dialog')||sky.getBoundingClientRect().bottom<(sky.contains(e.target)?0:sky.clientHeight*.65))return;
      if(['+','='].includes(e.key))go(goal+.125);
      else if(['-','_'].includes(e.key))go(goal-.125);
      else if(e.key==='0'||(e.key==='Escape'&&!document.fullscreenElement))reset();
      else if(e.target===slider){
        if(['ArrowLeft','ArrowDown'].includes(e.key))go(goal-.0625,100);
        else if(['ArrowRight','ArrowUp'].includes(e.key))go(goal+.0625,100);
        else if(e.key==='Home')reset();
        else if(e.key==='End')go(1,900);
        else return;
      }else return;
      e.preventDefault();
    });
    sky.addEventListener('wheel',e=>{
      if(e.metaKey||dialog.open||e.target.closest('header,.console,.journey')||Math.abs(e.deltaY)<Math.abs(e.deltaX))return;
      if(!e.ctrlKey&&(sky.getBoundingClientRect().top < -3 || e.target.closest('header, .console')))return;
      const delta=e.deltaY*(e.ctrlKey?-6:e.deltaMode===1?16:e.deltaMode===2?300:1);
      if((goal===1&&delta>0)||(goal===0&&delta<0)){
        if(e.ctrlKey)e.preventDefault();
        return;
      }
      e.preventDefault();
      go(goal+Math.max(-.2,Math.min(.2,delta/930)),e.ctrlKey?0:120);
    },{passive:false});
    const distance=ts=>Math.hypot(ts[0].clientX-ts[1].clientX,ts[0].clientY-ts[1].clientY);
    // One finger scrolls, two zoom.
    let pinch=null;
    sky.addEventListener('touchstart',e=>{
      if(pinch){pinch.done=true;return}
      if(e.touches.length!==2||!e.cancelable)return;
      const low=$('.mast').getBoundingClientRect().bottom;
      const high=$('.console').getBoundingClientRect().top;
      const touches=Array.from(e.touches);
      if(touches.some(t=>!sky.contains(t.target)||t.clientY<=low||t.clientY>=high||
        t.target.closest('header,a,button:not(#target),input,.console,.journey,#split')))return;
      e.preventDefault();
      pinch={ids:new Set(touches.map(t=>t.identifier)),span:Math.max(1,distance(touches)),zoom};
      go(zoom,0);
    },{passive:false});
    sky.addEventListener('touchmove',e=>{
      if(!pinch||pinch.done||e.touches.length!==2||!e.cancelable)return;
      e.preventDefault();
      go(pinch.zoom+Math.log2(distance(e.touches)/pinch.span)/Math.log2(maxZoom),0);
    },{passive:false});
    function finishPinch(e){
      if(!pinch)return;
      // Ignore a tap from the pinch itself, never an unrelated release.
      for(const touch of e.changedTouches){
        if(!pinch.ids.delete(touch.identifier))continue;
        if(e.cancelable)e.preventDefault();
        pinch.done=true;
      }
      if(!pinch.ids.size||!e.touches.length)pinch=null;
    }
    sky.addEventListener('touchend',finishPinch,{passive:false});
    sky.addEventListener('touchcancel',finishPinch);
    new ResizeObserver(()=>requestAnimationFrame(paint)).observe(sky);
    const creditLine=$('#credit-line'),controls=$('.console');
    function fitLabels(){
      sky.classList.toggle('large-type',parseFloat(getComputedStyle(creditLine).fontSize)>15);
      fitMarker();
      sky.style.setProperty('--compare-lift',controls.offsetHeight+'px');
    }
    fitLabels();
    const labels=new ResizeObserver(()=>requestAnimationFrame(fitLabels));
    for(const el of [intro,target,sky,creditLine,controls])labels.observe(el);
    if(queued==='dive'){queued=null;notice('');go(1,1950)}
    else if(queued)restoreSharedView(queued,!returning);
  }
  let backup;
  if(!img.complete)setTimeout(()=>{
    if(!ready&&!backup?.complete&&!$('.notice').textContent)notice('Loading Carina…',true);
  },500);
  diveLabel.textContent='Zoom to the cliffs';
  // The load event can precede WebKit's first drawable WebP frame.
  // Keep the calibrated picture in place until its pixels are available.
  let overviewRequest=0;
  async function useOverview(photo){
    const request=++overviewRequest;
    try{await photo.decode?.()}
    catch{
      // A picture source may have changed during rotation or a retry.
      if(!photo.complete||!photo.naturalWidth)return;
    }
    if(request!==overviewRequest||!photo.naturalWidth)return;
    overview=photo;
    if(ready){paint();return}
    diveLabel.textContent='Zoom to the cliffs';
    notice('');
    start();
  }
  function loadBackup(){
    if(backup){
      if(backup.naturalWidth)useOverview(backup);
      return;
    }
    img.hidden=true;
    backup=new Image();
    backup.onload=()=>{if(!img.naturalWidth)useOverview(backup)};
    backup.onerror=()=>{
      if(img.naturalWidth)return;
      if(ready){notice('The wide photograph is unavailable. Reload to try again.');return}
      // Retrying the photograph should resume the requested view. New
      // navigation can still replace or cancel that request before start().
      diveLabel.textContent='Retry Carina';
      notice('Carina’s photograph is unavailable.');
      dive.onclick=e=>{
        e.preventDefault();
        if(!backup?.complete)return;
        diveLabel.textContent='Loading Carina…';
        notice('');
        backup=null;
        retry(img);
      };
    };
    backup.src='assets/roman-small.webp';
  }
  img.addEventListener('load',()=>useOverview(img));
  img.addEventListener('error',loadBackup);
  dive.onclick=e=>{
    e.preventDefault();queued='dive';notice('Loading Carina…',true);
  };
  if(img.complete){
    if(img.naturalWidth)useOverview(img);else loadBackup();
  }
})();
