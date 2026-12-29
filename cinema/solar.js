"use strict";

const movie = document.querySelector("#movie");
const screen = document.querySelector(".screen");
const start = document.querySelector("#start");
const retry = document.querySelector("#retry");
const recovery = document.querySelector("#recovery");
const chapterName = document.querySelector("#chapter-name");
const status = document.querySelector("#selection-status");
const chapters = [...document.querySelectorAll(".chapters a")];
const times = chapters.map(chapter => Number(chapter.dataset.at));
const readControls = [...recovery.querySelectorAll("a, button")];
let current = 0;
let targetTime = null;
let requested = false;

// Move only the horizontal strip. Let visitors browse ahead during playback.
const strip = chapters[0].parentElement;
// Keep native transcript anchors until the chapter controls are available.
// Otherwise media loads can pull mobile WebKit down to the text after a deep link.
const descriptions = chapters.map(cue => document.getElementById(cue.hash.slice(1)));
for (const item of descriptions) item?.removeAttribute('id');
let browsing = false;
for (const type of ['pointerdown','touchstart','wheel','keydown']) {
  strip.addEventListener(type, () => { browsing = true; }, {passive:true});
}
function revealChapter(index, playback) {
  if (playback && (browsing || strip.contains(document.activeElement))) return;
  if (!playback) browsing = false;
  if (strip.scrollWidth <= strip.clientWidth) return;
  const tile = chapters[index].getBoundingClientRect();
  const box = strip.getBoundingClientRect();
  if (tile.left < box.left - 1 || tile.right > box.right + 1)
    strip.scrollLeft += tile.left - box.left;
}

function showChapter(index, announce = false, playback = false) {
  current = index;
  if(!requested) previewStop(index);
  const responseBox=document.querySelector('#scene-response');
  if(responseBox)responseBox.textContent='';
  document.querySelector('#manual-scene').hidden=true;
  chapters.forEach((chapter, i) => {
    descriptions[i]?.classList.toggle('current-scene', i === index);
    if (i === index) chapter.setAttribute("aria-current", "step");
    else chapter.removeAttribute("aria-current");
  });
  const label = chapters[index].getAttribute("aria-label");
  chapterName.textContent = label;
  revealChapter(index, playback);
  if (announce) status.textContent = label;
}

function chapterFromHash() {
  if(!location.hash){
    const t=new URLSearchParams(location.search).get('t');
    if(t!==null)return times.findIndex(at=>String(at)===t);
  }
  return chapters.findIndex(chapter => chapter.hash === location.hash);
}

function applyPendingTime() {
  if (targetTime === null || movie.readyState < 1) return;
  if (targetTime < movie.duration) movie.currentTime = targetTime;
  targetTime = null;
}

function markUnavailable() {
  const hadFocus = document.activeElement === movie || document.activeElement === start;
  recovery.hidden = false;
  start.hidden = true;
  movie.controls = false;
  if (hadFocus) retry.focus({preventScroll: true});
}

function prepare() {
  if (requested) return;
  requested = true;
  movie.preload = "auto";
  movie.load();
}

function select(index, announce = false) {
  cancelRead();
  if (!guide.hidden) { inspect(index); return; }
  showChapter(index, announce);
  targetTime = times[index];
  if (!requested) return;
  dismissEnd();
  if (recovery.hidden) {
    prepare();
    applyPendingTime();
  }
}

function play() {
  continueOnLoad=true;
  if (!recovery.hidden) {
    recovery.hidden = true;
    requested = false;
    targetTime = times[current];
    prepare();
  }
  requested = true;
  movie.controls = true;
  movie.play().catch(error => {
    if (movie.error) markUnavailable();
    else if (error.name !== "AbortError") {
      status.textContent = "Use the video controls to start playback.";
      movie.focus({preventScroll: true});
    }
  });
}

