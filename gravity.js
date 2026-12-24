'use strict';
(()=>{
 const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s));
 const model=window.VoidKepler;
 if(!model||typeof window.s2Drawing!=='function'||!window.history?.replaceState)return;
 const draw=window.s2Drawing($('model'),model);
 const format=new Intl.NumberFormat('en-GB',{maximumSignificantDigits:3});
 const chapters=['ring','stars','orbit'];
 const firstFamily=$('mean'),crop=$('cluster'),large=crop.querySelector('img');
 const v=$('stars').querySelector('video'),vlt=$('vlt-time'),play=$('vlt-play');
 const range=$('phase'),run=$('orbit-play');
 const notes=$('notes'),share=$('share-sheet');
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
 const groups=[
  ['How certain is the ring?','Thousands of images fit the same radio data. Try group 4. Can you still see a ring?','Radio image of a thick orange ring with bright patches around a dark centre.'],
  ['Start at the lower right.','The ring closes around a dark centre. Look for the bright patch low on the right, then try group 2.','A bright lower-right patch on a thick ring. A short chart highlights the first group.'],
  ['Look at the top edge.','The brightest light now sits higher. Both pictures fit the same observations of Sagittarius A*.','The upper-right part of the ring is particularly bright. The second bar is tallest.'],
  ['A third ring.','This time the left edge stands out. A ring keeps appearing, even when the brightest patches shift.','A ring with prominent bright regions along the left and lower right. The third bar is shorter.'],
  ['Where did the ring go?','This group also fits the data. The short yellow bar shows how few images belong to it.','Diffuse light with bright areas and no clear central hole. The fourth bar is the shortest.']
 ];
 const set=(node,key,value)=>{if(node.getAttribute(key)!==String(value))node.setAttribute(key,value)};
 const text=(node,s)=>{if(node.textContent!==String(s))node.textContent=s};
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const top=()=>window.scrollTo({top:0,left:0,behavior:'instant'});
 const link=()=>document.querySelector('.chapters [aria-current]');
 const progress=el=>el.style.setProperty('--level',((el.valueAsNumber-Number(el.min))/(Number(el.max)-Number(el.min))*100)+'%');
 function icon(button,playing,noun){
  set(button.querySelector('use'),'href',playing?'#pause':'#triangle');
  set(button,'aria-label',(playing?'Pause ':'Play ')+noun);
 }
 let act='ring',family=0,frame=1,detail=false,phase=-10000,ticking=0,playing=false,compare=false;
 let ready=false,dead=false,primed=false,replacing=false,saveTimer=0,seen=false;
 let focusFrom=null,afterClose=null;
 const signed=x=>x<0?'−'+Math.abs(x):x>0?'+'+x:'0';
 const activeDialog=()=>notes.open?notes:share.open?share:null;
 function encode(){
  if(act==='ring')return 'ring'+(family?'-'+family:'');
  if(act==='stars')return compare?'stars-'+frame+'-start':'stars'+(frame===1?'':'-'+frame);
  return detail?'pass-'+phase:phase===-10000?'orbit':phase===0?'orbit-near':'orbit-'+phase;
 }
 function decode(hash){
  // Keep the visible first frame and the frame behind Return together.
  const pair=/^stars-([1-9]\d{0,2})-start$/.exec(hash);
  if(pair&&Number(pair[1])<=102)return {key:'stars',value:Number(pair[1]),compare:true};
  const m=/^(ring|stars|orbit|pass)(?:-(-?\d{1,5}|near))?$/.exec(hash);
  if(!m)return null;
  const k=m[1],n=m[2]==='near'&&k==='orbit'?0:Number(m[2]);
  if(k==='ring')return {key:k,value:n>=1&&n<=4?n:0};
  if(k==='stars')return {key:k,value:n>=1&&n<=102?n:1};
  return {key:'orbit',close:k==='pass',value:Math.abs(n)<=10000?n:-10000};
 }
 function save(){
  clearTimeout(saveTimer);saveTimer=0;
  if(!seen||activeDialog()||replacing)return;
  document.body.dataset.selection=encode();
  const fragment='#'+encode();
  if(fragment===location.hash)return;
  try{history.replaceState({question:history.state?.question,view:encode()},'',fragment)}catch{/* file readers can restrict fragments */}
 }
 function settle(){clearTimeout(saveTimer);saveTimer=setTimeout(save,170)}
 // The URL and caption describe the visitor's choice, never the last download.
 const panelFile='gravity/eso2208-eht-mwb.jpg';
 let panel=null,previewState='',detailState='';
 function paintGroup(){
  const status=$('eht-status');
  const failed=previewState==='error'&&detailState==='error';
  let message='';
  if(!family){
   firstFamily.hidden=firstFamily.complete&&!firstFamily.naturalWidth;
   if(firstFamily.hidden)message='Average unavailable. Choose a group below.';
  }else{
   firstFamily.hidden=true;
   if(panel){
    panel.alt=groups[family][2];
    if(crop.firstElementChild!==panel)crop.replaceChildren(panel);
   }else message=failed?'Image unavailable. Choose group '+family+' again to retry.':'Loading group '+family+'…';
  }
  crop.hidden=!family||!panel;
  text(status,message);status.hidden=!message;
 }
 function showTiles(image){
  for(const tile of all('.switches .part')){
   const thumb=image.cloneNode();thumb.alt='';tile.replaceChildren(thumb);
  }
 }
 function loadPanel(hd){
  if(hd)detailState='loading';else previewState='loading';
  const image=new Image();
  image.onload=()=>{
   if(hd)detailState='ready';else previewState='ready';
   if(hd||!panel)panel=image;
   if(!hd||previewState==='error')showTiles(image);
   paintGroup();
  };
  image.onerror=()=>{
   if(hd)detailState='error';else previewState='error';
   if(!hd&&panel)showTiles(panel);
   paintGroup();
  };
  image.src=hd?large.dataset.file:panelFile;
 }
 function showGroup(n){
  family=n;
  const [question,answer]=groups[n];
  for(const b of all('[data-family]'))set(b,'aria-pressed',Number(b.dataset.family)===n);
  text($('radio-title'),question);text($('radio-answer'),answer);
  text($('group-label'),n?'Group '+n:'Average');
  text($('ring-method'),n?'Group average · Crop':'Reconstruction');
  $('ring-credit').href='https://www.eso.org/public/images/eso2208-eht-mw'+(n?'b':'a')+'/';
  if(n){
   crop.style.setProperty('--col',String(n-1));
   if(previewState==='error'&&detailState==='error')loadPanel(false);
   if(!detailState||(!panel&&detailState==='error'))loadPanel(true);
  }
  paintGroup();
 }
 function readyPhotos(){
  firstFamily.onload=firstFamily.onerror=paintGroup;
  loadPanel(false);
  all('[data-family]').forEach(b=>b.onclick=()=>{showGroup(+b.dataset.family);save()});
  $('ring').querySelector('.switches').hidden=false;
  paintGroup();
 }
 function currentFrame(){
  const visible=compare?1:frame;
  text($('frame-index'),visible);
  text($('scrub-context'),compare?'Return to '+frame:'Frame order only');
  vlt.value=String(visible);progress(vlt);
  set(vlt,'aria-valuetext','Frame '+visible+' of 102'+(compare?', return to frame '+frame:''));
  text($('sequence-label'),compare?'First frame':'Time-lapse');
  const button=$('compare');
  const action=compare?'Return':frame===1?'See end':'See start';
  const label=compare?'Return to frame '+frame:frame===1?'See end, jump to frame 102':'See start, compare with frame 1';
  text(button,action);set(button,'aria-label',label);set(button,'title',label);
  set(button,'aria-pressed',compare);
 }
 function flip(on){
  compare=on;
  document.querySelector('.first-frame').hidden=!on;
  currentFrame();
 }
 function pauseMovie(){
  if(!v.paused){
   v.pause();
   if(!v.seeking){frame=clamp(Math.floor(v.currentTime*12)+1,1,102);currentFrame()}
  }
  icon(play,false,'time-lapse');
 }
 function seek(f){
  frame=clamp(Math.round(f),1,102);currentFrame();
  if(!ready||dead)return;
  const seconds=(frame-1+.33)/12;
  if(Math.abs(v.currentTime-seconds)>.001)v.currentTime=seconds;
 }
 function prime(){
  if(primed)return;
  primed=true;
  v.src='gravity/naco.mp4';
  v.preload='auto';v.muted=true;
  v.load();
 }
 function movieControls(){
  const message=$('vlt-status'),still=document.querySelector('.standin');
  v.addEventListener('loadedmetadata',()=>{ready=true;seek(frame)});
  v.addEventListener('loadeddata',()=>{
   dead=false;message.hidden=true;
   v.hidden=false;still.hidden=true;
   $('vlt-controls').hidden=false;
  });
  v.addEventListener('error',()=>{
   dead=true;v.hidden=true;still.hidden=false;
   $('vlt-controls').hidden=true;
   message.innerHTML='Film unavailable. <a href="#still-sequence">See the three stills below.</a>';
   message.hidden=false;
  });
  v.addEventListener('play',()=>{if(act!=='stars'||document.hidden){pauseMovie();return}icon(play,true,'time-lapse')});
  v.addEventListener('timeupdate',()=>{
   if(!v.paused&&act==='stars'&&!v.seeking){frame=clamp(Math.floor(v.currentTime*12)+1,1,102);currentFrame()}
  });
  v.addEventListener('pause',()=>{icon(play,false,'time-lapse')});
  v.addEventListener('ended',()=>{if(act==='stars'){frame=102;currentFrame();save()}});
  play.onclick=async()=>{
   if(compare)flip(false);
   if(!v.paused){pauseMovie();save();return}
   if(frame>=102||v.ended)seek(1);
   try{await v.play()}catch(e){
    if(e.name==='AbortError'||dead)return;
    text(message,'Use the frame slider to step through the film.');message.hidden=false;
   }
  };
  vlt.oninput=()=>{const value=vlt.valueAsNumber;pauseMovie();if(compare)flip(false);seek(value);settle()};
  vlt.onchange=save;
  vlt.onpointerdown=()=>{pauseMovie();if(compare)flip(false)};
  $('compare').onclick=()=>{
   const end=!compare&&frame===1;
   pauseMovie();
   if(end)seek(102);else flip(!compare);
   save();
  };
 }
 function timeLabel(days){
  if(Math.abs(days)<.01)return 'Closest pass';
  const f=Math.abs(days);
  const q=f>=365?Math.round(f/model.year*100)/100:Math.round(f*10)/10;
  return (q+' '+(f>=365?'yr':'d'))+(days<0?' before':' after');
 }
 const minimumSpeed=model.point(model.P/2).v,maximumSpeed=model.point(0).v;
 function orbitFrame(x,close=detail){
  const change=detail!==close;
  detail=close;phase=clamp(Math.round(x),-10000,10000);
  const days=(detail?30:model.P/2)*phase/10000;
  const {r,v:speed}=model.point(days);
  draw(days,detail);
  const dist=format.format(r),vel=format.format(speed),clock=timeLabel(days);
  text($('distance'),dist);text($('speed'),vel);
  const factor=format.format(speed/minimumSpeed);
  text($('ratio'),factor+'×');
  $('pace').style.setProperty('--fill',(100*speed/maximumSpeed).toFixed(2)+'%');
  $('pace').hidden=false;
  text($('orbit-clock'),clock);
  range.value=String(phase);progress(range);
  set(range,'aria-valuetext',clock+', '+dist+' astronomical units, '+vel+' kilometres a second, '+factor+' times the speed at the far end');
  text($('model-description'),'S2 is '+dist+' astronomical units from the centre at '+vel+' kilometres a second. '+clock+'.');
  const near=phase===0,far=!detail&&Math.abs(phase)===10000;
  for(const button of all('[data-place]')){
   const key=button.dataset.place;
   if(key!=='pass')set(button,'aria-pressed',key==='far'?far:near);
   if(key==='pass'){
    text(button,detail?'16 years':'60 days');
    set(button,'aria-label',detail?'16 years, return to the full orbit':'60 days, slow down the closest approach');
   }
  }
  const caption=detail?'Each dot marks five days.':near?'Try 60 days around this turn.':far?'Choose Closest to see S2 speed up.':'S2 speeds up as it falls inward.';
  text($('orbit-copy'),caption);
  if(change||!run.hasAttribute('aria-label'))icon(run,playing,detail?'close pass':'orbit');
 }
 function stopOrbit(){
  cancelAnimationFrame(ticking);playing=false;
  icon(run,false,detail?'close pass':'orbit');
 }
 function startOrbit(){
  if(playing){stopOrbit();save();return}
  if(phase>=9999)orbitFrame(-10000);
  const start=phase,begin=performance.now(),duration=detail?12000:22000;
  playing=true;icon(run,true,detail?'close pass':'orbit');
  const tick=now=>{
   if(!playing)return;
   const x=start+20000*Math.max(0,now-begin)/duration;
   orbitFrame(x);
   if(x>=10000){stopOrbit();save();return}
   ticking=requestAnimationFrame(tick);
  };
  ticking=requestAnimationFrame(tick);
 }
 function tether(){
  run.onclick=startOrbit;
  for(const b of all('[data-place]')){
   b.onclick=()=>{
    stopOrbit();
    if(b.dataset.place==='near')orbitFrame(0);
    else if(b.dataset.place==='far')orbitFrame(-10000,false);
    else if(detail)orbitFrame(0,false);
    else orbitFrame(-10000,true);
    save();
   };
  }
  range.onpointerdown=stopOrbit;
  range.oninput=()=>{stopOrbit();orbitFrame(range.valueAsNumber);settle()};
  range.onchange=save;
  range.onkeydown=e=>{
   if(e.metaKey||e.ctrlKey||e.altKey)return;
   const delta={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];
   if(!delta)return;
   e.preventDefault();stopOrbit();orbitFrame(phase+delta*(e.shiftKey?10:100));settle();
  };
 }
 function pause(){stopOrbit();pauseMovie()}
 function choose(route){
  replacing=true;clearTimeout(saveTimer);saveTimer=0;pause();act=route.key;
  document.body.dataset.act=act;
  for(const key of chapters){
   const a=document.querySelector('.chapters a[href="#'+key+'"]');
   if(key===act)set(a,'aria-current','step');else a.removeAttribute('aria-current');
   $(key).hidden=key!==act;
  }
  if(act==='ring')showGroup(route.value);
  if(act==='stars'){seek(route.value);flip(Boolean(route.compare));prime()}
  if(act==='orbit')orbitFrame(route.value,route.close);
  document.body.dataset.selection=encode();
  document.title=({ring:'Sagittarius A*',stars:'Stars in motion',orbit:'The orbit of S2'})[act]+' · VOID Astra';
  replacing=false;
 }
 function routeTo(key){
  suspend();
  const now=key===act;
  if(!now||!decode(location.hash.slice(1))&&location.hash){
   const dest=key==='ring'?{key,value:family}:key==='stars'?{key,value:frame,compare}:{key,value:phase,close:detail};
   choose(dest);
   try{history.pushState({question:history.state?.question,view:encode()},'','#'+encode())}catch{location.hash=encode()}
  }
  top();link().focus({preventScroll:true});
 }
 function reveal(id){
  const target=$(id);if(!target)return;
  if(target.tagName==='DETAILS')target.open=true;
  const el=target.tagName==='DETAILS'?target.querySelector('summary'):target;
  el.tabIndex=el.tagName==='SUMMARY'?0:-1;el.focus({preventScroll:true});target.scrollIntoView({block:'start'});
 }
 function sync(){
  if(history.state?.sheet){
   if(!activeDialog())showSheet(history.state.sheet,true,history.state.fromSweep===true);
   return;
  }
  if(activeDialog()){finish();return}
  const key=location.hash.slice(1);
  const dest=decode(key);
  if(dest||!key){choose(dest||{key:'ring',value:0});top();return}
  if(['stage','sweep','measure','records','groups','read','numbers','still-sequence','record-ring','record-stars','record-orbit'].includes(key))reveal(key);
 }
 function showSheet(which,restore=false,fromSweep=false){
  pause();
  // The comparison has its own URL and Resume token, independent of the orbit clock.
  const selected=document.body.dataset.selection;
  const interval=fromSweep||/^sweep(?:-(?:[1-9]|1\d|2[0-4]))?$/.test(selected);
  const key=interval?'sweep-'+$('months').valueAsNumber:encode();
  if(!interval)save();
  else if(fromSweep&&selected!==key&&selected!=='sweep'&&!restore){
   document.body.dataset.selection=key;
   try{history.pushState({question:history.state?.question,view:key},'','#'+key)}catch{}
  }
  if(activeDialog()||!['share-sheet','notes'].includes(which))return;
  const dialog=$(which);
  focusFrom=which==='notes'?$('notes-trigger'):fromSweep?$('share-sweep'):$('copy-view');
  if(which==='notes')$('record-content').append($('record-'+(interval?'orbit':act)));
  else{
   const publicHost=location.protocol==='https:'&&['voidastra.com','www.voidastra.com'].includes(location.hostname);
   $('address').value=(publicHost?location.origin+location.pathname:'gravity.html')+'#'+key;
   text($('share-text'),publicHost?'This link opens your selected view.':'This reference works inside the downloaded site. It contains no path to your files.');
   if(interval){
    text($('share-text'),'Compare '+$('span-time').textContent+' at each end of S2’s orbit.'+(publicHost?'':' Use this reference inside the downloaded site.'));
   }else if(act==='stars'&&compare){
    text($('share-text'),'Opens on frame 1. Choose Return to see frame '+frame+'.'+(publicHost?'':' Use this reference inside the downloaded site.'));
   }
   text($('copied'),'');
  }
  dialog.showModal();dialog.scrollTop=0;
  dialog.querySelector('button').focus({preventScroll:true});
  if(!restore)try{history.pushState({question:history.state?.question,sheet:which,fromSweep},'')}catch{}
 }
 function finish(){
  const panel=activeDialog();
  if(panel===notes){
   const article=$('record-content').firstElementChild;
   if(article)$('sources-list').insertBefore(article,article.id==='record-ring'?$('record-stars'):article.id==='record-stars'?$('record-orbit'):null);
  }
  panel?.close();
  if(afterClose){
   const dest=afterClose;afterClose=null;
   // Wait until history traversal has restored the old reading position.
   requestAnimationFrame(()=>{if(!activeDialog())reveal(dest)});
  }else focusFrom?.focus({preventScroll:true});
 }
 function dismiss(){if(history.state?.sheet)history.back();else finish()}
 function sheets(){
  if(typeof notes.showModal!=='function')return;
  $('notes-trigger').setAttribute('aria-haspopup','dialog');
  $('notes-trigger').onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();showSheet('notes')};
  $('close-notes').onclick=$('close-share').onclick=dismiss;
  $('copy-view').onclick=()=>showSheet('share-sheet');
  $('copy-view').hidden=false;
  $('share-sweep').onclick=()=>showSheet('share-sheet',false,true);
  $('share-sweep').hidden=false;
  for(const dialog of [notes,share]){
   dialog.addEventListener('keydown',e=>{
    if(e.key!=='Tab'||e.altKey||e.metaKey||e.ctrlKey)return;
    const stops=[...dialog.querySelectorAll('a[href],button:not(:disabled),input,summary')].filter(el=>el.getClientRects().length);
    if(!stops.length)return;
    const i=stops.indexOf(document.activeElement);
    e.preventDefault();
    stops[(i+stops.length+(e.shiftKey?-1:1))%stops.length].focus();
   });
   dialog.oncancel=e=>{e.preventDefault();dismiss()};
   dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
   };
  }
  notes.querySelector('.read-all').onclick=e=>{e.preventDefault();afterClose='records';dismiss()};
  $('address').onclick=()=>$('address').select();
  $('copy').onclick=async()=>{
   try{
    await navigator.clipboard.writeText($('address').value);
    text($('copied'),'Copied');
   }catch{
    $('address').focus();$('address').select();text($('copied'),'Selected. Use Copy.');
   }
  };
 }

 for(const a of all('.chapters a,.next')){
  a.addEventListener('click',e=>{
   if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
   const k=a.hash.slice(1);
   if(chapters.includes(k)){e.preventDefault();routeTo(k)}
   else suspend()
  });
 }
 addEventListener('popstate',sync);
 addEventListener('hashchange',()=>{
  const dest=decode(location.hash.slice(1));
  if(dest&&encode()!==location.hash.slice(1))sync();
 });
 function suspend(){
  if(!playing&&v.paused&&!saveTimer)return;
  pause();save();
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
 addEventListener('pagehide',suspend);
 reduce.addEventListener?.('change',()=>{if(reduce.matches)suspend()});
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting&&(playing||!v.paused)){pause();save()}
 },{threshold:0}).observe($('stage'));
 const atComparison=/^#sweep(?:-(?:[1-9]|1[0-9]|2[0-4]))?$/.test(location.hash);
 choose(decode(location.hash.slice(1))||(atComparison?{key:'orbit',value:-10000,close:false}:{key:'ring',value:0}));
 readyPhotos();movieControls();tether();sheets();
 $('orbit-controls').hidden=false;
 document.documentElement.classList.add('enhanced');
 seen=true;
 if(decode(location.hash.slice(1)))top();
})();
