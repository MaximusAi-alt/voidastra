'use strict';
window.voidViewCollection = function (storage, validate) {
  const key = 'void.webb.collection.v1';
  const limit = 12;
  function valid(code) {
    return typeof code === 'string' && code.length <= 100 &&
      /^#webb=[a-z-]+(?:,\d+(?:\.\d+)?){0,3}$/.test(code) &&
      validate(code) === true;
  }
  function check(code) {
    if (!valid(code)) throw new TypeError('Invalid Webb view');
  }
  function list() {
    const raw = storage.getItem(key);
    if (raw === null) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new TypeError('Invalid saved collection');
    const result = [];
    for (const code of data) {
      if (valid(code) && !result.includes(code)) result.push(code);
    }
    if (result.length > limit) throw new RangeError('Saved collection exceeds limit');
    return result;
  }
  function write(items) {
    storage.setItem(key, JSON.stringify(items));
    return items;
  }
  return {
    list,
    add(code) {
      check(code);
      const items = list();
      if (items.includes(code)) return items;
      if (items.length >= limit) throw new RangeError('Collection is full');
      return write([code, ...items]);
    },
    remove(code) {
      check(code);
      return write(list().filter(item => item !== code));
    },
    clear() {
      storage.removeItem(key);
      return [];
    }
  };
};