screen.classList.add("enhanced");
start.hidden = false;
movie.controls = false;
chapterName.hidden = false;
const initial = chapterFromHash();
showChapter(Math.max(0, initial));
// Native lazy loading can fetch the entire strip across the horizontal axis.
// Reserve the aspect ratio and reuse the matching full-size poster as each tile enters.
function stillURL(cue) {
  return cue === chapters[0] ? 'cinema/solar.jpg' : 'cinema/stops/' + cue.hash.slice(1) + '.jpg';
}
function loadStill(img) {
  img.src = stillURL(img.parentElement);
}
const stills = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting || !entry.intersectionRect.width) continue;
    stills.unobserve(entry.target);
    loadStill(entry.target);
  }
}, {root:strip, rootMargin:'0px 24px 0px 0px'}) : null;
for (const chapter of chapters) {
  const img = new Image(160, 90);
  img.alt = '';
  img.className = 'chapter-still';
  img.decoding = 'async';
  chapter.prepend(img);
  if (stills) stills.observe(img);
  else { img.loading = 'lazy'; loadStill(img); }
}

if (initial >= 0) {
  targetTime = times[initial];
  window.addEventListener("load", () => {
    requestAnimationFrame(() => {
      if (chapterFromHash() === initial) {
        window.scrollTo(0, 0);
        if (!browsing && current === initial) revealChapter(initial, false);
      }
    });
  }, {once: true});
}

for (const [index, chapter] of chapters.entries()) {
  chapter.addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (chapter.hash !== location.hash) history.pushState(null, "", chapter.hash);
    select(index, true);
  });
}

window.addEventListener("hashchange", () => {
  const index = chapterFromHash();
  if (index < 0 && location.hash) return;
  const nextIndex = Math.max(0, index);
  select(nextIndex);
  if (strip.contains(document.activeElement)) chapters[nextIndex].focus({preventScroll:true});
  requestAnimationFrame(() => {
    if (browsing || current !== nextIndex) return;
    revealChapter(nextIndex, false);
    // Keep the selected chapter reachable after a history traversal.
    const box = chapters[nextIndex].getBoundingClientRect();
    if (box.bottom <= 0 || box.top >= innerHeight)
      chapters[nextIndex].scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'});
  });
});

movie.addEventListener("loadedmetadata", applyPendingTime);
movie.addEventListener("playing", () => {
  const hadFocus = document.activeElement === start || readControls.includes(document.activeElement);
  screen.classList.add("has-played");
  recovery.hidden = true;
  start.hidden = true;
  if (hadFocus) movie.focus({preventScroll: true});
});
movie.addEventListener("timeupdate", () => {
  if (movie.seeking || movie.readyState < 2 || targetTime !== null) return;
  const index = times.findLastIndex(time => movie.currentTime >= time);
  if (index >= 0 && index !== current) showChapter(index, false, true);
});


retry.addEventListener("click", () => {
  start.hidden = false;
  start.focus({preventScroll: true});
  play();
});

document.querySelector(".choices").hidden=false;
const options = [...document.querySelectorAll('[data-quality]')];
const notice = document.querySelector('#quality-note');
const files = { '4K':'cinema/The-Long-Light-4K-stream.mp4', HD:'cinema/The-Long-Light-HD.mp4' };
let currentFormat = '4K';
let lastGood = 0;
let continueOnLoad = false;
function markQuality(key) {
  currentFormat=key;
  for (const el of options) el.setAttribute('aria-pressed',String(el.dataset.quality===key));
}
function switchQuality(key, automatic=false) {
  if (key===currentFormat && !movie.error) return;
  dismissEnd();
  const time=targetTime??(automatic?lastGood:movie.currentTime);
  const playing=(!movie.paused && !movie.ended)||(automatic && continueOnLoad && !movie.ended);
  const loaded=requested || screen.classList.contains('has-played');
  cancelRead();
  markQuality(key);
  notice.textContent=automatic?'4K unavailable. Switching to HD.':'';
  if (!recovery.hidden) { recovery.hidden=true; start.hidden=false; }
  movie.pause();
  targetTime=time;
  movie.src=files[key];
  if (!loaded) return;
  movie.preload='auto';
  movie.load();
  if(playing) play();
}
movie.addEventListener('timeupdate',()=>{
  if (!movie.error && !movie.seeking && movie.readyState>=2 && targetTime===null) lastGood=movie.currentTime;
});
movie.addEventListener('playing',()=>{ continueOnLoad=true; });
movie.addEventListener('pause',()=>{ if(!movie.error) continueOnLoad=false; });
movie.addEventListener('error',()=>{
  if(currentFormat==='4K')switchQuality('HD',true);
  else markUnavailable();
});
for(const opt of options)opt.addEventListener('click',()=>switchQuality(opt.dataset.quality));

