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

start.addEventListener("click", play);
retry.addEventListener("click", () => {
  start.hidden = false;
  start.focus({preventScroll: true});
  play();
});

document.querySelector(".choices").hidden=false;
const options = [...document.querySelectorAll('[data-quality]')];
const notice = document.querySelector('#quality-note');
const files = { '4K':'cinema/The-Long-Light-4K.mp4', HD:'cinema/The-Long-Light-HD.mp4' };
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
  const playing=(!movie.paused && !movie.ended)||continueOnLoad;
  const loaded=requested || screen.classList.contains('has-played');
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
