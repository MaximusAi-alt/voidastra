(()=>{
'use strict';
const el=id=>document.getElementById(id),v=el('movie'),start=el('start'),status=el('status');
const chapters=Array.from(document.querySelectorAll('[data-at]')),qualities=Array.from(document.querySelectorAll('[data-file]'));
const length=Number(document.querySelector('.duration time').dateTime.slice(2,-1));
let running=false,pending=null,last=0,shown=-1,quality=0,request=0;
const stamp=t=>'00:'+String(Math.floor(t)).padStart(2,'0');
function readTime(){
 const x=new URLSearchParams(location.search).get('t');
 return x&&/^\d{1,2}(\.\d{1,3})?$/.test(x)&&+x<length?+x:0;
}
function show(t){
 const i=chapters.reduce((found,c,j)=>t>=Number(c.dataset.at)?j:found,0);
 el('time').textContent=stamp(t);
 if(i===shown)return;
 shown=i;
 const c=chapters[i];
 chapters.forEach(b=>b===c?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current'));
 el('chapter').textContent=c.dataset.title;
 el('now').textContent='Scene '+(i+1)+' of '+chapters.length;
 el('copy').textContent=c.dataset.copy;
 el('story').href=c.dataset.link;
 el('story').querySelector('span').textContent=c.dataset.action;
 
}
function seek(){
 if(!running||pending===null||v.readyState<1||!Number.isFinite(v.duration))return;
 const pos=Math.max(0,Math.min(pending,v.duration-.04));
 v.currentTime=pos;last=pos;pending=null;show(pos);
}
function cue(t){
 last=t;pending=t;show(t);
 if(!running)v.poster=t===0?v.dataset.cover:chapters[shown].dataset.preview;
 seek()
}
function play(){
 const id=++request;
 const focus=document.activeElement===start;
 el('error').hidden=true;start.hidden=true;running=true;v.controls=true;status.textContent='';
 seek();
 const promise=v.play();
 if(focus)v.focus({preventScroll:true});
 if(promise)promise.catch(e=>{
  if(id!==request||e.name==='AbortError'||v.error)return;
  status.textContent='Use the player controls to start the film.';v.controls=true;
 });
}
function change(i,force=false){
 if(!force&&quality===i)return;
 const playOn=running&&!v.paused&&!v.ended&&!v.error;
 const t=v.ended?0:pending??(v.error?last:v.currentTime);
 quality=i;request++;
 for(const [j,b] of qualities.entries())b.setAttribute('aria-pressed',String(j===i));
 el('error').hidden=true;status.textContent='';
 v.pause();pending=t;last=t;
 v.preload=running?'metadata':'none';v.src=qualities[i].dataset.file;
 if(running){v.load();if(playOn)play()}
 else cue(t);
}
qualities.forEach((btn,i)=>btn.onclick=()=>change(i));
chapters.forEach(c=>c.onclick=()=>{
 const t=Number(c.dataset.at);
 if(v.error)change(quality,true);
 cue(t);
 status.textContent='';
});
for(const event of ['loadedmetadata','loadeddata','canplay'])v.addEventListener(event,seek);
for(const event of ['timeupdate','seeked'])v.addEventListener(event,()=>{
 if(running&&pending===null&&!v.error){last=v.currentTime;show(last)}
});
v.addEventListener('error',()=>{
 if(!v.error)return;
 el('error').hidden=false;start.hidden=true;
 status.textContent=quality===0?'Try the smaller HD file or read the film below.':'Try another quality or read the film below.';
});
el('retry').onclick=()=>{change(quality,true);play()};
el('error').querySelector('a').onclick=()=>{el('script').open=true};
start.onclick=play;
v.dataset.cover=v.getAttribute('poster');
v.controls=false;
start.hidden=false;
document.querySelector('.tools').hidden=false;
document.querySelector('.reel').hidden=false;
cue(readTime());
if(location.hash==='#script')el('script').open=true;
const dlg=document.querySelector('dialog'),field=el('address'),moment=el('moment');
let point=0;
function link(){
 const url=new URL(document.querySelector('link[rel=canonical]').href);
 if(['localhost','127.0.0.1'].includes(location.hostname)){
  url.protocol=location.protocol;url.host=location.host;url.pathname=location.pathname;
 }
 if(moment.checked&&point>0)url.searchParams.set('t',point);
 field.value=url.href;el('notice').textContent='';
}
if(typeof dlg.showModal==='function'){
 const share=el('share');share.hidden=false;
 dlg.addEventListener('close',()=>share.focus({preventScroll:true}));
 share.onclick=()=>{
  point=v.ended?0:Math.min(length-.01,Math.round((pending??v.currentTime)*100)/100);
  if(!v.paused)v.pause();
  moment.checked=point>0;moment.disabled=!point;
  el('point').textContent=stamp(point)+(point%1?point.toFixed(2).slice(-3):'');
  link();dlg.showModal();
 };
 moment.onchange=link;
 field.onfocus=()=>field.select();
 el('copyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText(field.value);el('notice').textContent='Link copied.'}
  catch{field.focus();field.select();el('notice').textContent='Copy the selected link.'}
 };
 if(navigator.share){
  el('native').hidden=false;
  el('native').onclick=async()=>{
   try{await navigator.share({title:document.title,url:field.value});dlg.close()}
   catch(e){if(e.name!=='AbortError'){field.focus();field.select();el('notice').textContent='Copy the selected link.'}}
  };
 }
}
})();