// Each stop is a frame in the illustration. Times are rounded at average orbital distance.
const stops = [
 [3.6,'Mercury','3.2 min','Watch the crater rims catch the light. Near Mercury’s poles, some crater floors stay in shadow and may shelter water ice.','mercury/facts'],
 [8.5,'Venus','6 min','That smooth horizon belongs to the clouds. A thick veil of sulphuric acid droplets hides the ground below.','venus/venus-facts'],
 [15.4,'Earth','8 min','Look past the solar panels for the Nile. The film widens the river. Ocean covers about 71% of Earth’s surface.','earth/facts'],
 [21.7,'Mars','13 min','Follow the edge of the canyon. The real Valles Marineris stretches about 3,870 km. This landscape is imagined.','mars/facts'],
 [29.3,'Jupiter','43 min','See the oval storm? Juno measured the pull of Jupiter’s Great Red Spot and traced it roughly 500 km below the cloud tops.','jupiter/jupiter-facts'],
 [35.8,'Saturn','80 min','Look between the streaks. Rings that seem solid from afar are billions of pieces of ice and rock.','saturn/facts'],
 [45.8,'Uranus','2 h 40 min','The film exaggerates these rings. Most of the inner rings around Uranus are narrow and dark.','uranus/facts'],
 [53.4,'Neptune','4 h','Find the white streak of cloud. Winds on Neptune can sweep clouds of frozen methane along at over 2,000 km/h.','neptune/neptune-facts'],
 [58.2,'Looking back','4 h','That point of light is the Sun. At Neptune’s average distance, the light reaching you now left the Sun about four hours ago.','neptune/neptune-facts']
];
// A scene is an illustration. The disc points back to the visitor's original
// lighting model, even after a change of chapter. Never accept a destination URL.
function offerStudyReturn(){
  const link=document.querySelector('#study-return');
  if(!link||!/^https?:$/.test(location.protocol)||navigator.connection?.saveData)return;
  const input=new URLSearchParams(location.search).getAll('study');
  if(input.length!==1)return;
  const match=/^([a-z]{4,7})\.(\d{1,3})(?:\.(-?\d{1,2})\.(-?\d{1,2}))?$/.exec(input[0]);
  if(!match)return;
  const [,id,angle,x,y]=match;
  const stop=stops.slice(0,8).find(row=>row[1].toLowerCase()===id);
  const light=Number(angle),detail=x!==undefined;
  if(!stop||light>145||(detail&&Math.hypot(+x,+y)>85))return;
  const query=new URLSearchParams({world:id,light:String(light)});
  if(detail){
    query.set('detail','2');
    query.set('centre',Number(x)+','+Number(y));
  }
  link.href='./?'+query+'#sky-orbits';
  link.setAttribute('aria-label','Light study, return to '+stop[1]+' at '+light+(light===1?' degree':' degrees')+(detail?', 2× close-up':''));
  link.querySelector('small').textContent=stop[1]+' · '+light+'°';
  const r=Math.cos(light*Math.PI/180);
  const curve=light===90?'L12 22':'A'+(10*Math.abs(r)).toFixed(3)+' 10 0 0 '+(r>0?1:0)+' 12 22';
  link.querySelector('path').setAttribute('d','M12 2'+curve+'A10 10 0 0 1 12 2Z');
  link.hidden=false;
  return input[0];
}
const originStudy=offerStudyReturn();
const reading=document.querySelector('#film-reading');
// The transcript is the single source for both assisted and static reading.
function showReading(index){
  if(!reading)return;
  const link=descriptions[index]?.querySelector('.scene-reading');
  reading.hidden=!link;
  if(!link)return;
  const target=new URL(link.href);
  if(originStudy)target.searchParams.set('study',originStudy);
  reading.href=target.href;
  reading.querySelector('span').textContent=link.textContent;
  reading.style.setProperty('--ink-light',chapters[index].style.getPropertyValue('--planet'));
}

