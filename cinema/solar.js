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

function showChapter(index, announce = false) {
  current = index;
  chapters.forEach((chapter, i) => {
    if (i === index) chapter.setAttribute("aria-current", "step");
    else chapter.removeAttribute("aria-current");
  });
  const label = chapters[index].getAttribute("aria-label");
  chapterName.textContent = label;
  if (announce) status.textContent = label;
}

function chapterFromHash() {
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
if (initial >= 0) {
  targetTime = times[initial];
  window.addEventListener("load", () => {
    requestAnimationFrame(() => {
      if (chapterFromHash() === initial) window.scrollTo(0, 0);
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
  if (index >= 0) select(index);
  else if (!location.hash) select(0);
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
  if (index >= 0 && index !== current) showChapter(index);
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
if(navigator.connection?.saveData) switchQuality('HD');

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
const guide=document.querySelector('#light-tour');
const tour=document.querySelector('#explore-light');
const prev=document.querySelector('#previous-world');
const next=document.querySelector('#next-world');
const note=document.querySelector('#world-note');
const sourceLink=document.querySelector('#world-source');
function inspect(index,changeHash=false) {
  cancelRead();
  const [at,name,delay,text,source]=stops[index];
  movie.pause();
  continueOnLoad=false;
  if(changeHash && location.hash!==chapters[index].hash) history.pushState(null,'',chapters[index].hash);
  showChapter(index);
  guide.querySelector('h3').textContent=name;
  note.textContent=text;
  guide.querySelector('.lag').textContent='≈ '+delay;
  sourceLink.href='https://science.nasa.gov/'+source+'/';
  sourceLink.setAttribute('aria-label','NASA source for '+name);
  guide.querySelector('.number').textContent=(index+1)+' / '+stops.length;
  prev.setAttribute('aria-disabled',String(index===0));
  next.setAttribute('aria-disabled',String(index===stops.length-1));
  targetTime=at;
  if(recovery.hidden){
    movie.controls=false;
    screen.classList.add('has-played');
    start.hidden=true;
    prepare();
    applyPendingTime();
  }
}
function leaveTour() {
  if(recovery.hidden) movie.controls=true;
  guide.hidden=true;
  tour.setAttribute('aria-expanded','false');
  tour.textContent='Explore the planets';
}
tour.addEventListener('click',()=>{
  if(!guide.hidden){leaveTour();return}
  guide.hidden=false;
  tour.setAttribute('aria-expanded','true');
  tour.textContent='Close explorer';
  inspect(current);
  if (screen.getBoundingClientRect().top<0 || guide.getBoundingClientRect().bottom>innerHeight)
    screen.scrollIntoView({block:'start'});
});
prev.addEventListener('click',()=>{if(current>0)inspect(current-1,true)});
next.addEventListener('click',()=>{if(current<stops.length-1)inspect(current+1,true)});
document.querySelector('#continue-film').addEventListener('click',()=>{
  leaveTour();
  movie.focus({preventScroll:true});
  play();
});
movie.addEventListener('play',()=>{if(!guide.hidden)leaveTour()});
movie.addEventListener('seeked',()=>{
 if(!guide.hidden && targetTime===null && Math.abs(movie.currentTime-stops[current][0])>.2)leaveTour();
});
document.addEventListener('keydown',e=>{
  if(!guide.hidden && e.key==='Escape'){leaveTour();tour.focus({preventScroll:true})}
});
tour.hidden=false;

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