(()=>{
 'use strict';
 const $=id=>document.getElementById('lt-'+id);
 const dlg=document.getElementById('lt');
 if(!dlg?.showModal||!window.voidLens||!window.PointerEvent)return;
 const entries=[
  ['hourglass','L1527','NIRCam','Find the narrow waist',3,.51,.52,'Outflows from a young star hidden by dust cleared two cavities. Look for the narrow waist where their glowing edges meet.'],
  ['southern-ring','Southern Ring Nebula','NIRCam','Follow the rays',3,.42,.65,'Straight rays cut across the ragged rings. Starlight streams through gaps in the gas and dust.'],
  ['quintet','Stephan’s Quintet','MIRI','Find the foreground galaxy',2.5,.33,.49,'The blue galaxy on the left, NGC 7320, is much closer to us. The other four galaxies form a distant group.']
 ];
 const records=[{"key":"hourglass-miri","id":"L1527-1","instrument":"MIRI","action":"Find the disc","centre":[3.3,0.519,0.494],"credit":"NASA, ESA, CSA, STScI","alt":"A bright red centre sits between two blue fans. A dark, narrow band cuts across the middle.","hint":"Look for a thin dark line across the glow. We see the young star’s disc nearly edge-on."},{"key":"southern-ring-miri","id":"weic2207c","instrument":"MIRI","action":"Find the pair","centre":[3.1,0.502,0.49],"credit":"NASA, ESA, CSA, STScI, and the Webb ERO Production Team","alt":"Blue arcs enclose a red nebula. Two points of light sit together at its centre.","hint":"Look left of the blue-white star. The reddish glow reveals dust around a white dwarf."},{"key":"quintet-composite","id":"weic2208a","instrument":"NIRCam + MIRI","action":"Trace the shock front","centre":[2.65,0.609,0.475],"credit":"NASA, ESA, CSA, and STScI","alt":"Five galaxies in a field of distant lights. A red and gold arc curls above two bright galaxies near the centre.","hint":"Above the central pair, look for a red and gold arc. It traces gas shocked by a galaxy’s passage."}];
 const second=records.map((r,i)=>[r.key,entries[i][1],r.instrument,r.action,...r.centre,r.hint]);
 const openers=entries.map(([key])=>document.querySelector('#vista-'+key+' .lt-open'));
 if(!openers.every(Boolean))return;
 let img=$('art');
 const pane=$('window'), map=$('map'), marker=map.querySelector('i'), thumb=map.querySelector('img');
 let record=null,current=-1,lens=null,which=0,session=null,returning=null;
 const copy=$('copy');
 function closeCopy(focus){
  copyWaiting=false;
  if(copy.hidden)return;
  copy.hidden=true;
  for(const child of dlg.children)if(child!==copy)child.inert=false;
  if(focus)$('share').focus({preventScroll:true});
 }
 // Fit and pan in original image coordinates, including while detail is in flight.
 const plates={"hourglass":["plates/weic2219a.jpg",4373,4462],"hourglass-miri":["plates/L1527-1.jpg",2160,1719],"southern-ring":["plates/weic2207b.jpg",4833,4501],"southern-ring-miri":["library/weic2207c.jpg",1306,1133],"quintet":["plates/weic2208b.jpg",2444,2049],"quintet-composite":["plates/weic2208a.jpg",4000,3835]};
 let sourceSize,upgrade=null;
 const retry=$('retry');
 function detail(job,url){
  let busy=false;
  return async function fetchDetail(){
   if(job!==which||busy)return;
   busy=true;
   retry.hidden=true;
   pane.setAttribute('aria-busy','true');
   const sharp=new Image();
   sharp.decoding='async';sharp.fetchPriority='high';
   sharp.src=url;
   try{await sharp.decode()}
   catch{
    if(job!==which||!dlg.open)return;
    upgrade=null;
    pane.removeAttribute('aria-busy');
    retry.hidden=false;
    return;
   }
   if(job!==which||!dlg.open)return;
   upgrade=null;
   sharp.alt=img.alt;sharp.draggable=false;sharp.id=img.id;
   lens.replace(sharp);
   img=sharp;
   pane.removeAttribute('aria-busy');
   dlg.dataset.detail='full';
  };
 }
 retry.onclick=()=>{
  if(!session||!lens)return;
  pane.focus({preventScroll:true});
  upgrade=detail(which,record===second[current]?'library/'+records[current].id+'.jpg':openers[current].href);
  upgrade();
 };
 function change(state){
  const {z,x,y,max}=state;
  if(upgrade){
   const ratio=Math.min(pane.clientWidth/sourceSize.naturalWidth,pane.clientHeight/sourceSize.naturalHeight);
   if(z>1||ratio*sourceSize.naturalWidth*(devicePixelRatio||1)>img.naturalWidth)upgrade();
  }
  $('z').textContent=Number(z.toFixed(2))+'×';
  $('minus').disabled=z<=1.0001;$('plus').disabled=z>=max-.0001;
  $('reset').disabled=z<=1.0001;
  map.hidden=z<=1.05;
  if(map.hidden)return;
  const width=pane.clientWidth,height=pane.clientHeight;
  const scale=Math.min(width/sourceSize.naturalWidth,height/sourceSize.naturalHeight)*z;
  const w=Math.min(1,width/(scale*sourceSize.naturalWidth));
  const h=Math.min(1,height/(scale*sourceSize.naturalHeight));
  marker.style.width=(w*100)+'%';marker.style.left=((x-w/2)*100)+'%';
  marker.style.height=(h*100)+'%';marker.style.top=((y-h/2)*100)+'%';
 }
 let flight=0;
 function stop(){
  cancelAnimationFrame(flight);flight=0;
 }
 function guide(z,x,y){
  stop();
  if(!lens)return;
  const start=lens.get(),motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(motion.matches||Math.abs(start.z-z)+Math.abs(start.x-x)+Math.abs(start.y-y)<.0001){
   lens.set(z,x,y);return;
  }
  const begin=performance.now();
  function step(now){
   const t=Math.max(0,Math.min(1,(now-begin)/660));
   if(t>=1||motion.matches){lens.set(z,x,y);flight=0;return}
   const a=t*t*(3-2*t);
   lens.set(start.z*Math.pow(z/start.z,a),start.x+(x-start.x)*a,start.y+(y-start.y)*a);
   flight=requestAnimationFrame(step);
  }
  flight=requestAnimationFrame(step);
 }
 for(const action of ['pointerdown','keydown','click'])dlg.addEventListener(action,stop,true);
 function release(){
  waiting=false;pendingCode=null;
  upgrade=null;retry.hidden=true;delete dlg.dataset.detail;pane.removeAttribute('aria-busy');
  if(drawer.open)drawer.close();
  kv('open').disabled=true;
  stop();
  which++;lens?.destroy();lens=null;dlg.removeAttribute('data-loaded');map.hidden=true;
  for(const id of ['find','reset','minus','plus','share'])$(id).disabled=true;
  $('z').textContent='1×';img.removeAttribute('src');thumb.removeAttribute('src');
 }
 function fragment(i,z=1,x=.5,y=.5,target=entries[i]){
  const rounded=[z,x,y].map(v=>Number(v.toFixed(5)));
  return '#webb='+target[0]+(rounded[0]===1?'':','+rounded.join(','));
 }
 function parse(hash=location.hash){
  const match=/^#webb=([a-z-]+)(?:,(\d{1,2}(?:\.\d{1,5})?),(\d(?:\.\d{1,5})?),(\d(?:\.\d{1,5})?))?$/.exec(hash);
  if(!match)return null;
  const alt=second.findIndex(row=>row[0]===match[1]),alternate=alt>=0;
  const i=alternate?alt:entries.findIndex(row=>row[0]===match[1]);
  if(i<0)return null;
  const [z,x,y]=match[2]===undefined?[1,.5,.5]:match.slice(2).map(Number);
  return z>=1&&z<=16&&x>=0&&x<=1&&y>=0&&y<=1?{i,z,x,y,alternate}:null;
 }
 // Use the reader's existing explanation or second instrument section.
 const reading=$('read'),articles={"hourglass":["read-sky-l1527-hourglass.html","explained"],"hourglass-miri":["read-sky-l1527-hourglass.html","rp-title"],"southern-ring":["read-sky-southern-ring-shapers.html","explained"],"southern-ring-miri":["read-sky-southern-ring-shapers.html","rp-title"],"quintet":["read-sky-stephan-quintet-shock.html","explained"],"quintet-composite":["read-sky-stephan-quintet-shock.html","rp-title"]};
 function readLink(){
  const [key,title,band]=record;
  const [file,id]=articles[key];
  reading.href=file+'#'+id;
  reading.setAttribute('aria-label','Read the story · '+title+' · '+band);
 }
 reading.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||!session)return;
  stop();
  const [file,id]=articles[record[0]];
  const {z,x,y}=lens?.get()||parse(session.route)||{z:1,x:.5,y:.5};
  const route=fragment(current,z,x,y,record);
  const visit={route,section:file+'#'+id};
  try{
   // Keep the originating chapter, both cameras' positions and the exact pan in this tab.
   const ltRead={route,z,x,y,views:session.views};
   history.replaceState({...history.state,ltRead},'',route);
   session.route=route;
   const nav=window.navigation;
   if(location.protocol!=='file:'&&nav?.currentEntry&&nav.updateCurrentEntry){
    nav.updateCurrentEntry({state:{...nav.currentEntry.getState(),webbArticle:visit}});
    return;
   }
  }catch{}
  // Older browsers and local files can still offer a normal return link.
  reading.href=file+'?look='+encodeURIComponent(route.slice(6))+'#'+id;
 });
 function restoreReading(route){
  const saved=history.state?.ltRead;
  if(!saved||saved.route!==route)return;
  const {z,x,y,views}=saved;
  const valid=v=>v&&[v.z,v.x,v.y].every(Number.isFinite)&&v.z>=1&&v.z<=16&&v.x>=0&&v.x<=1&&v.y>=0&&v.y<=1;
  if(!valid(saved))return;
  const {i,alternate}=parse(route);
  if(fragment(i,z,x,y,alternate?second[i]:entries[i])!==route)return;
  session.views={};
  for(const [key] of [entries[i],second[i]])if(valid(views?.[key]))session.views[key]=views[key];
  return {z,x,y};
 }
 function saveHash(hash){
  try{history.replaceState(history.state,'',hash)}catch{}
 }
 async function show(i,z=1,x=.5,y=.5,alternate=false){
  closeCopy(false);release();current=i;
  const job=which;
  record=alternate?second[i]:entries[i];
  const [key,title,camera,label,,,,story]=record,a=openers[i];
  readLink();
  dlg.setAttribute('data-pair','');
  $('band').hidden=false;
  $('near').textContent=i===2?'Mid-infrared':'Near infrared';
  $('mid').textContent=i===2?'Composite':'Mid-infrared';
  $('near').setAttribute('aria-pressed',String(!alternate));
  $('mid').setAttribute('aria-pressed',String(alternate));
  const scene=a.closest('.ds-scene');
  const links=scene.querySelectorAll('.ds-attribution a');
  $('name').textContent=title;$('instrument').textContent='Webb · '+camera;
  $('position').textContent=(i+1)+' / 3';
  $('description').textContent=story;
  $('find').querySelector('span').textContent=label;
  const credit=links[0].cloneNode(true);
  if(alternate){
   credit.href='https://esawebb.org/images/'+records[i].id+'/';
   credit.textContent=records[i].credit;
  }
  $('credit').replaceChildren(credit,' · ',links[1].cloneNode(true),' · Assigned-colour infrared'+' · Different framing');
  $('instructions').textContent='Pinch or double-tap to zoom. Drag to move. On a keyboard, use +, −, arrows and Home.';
  $('state').textContent='Loading image…';
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;dlg.querySelector('.lt-info').scrollTop=0;
  img.alt=alternate?records[i].alt:scene.querySelector('.ds-frame img').alt;
  const full=alternate?'library/'+records[i].id+'.jpg':a.href;
  const [preview,w,h]=plates[key];
  sourceSize={naturalWidth:w,naturalHeight:h};
  const single=preview===full;
  img.fetchPriority='high';
  img.src=preview;
  try{
   try{await img.decode()}
   catch{
    if(job!==which||!dlg.open)return;
    if(single)throw Error('Unavailable');
    img.src=full;
    await img.decode();
   }
   if(job!==which||!dlg.open)return;
   const compact=img.naturalWidth<w;
   dlg.dataset.detail=compact?'preview':'full';
   thumb.src=img.src;
   if(compact)upgrade=detail(job,full);
   lens=window.voidLens(pane,img,change,sourceSize);
   lens.set(z,x,y);
   $('state').textContent='';dlg.dataset.loaded=key;
   $('find').disabled=false;$('share').disabled=false;kv('open').disabled=false;
   if(history.state?.kvRoute===location.hash)openSaved();
   else resumeCopy();
  }catch{
   if(job!==which)return;
   $('state').textContent='Image unavailable. Close this view to read the story.';
  }
 }
 function restore(last){
  last.from.focus({preventScroll:true});
  if(Number.isFinite(last.top)&&innerWidth===last.width&&innerHeight===last.height){
   window.scrollTo({top:last.top,behavior:'instant'});
  }else if(!last.direct){
   const box=last.from.getBoundingClientRect();
   if(box.top<0||box.bottom>innerHeight)last.from.closest('.ds-scene').scrollIntoView({behavior:'instant'});
  }
 }
 function cleanup(){
  if(!session)return;
  const last=session;
  session=null;closeCopy(false);release();current=-1;
  if(dlg.open)dlg.close();
  restore(last);
  if(last.pushed)returning=last;
 }
 function close(){
  if(!session)return;
  if(!copy.hidden){dismissCopy();return}
  if(session.pushed&&history.state?.ltEntry===session.id){
   cleanup();history.back();return;
  }
  const direct=session.direct;
  if(direct)session.from=openers[current];
  const returnTo=session.from.closest('.ds-scene');
  cleanup();
  if(direct){saveHash('#'+returnTo.id);returnTo.scrollIntoView({behavior:'instant'})}
 }
 function sync(event){
  const target=parse();
  if(!target){
   cleanup();
   // Browser anchor handling can move focus again after popstate.
   if(event?.type==='hashchange'&&returning){
    if(returning.href===location.href)restore(returning);
    returning=null;
   }
   return;
  }
  returning=null;
  const {i,z,x,y,alternate}=target;
  if(session&&current===i&&session.route===location.hash)return;
  if(!session){
   const state=history.state;
   const index=state?.ltEntry&&openers[state.ltFrom]?state.ltFrom:i;
   const from=openers[index];
   session={...state?.ltOrigin,id:state?.ltEntry,from,pushed:!!state?.ltEntry,direct:!state?.ltEntry};
   // Shared arrivals only need the underlying chapter after dismissal.
  }
  session.route=location.hash;
  const pose=restoreReading(location.hash)||{z,x,y};
  show(i,pose.z,pose.x,pose.y,alternate);
 }
 openers.forEach((a,i)=>{
  a.setAttribute('aria-haspopup','dialog');
  a.addEventListener('click',e=>{
   if(e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||session)return;
   e.preventDefault();
   const id=Date.now(),hash=fragment(i);
   const origin={top:scrollY,width:innerWidth,height:innerHeight,href:location.href};
   let pushed=false;
   try{history.pushState({ltEntry:id,ltFrom:i,ltOrigin:origin},'',hash);pushed=true}catch{}
   session={...origin,from:a,pushed,direct:false,id,route:hash};show(i);
  });
 });
 function band(alternate){
  if(!session||current<0||((record===second[current])===alternate&&lens))return;
  const target=alternate?second[current]:entries[current];
  session.views??={};
  if(lens)session.views[record[0]]=lens.get();
  const {z,x,y}=session.views[target[0]]||{z:1,x:.5,y:.5};
  if(session.pushed||session.direct){
   session.route=fragment(current,z,x,y,target);saveHash(session.route);
  }
  show(current,z,x,y,alternate);
 }
 $('near').onclick=()=>band(false);$('mid').onclick=()=>band(true);
 function next(delta){
  session.views={};
  const i=(current+entries.length+delta)%entries.length;
  if(session.pushed||session.direct){session.route=fragment(i);saveHash(session.route)}
  show(i);
 }
 $('next').onclick=()=>next(1);$('prev').onclick=()=>next(-1);
 $('minus').onclick=()=>lens?.zoom(1/1.5);$('plus').onclick=()=>lens?.zoom(1.5);
 $('reset').onclick=()=>lens?.reset();
 $('find').onclick=()=>{guide(...record.slice(4,7));pane.focus({preventScroll:true})};
 $('close').onclick=close;
 dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
 $('done').onclick=dismissCopy;
 $('url').onclick=e=>e.target.select();
 copy.onsubmit=async e=>{
  e.preventDefault();
  const input=$('url');input.select();
  try{await navigator.clipboard.writeText(input.value);$('confirm').textContent='Link copied'}
  catch{input.focus();input.select();$('confirm').textContent='Select Copy on your device.'}
 };
 let copyWaiting=false;
 function displayCopy(code,push){
  if(!lens||!session||!copy.hidden||!parse(code)||drawer.open)return;
  if(push&&session.route===location.hash&&parse()){
   try{history.pushState({...history.state,cpRoute:location.hash,cpCode:code},'',location.href)}catch{}
  }
  const url=new URL(location.href);url.search='';url.hash=code;
  const local=url.protocol==='file:';
  $('url').value=local?code:url.href;
  $('confirm').textContent=local?'Local view code':'';
  for(const child of dlg.children)if(child!==copy)child.inert=true;
  copy.hidden=false;$('url').focus();$('url').select();
 }
 function dismissCopy(){
  if(copyWaiting)return;
  if(history.state?.cpRoute===location.hash){
   copyWaiting=true;history.back();
  }else closeCopy(true);
 }
 function resumeCopy(){
  const {cpRoute,cpCode}=history.state||{};
  if(cpRoute!==location.hash||!lens||!copy.hidden||!session)return;
  const position=typeof cpCode==='string'?parse(cpCode):null;
  if(!position||position.i!==current||position.alternate!==(record===second[current]))return;
  const {z,x,y}=position;
  lens.set(z,x,y);
  displayCopy(cpCode,false);
 }
 $('share').onclick=async()=>{
  if(!lens)return;
  const {z,x,y}=lens.get(),job=which;
  const code=fragment(current,z,x,y,record);
  const url=new URL(location.href);url.search='';url.hash=code;
  if(url.protocol!=='file:'&&navigator.share){
   try{await navigator.share({title:record[1]+' · '+record[2]+' · VOID',url:url.href});return}
   catch(e){if(e.name==='AbortError'||job!==which)return}
  }
  displayCopy(code,true);
 };
 // Only explicit saves persist. Use the same six routes, zoom limits and
 // centre coordinates as the share link, without any origin or query string.
 const kv=id=>document.getElementById('kv-'+id),drawer=kv('dialog');
 let selectedCode='',collection;
 function label(code){
  const {i,z,alternate}=parse(code),r=alternate?second[i]:entries[i];
  return r[1]+' · '+r[2]+' · '+Number(z.toFixed(2))+'×';
 }
 function unavailable(){
  kv('list').replaceChildren();
  kv('save').disabled=true;
  kv('feedback').textContent='This browser couldn’t save views. Use Share to keep a link instead.';
 }
 function updateCollection(){
  const codes=collection.list(),list=kv('list');
  const saved=codes.includes(selectedCode);
  kv('save').disabled=saved||codes.length===12;
  kv('save').textContent=saved?'Already saved':codes.length===12?'12 of 12 saved':'Save this view';
  list.replaceChildren();
  codes.forEach((code,index)=>{
   const row=document.createElement('li'),go=document.createElement('a'),remove=document.createElement('button');
   const title=label(code);
   go.href=code;go.textContent=title;go.setAttribute('aria-label','Open view '+(index+1)+', '+title);
   const {z,x,y}=parse(code);
   if(z>1){
    const position=document.createElement('small');
    position.textContent='Centre '+Math.round(x*100)+'% across, '+Math.round(y*100)+'% down';
    go.append(position);go.setAttribute('aria-label',go.getAttribute('aria-label')+', '+position.textContent);
   }
   go.onclick=e=>{
    if(e.ctrlKey||e.altKey||e.shiftKey||e.metaKey||e.button)return;
    e.preventDefault();
    dismissSaved(code);
   };
   remove.type='button';remove.textContent='Remove';remove.setAttribute('aria-label','Remove view '+(index+1)+', '+title);
   remove.onclick=()=>{
    try{
     collection.remove(code);updateCollection();
     kv('feedback').textContent='View removed.';
     (list.children[index]?.lastElementChild||list.lastElementChild?.lastElementChild||kv('save')).focus();
    }catch{unavailable();kv('close').focus()}
   };
   row.append(go,remove);list.append(row);
  });
 }
 // The saved list gets one same-URL entry. Retain the underlying pan and
 // magnification instead of reloading the photograph on return.
 let pendingCode=null,waiting=false;
 function openSaved(){
  if(!lens||drawer.open||!session)return;
  const {z,x,y}=lens.get();
  selectedCode=fragment(current,z,x,y,record);
  if(history.state?.kvRoute!==location.hash&&parse()){
   try{history.pushState({...history.state,kvRoute:location.hash},'',location.href)}catch{}
  }
  kv('now').textContent=label(selectedCode);
  kv('feedback').textContent='';
  kv('save').textContent='Save this view';
  drawer.showModal();kv('body').scrollTop=0;
  try{collection=window.voidViewCollection(localStorage,s=>!!parse(s));updateCollection()}catch{unavailable()}
 }
 function finishSaved(code){
  drawer.close();
  if(!session)return;
  if(!code){kv('open').focus({preventScroll:true});return}
  const {i,z,x,y,alternate}=parse(code);
  if(session.pushed||session.direct){session.route=code;saveHash(code)}
  session.views={};show(i,z,x,y,alternate);pane.focus({preventScroll:true});
 }
 function dismissSaved(code=null){
  if(waiting)return;
  if(history.state?.kvRoute===location.hash){
   waiting=true;pendingCode=code;history.back();
  }else finishSaved(code);
 }
 function savedNavigation(){
  if(!copy.hidden){
   if(session?.route===location.hash&&!history.state?.cpRoute){closeCopy(true);return}
   closeCopy(false);
  }
  const code=pendingCode;
  waiting=false;pendingCode=null;
  if(drawer.open){
   if(!history.state?.kvRoute&&session?.route===location.hash){
    finishSaved(code);return;
   }
   drawer.close();
  }
  sync();
  if(history.state?.kvRoute===location.hash)openSaved();
  else resumeCopy();
 }
 kv('open').onclick=()=>openSaved();
 kv('close').onclick=()=>dismissSaved();
 drawer.addEventListener('cancel',e=>{e.preventDefault();dismissSaved()});
 kv('save').onclick=()=>{
  try{
   collection.add(selectedCode);updateCollection();kv('feedback').textContent='Saved in this browser.';
   kv('list').querySelector('a')?.focus({preventScroll:true});
  }catch{unavailable();kv('close').focus()}
 };
 addEventListener('storage',()=>{
  if(drawer.open)try{updateCollection()}catch{unavailable()}
 });

 addEventListener('popstate',savedNavigation);addEventListener('hashchange',sync);
 addEventListener('pagehide',cleanup);addEventListener('pageshow',sync);
 sync();
})();