const guide=document.querySelector('#light-tour');
const tour=document.querySelector('#explore-light');
const prev=document.querySelector('#previous-world');
const next=document.querySelector('#next-world');
const note=document.querySelector('#world-note');
const sourceLink=document.querySelector('#world-source');
const flight=document.querySelector('#film-flight');
function offerFlight(index){
  if(!flight)return;
  // The opening scene is Mercury. The final glance back has no planet.
  flight.hidden=index>=8;
  const label=flight.querySelector('span');
  if(flight.hidden){
    flight.removeAttribute('href');
    label.textContent='';
    return;
  }
  const name=stops[index][1];
  const study=originStudy?'?study='+encodeURIComponent(originStudy):'';
  flight.href='planets.html'+study+'#'+name.toLowerCase();
  label.textContent='Fly around '+name;
}
function inspect(index,changeHash=false) {
  cancelRead();
  dismissEnd();
  const [at,name,delay,text,source]=stops[index];
  if(requested) movie.pause();
  continueOnLoad=false;
  if(changeHash && location.hash!==chapters[index].hash) history.pushState(null,'',chapters[index].hash);
  showChapter(index);
  showReading(index);
  offerFlight(index);
  guide.querySelector('h3').textContent=name;
  // The first poster shows Mercury against the Sun, before the close flyby.
  note.textContent=!requested && index===0
    ? 'Mercury is the dark dot against the Sun. Near its poles, some crater floors stay in shadow and may shelter water ice.'
    : text;
  guide.style.setProperty('--stop',chapters[index].style.getPropertyValue('--planet'));
  guide.style.setProperty('--progress',(index+1)*100/stops.length+'%');
  document.querySelector('#continue-film').textContent=requested?'▶ Continue film':'▶ Play from here';
  guide.querySelector('.lag').textContent='≈ '+delay;
  sourceLink.href='https://science.nasa.gov/'+source+'/';
  sourceLink.setAttribute('aria-label','NASA source for '+name);
  guide.querySelector('.number').textContent=(index+1)+' / '+stops.length;
  prev.setAttribute('aria-disabled',String(index===0));
  next.setAttribute('aria-disabled',String(index===stops.length-1));
  targetTime=at;
  if(recovery.hidden){
    movie.controls=false;
    start.hidden=true;
    // Before Play, showChapter has already selected a still. Leave the film
    // untouched until the visitor decides to play from the inspection point.
    if(!requested)return;
    screen.classList.add('has-played');
    applyPendingTime();
  }
}
function leaveTour(resume=false) {
  if(recovery.hidden){
    movie.controls=requested||resume;
    if(!requested&&!resume){
      targetTime=times[current];
      start.hidden=false;
    }
  }
  guide.hidden=true;
  if(reading)reading.hidden=true;
  tour.setAttribute('aria-expanded','false');
  tour.textContent='Explore the planets';
}
tour.addEventListener('click',()=>{
  if(!guide.hidden){leaveTour();return}
  guide.hidden=false;
  tour.setAttribute('aria-expanded','true');
  tour.textContent='Close explorer';
  inspect(current);
  const layout=screen.closest('.screening');
  if (layout.getBoundingClientRect().top<0 || guide.getBoundingClientRect().bottom>innerHeight-40 ||
      matchMedia('(max-height:510px) and (orientation:landscape)').matches)
    layout.scrollIntoView({block:'start'});
});
prev.addEventListener('click',()=>{if(current>0)inspect(current-1,true)});
next.addEventListener('click',()=>{if(current<stops.length-1)inspect(current+1,true)});
document.querySelector('#continue-film').addEventListener('click',()=>{
  leaveTour(true);
  movie.focus({preventScroll:true});
  play();
});
movie.addEventListener('play',()=>{if(!guide.hidden)leaveTour(true)});
movie.addEventListener('seeked',()=>{
 if(!guide.hidden && targetTime===null && Math.abs(movie.currentTime-stops[current][0])>.2)leaveTour();
});
document.addEventListener('keydown',e=>{
  if(!guide.hidden && e.key==='Escape'){leaveTour();tour.focus({preventScroll:true})}
});
tour.hidden=false;
// A native Back may reload the document. Remember the open stop on this
// history entry, independently of copied scene links and the playback clock.
flight?.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  // Playback can reach a new planet without moving the original scene hash.
  // Save the open stop on this history entry only, with no extra Back step.
  const scene=chapters[current].hash;
  try{history.replaceState({...history.state,filmFlight:scene},'',scene)}catch{}
});
reading?.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  try{history.replaceState({...history.state,filmReading:chapters[current].hash},'')}catch{}
});
window.addEventListener('pageshow',()=>{
  const url=new URL(location.href);
  const flag=url.searchParams.getAll('tour');
  const fromReader=flag.length===1&&flag[0]==='1'&&chapterFromHash()>=0;
  const back=history.state?.filmReading===chapters[current].hash;
  const fromFlight=history.state?.filmFlight===chapters[current].hash;
  if(!fromReader&&!back&&!fromFlight)return;
  // Consume the request once. Closing the guide and reloading stays closed.
  const state={...history.state};
  delete state.filmReading;
  delete state.filmFlight;
  if(fromReader)url.searchParams.delete('tour');
  try{history.replaceState(state,'',url.href)}catch{}
  const stop=current;
  requestAnimationFrame(()=>{
    if(stop!==current)return;
    if(guide.hidden&&!requested)tour.click();
    if(fromFlight&&flight&&!flight.hidden&&!guide.hidden){
      flight.focus({preventScroll:true});
      const box=flight.getBoundingClientRect();
      if(box.top<0||box.bottom>innerHeight)flight.scrollIntoView({block:'nearest',behavior:'instant'});
    }
  });
});

