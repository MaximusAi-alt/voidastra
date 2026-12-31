'use strict';
(()=>{
 const id=name=>document.getElementById(name),panel=id('signals');
 if(!panel)return;
 const nav=id('signal-pick'),choices=[...nav.querySelectorAll('[data-signal]')];
 const keys=choices.map(a=>a.dataset.signal),originals=[...panel.querySelectorAll('[data-frame]')];
 const load=id('signal-load'),retry=load.querySelector('button'),plate=id('signal-plate');
 const share=id('signal-share'),copy=id('signal-copy'),input=id('signal-url'),notice=copy.querySelector('span');
 let current='combined',pointer=null,dirty=false;
 const route=v=>'#signal-'+v;
 function availability(state){
  const waiting=state==='pending';
  plate.setAttribute('aria-busy',String(waiting));
  load.hidden=state==='ready';retry.hidden=state!=='missing';
  load.querySelector('span').textContent=waiting?'Loading 4K map…':load.hidden?'':'Map unavailable';
 }
 function choose(key,manual=false,again=false){
  const pos=keys.indexOf(key);if(pos<0)return;
  current=panel.dataset.signal=key;copy.hidden=true;
  choices.forEach((a,i)=>{if(pos===i)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
  const file=originals[pos];
  let img=file.querySelector('img');
  if(!img){
   img=new Image(4096,2048);
   img.alt=key==='23'?'A broad red stripe crosses the middle of the sky.':'The Milky Way appears as a narrower red stripe across the sky.';
   img.decoding='async';file.append(img);
  }
  const check=()=>{
   if(key!==current)return;
   const state=img.complete?(img.naturalWidth?'ready':'missing'):'pending';
   availability(state);img.hidden=state==='missing';
  };
  img.onload=img.onerror=check;
  if(!img.hasAttribute('src')||again){
   img.hidden=false;
   if(again)img.dataset.retry=String(1+Number(img.dataset.retry||0));
   img.src=again?file.getAttribute('href')+'?retry='+img.dataset.retry:file.getAttribute('href');
  }
  if(key==='combined'&&manual)img.loading='eager';
  check();
  if(!manual||location.hash===route(key))return;
  const inPanel=keys.some(k=>location.hash===route(k));
  try{history[inPanel?'replaceState':'pushState'](history.state,'',route(key))}
  catch{location.hash=route(key)}
 }
 function follow(){
  const key=keys.find(k=>location.hash===route(k));
  if(key||location.hash==='#signals'||location.hash==='#limit')choose(key||'combined');
 }
 choices.forEach((link,pos)=>{
  const key=keys[pos];
  link.href=route(key);
  link.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
   e.preventDefault();choose(key,true);
  });
  link.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
   if(e.key===' '){e.preventDefault();choose(key,true);return}
   const n={Home:0,End:2,ArrowRight:(pos+1)%3,ArrowLeft:(pos+2)%3}[e.key];
   if(!Number.isInteger(n))return;
   e.preventDefault();choices[n].focus({preventScroll:true});choose(keys[n],true);
  });
 });
 retry.onclick=()=>{
  choose(current,false,true);choices[keys.indexOf(current)].focus({preventScroll:true});
 };
 // A swipe changes frequency. Let the browser handle vertical scroll and pinch.
 plate.addEventListener('touchstart',e=>{
  pointer=e.touches.length===1&&!e.target.closest('button')?e.touches[0]:null;dirty=false;
 },{passive:true});
 plate.addEventListener('touchcancel',()=>{pointer=null},{passive:true});
 plate.addEventListener('touchend',e=>{
  const a=pointer,b=e.changedTouches[0];pointer=null;
  if(!a||!b||e.touches.length)return;
  const dx=b.clientX-a.clientX;
  if(Math.abs(dx)<34||Math.abs(dx)<1.6*Math.abs(b.clientY-a.clientY))return;
  if(e.cancelable)e.preventDefault();
  dirty=true;choose(keys[(keys.indexOf(current)+(dx<0?1:2))%3],true);
 },{passive:false});
 plate.addEventListener('click',e=>{if(dirty&&e.detail){e.preventDefault();dirty=false}},true);
 function close(){copy.hidden=true;share.focus({preventScroll:true})}
 id('signal-close').onclick=close;
 input.onclick=()=>input.select();
 copy.onkeydown=e=>{if(e.key==='Escape')close()};
 copy.onsubmit=async e=>{
  e.preventDefault();input.focus();input.select();
  try{await navigator.clipboard.writeText(input.value);notice.textContent='Link copied'}
  catch{notice.textContent='Choose Copy on your device'}
 };
 share.onclick=async()=>{
  const u=new URL(location.protocol==='file:'?'https://www.voidastra.com/deep-field.html':location.href);
  u.search='';u.hash=route(current);
  if(navigator.share)try{await navigator.share({title:'WMAP · '+choices[keys.indexOf(current)].textContent,url:u.href});return}catch(e){if(e.name==='AbortError')return}
  copy.hidden=false;notice.textContent='';input.value=u.href;input.focus();input.select();
 };
 share.hidden=false;
 choose(keys.find(k=>location.hash===route(k))||'combined');
 window.addEventListener('hashchange',follow);
 window.addEventListener('pageshow',event=>{if(event.persisted)follow()});
})();