// Some Chromium connections suspend a long byte-range response until the server times out.
// On a fast desktop connection, read the selected file once after Play. All other paths
// retain native streaming, including mobile, data saver, chapters and the HD fallback.
let pendingRead=null;
let bufferedUrl=null;
function cancelRead() {
  if(!pendingRead)return;
  pendingRead.abort();
  pendingRead=null;
  start.removeAttribute('aria-busy');
  start.lastElementChild.textContent='Play film';
}
async function startFilm(){
  if(pendingRead){cancelRead();play();return;}
  const connection=navigator.connection;
  const desktopChrome=navigator.userAgentData?.brands?.some(b=>b.brand==='Chromium')&&!navigator.userAgentData.mobile;
  if(requested||currentFormat!=='4K'||targetTime>0||!desktopChrome||connection?.saveData||
     (connection?.effectiveType&&connection.effectiveType!=='4g')||location.protocol==='file:'){
    play();return;
  }
  const read=new AbortController();
  pendingRead=read;
  start.setAttribute('aria-busy','true');
  start.lastElementChild.textContent='Loading 4K…';
  const timeout=setTimeout(()=>read.abort(),2200);
  try {
    const response=await fetch(files['4K'],{signal:read.signal});
    if(!response.ok||response.headers.get('content-type')?.split(';')[0]!=='video/mp4')throw Error();
    const file=await response.blob();
    if(read!==pendingRead)return;
    if(file.size===49504420){
      bufferedUrl=URL.createObjectURL(file);
      movie.src=bufferedUrl;
    }
  } catch { /* Continue with the native player below. */ }
  finally { clearTimeout(timeout); }
  if(read!==pendingRead)return;
  cancelRead();
  play();
}
start.addEventListener('click',startFilm);
movie.addEventListener('loadstart',()=>{
  if(bufferedUrl&&movie.src!==bufferedUrl){
    URL.revokeObjectURL(bufferedUrl);bufferedUrl=null;
  }
});
// A stalled transfer can report several seconds buffered while playback has already stopped.
// Retry a stalled native stream once at the current frame, only if it has stopped progressing.
let rescue=null;
let rescued=false;
function stopRescue(){clearTimeout(rescue);rescue=null;}
function watchStream(){
  if(rescue||movie.paused||movie.ended||rescued||!movie.currentTime||bufferedUrl)return;
  const at=movie.currentTime;
  rescue=setTimeout(()=>{
    rescue=null;
    if(movie.paused||movie.ended||movie.error||movie.seeking||Math.abs(movie.currentTime-at)>.05||!guide.hidden)return;
    rescued=true;
    targetTime=at;
    notice.textContent='Reconnecting…';
    const retryFile=new URL(files[currentFormat],location.href);
    retryFile.searchParams.set('resume','1');
    movie.src=retryFile.href;
    movie.load();
    play();
  },1400);
}
for(const event of ['waiting','stalled'])movie.addEventListener(event,watchStream);
for(const event of ['pause','playing','seeking','ended'])movie.addEventListener(event,stopRescue);
movie.addEventListener('playing',()=>{if(notice.textContent==='Reconnecting…')notice.textContent='';});

function previewStop(index) {
  const cue=chapters[index];
  const label=cue.getAttribute('aria-label').split(',')[0];
  movie.poster=stillURL(cue);
  const text=index?'Play from '+label:'Play film';
  start.lastElementChild.textContent=text;
  start.setAttribute('aria-label',text+' with sound');
}
function dismissEnd() {
  const end=document.querySelector('.arrival');
  if(!end || end.hidden)return;
  const active=end.contains(document.activeElement);
  end.hidden=true;
  movie.controls=true;
  if(active) movie.focus({preventScroll:true});
}
const finale=document.querySelector('.arrival');
movie.addEventListener('ended',()=>{
  const active=document.activeElement===movie;
  movie.controls=false;
  finale.hidden=false;
  if(active) finale.querySelector('a').focus({preventScroll:true});
});
movie.addEventListener('play',dismissEnd);
movie.addEventListener('seeking',()=>{if(!movie.ended)dismissEnd()});
document.querySelector('#replay').addEventListener('click',()=>{
  dismissEnd();
  const query=new URLSearchParams(location.search);query.delete('t');history.replaceState(null,'',location.pathname+(query.toString()?'?'+query:''));
  showChapter(0);
  movie.currentTime=0;
  play();
});
const copier=document.querySelector('#copy-scene');
const manual=document.querySelector('#manual-scene');
const response=document.querySelector('#scene-response');
copier.hidden=false;
copier.addEventListener('click',async()=>{
  const selected=chapters[current];
  const label=selected.getAttribute('aria-label').split(',')[0];
  const link=new URL(selected.hash,document.querySelector('link[rel=canonical]').href);
  manual.hidden=true;
  try {
    await navigator.clipboard.writeText(link.href);
    response.textContent='Link copied for '+label;
  } catch {
    response.textContent='Copy the link for '+label;
    manual.value=link.href;
    manual.hidden=false;manual.focus();manual.select();
  }
});

// Switching formats cancels pending reads. Initialise the player first.
if(navigator.connection?.saveData) switchQuality('HD');
