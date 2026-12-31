'use strict';
(()=>{
 const by=id=>document.getElementById(id);
 const panel=by('evidence');
 if(!panel)return;
 const frames=by('ex-frames'),plates=Array.from(frames.querySelectorAll('.ex-plate')),bands=by('ex-bands');
 const selectors=Array.from(panel.querySelectorAll('.ex-anchor'));
 const routes=selectors.map(n=>'#'+n.id);
 const first=2,last=plates.length-2;
 const note=[
  'Both frames show noise at the centre. These two filters sample the shortest wavelengths in the set.',
  'Still no clear central spot. Both filters sit on the short side of the break. Try the next pair.',
  by('ex-caption').textContent,
  'The dark spot is visible in both frames. F200W straddles the break. F277W samples longer wavelengths.',
  'The central spot stands out in both filters. These two measurements have the smallest quoted uncertainties in this set.',
  'The centre is fainter in F444W. The signal remains visible even at the longest wavelengths shown here.'
 ];
 const back=by('ex-prev'),next=by('ex-next'),reset=by('ex-reset'),share=by('pair-share'),copy=by('ex-copy');
 const image=by('ex-print'),link=by('ex-figure').getAttribute('href'),error=by('ex-error');
 let position=first,attempt=0;
 function load(retry=false){
  // An anchor and the viewport observer can both arrive. Only a visitor retries.
  if(attempt&&!retry)return;
  panel.dataset.photo='loading';
  image.onload=()=>{
   panel.style.setProperty('--sheet','url('+JSON.stringify(image.src)+')');
   panel.dataset.photo='ready';error.hidden=true;
  };
  image.onerror=()=>{panel.dataset.photo='missing';error.hidden=false};
  image.src=attempt?link+'?retry='+attempt:link;
  attempt++;
 }
 by('ex-retry').onclick=()=>{error.hidden=true;load(true);next.focus({preventScroll:true})};
 const routeIndex=()=>{
  if(location.hash==='#evidence')return first;
  return routes.indexOf(location.hash);
 };
 const currentHash=()=>position===first?'#evidence':routes[position];
 const describe=plate=>{
  const data=plate.dataset;
  return data.band+' '+Number(data.low).toFixed(3)+'–'+Number(data.high).toFixed(3)+' µm';
 };
 function display(index,manual=false){
  position=index;
  const a=plates[index],b=plates[index+1];
  plates.forEach((plate,i)=>plate.hidden=i!==index&&i!==index+1);
  back.setAttribute('aria-disabled',index===0?'true':'false');
  next.setAttribute('aria-disabled',index===last?'true':'false');
  reset.hidden=index===first;
  const title='Filters '+(index+1)+' & '+(index+2)+' of 7';
  by('ex-position').textContent=title;
  panel.querySelectorAll('.ex-dots i').forEach((dot,i)=>dot.classList.toggle('on',i===index||i===index+1));
  by('ex-caption').textContent=note[index];
  by('ex-live').textContent=title+'. '+[a,b].map(p=>p.dataset.band+', '+p.querySelector('figcaption span:last-child').textContent).join('. ')+'. '+note[index];
  bands.querySelectorAll('.ex-axis i').forEach((bar,i)=>{
   const {low,high}=[a,b][i].dataset;
   bar.style.left=low*20+'%';bar.style.width=(high-low)*20+'%';
  });
  by('ex-range').textContent=describe(a)+' · '+describe(b);
  copy.hidden=true;
  if(!manual)return;
  if(location.hash!==currentHash()){
   const replace=routeIndex()!==-1;
   try{history[replace?'replaceState':'pushState'](history.state,'',currentHash())}catch{}
  }
 }
 function change(step){
  const target=position+step;
  if(target<0||target>last)return;
  display(target,true);
 }
 back.onclick=()=>change(-1);next.onclick=()=>change(1);
 reset.onclick=()=>{display(first,true);next.focus({preventScroll:true})};
 by('ex-control').onkeydown=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  if(e.key==='ArrowRight')change(1);
  else if(e.key==='ArrowLeft')change(-1);
  else if(e.key==='Home')display(0,true);
  else if(e.key==='End')display(last,true);
  else return;
  e.preventDefault();
 };
 let start=null;
 frames.addEventListener('touchstart',e=>{
  start=e.touches.length===1?e.touches[0]:null;
 },{passive:true});
 frames.addEventListener('touchcancel',()=>{start=null},{passive:true});
 frames.addEventListener('touchend',e=>{
  const from=start,to=e.changedTouches[0];start=null;
  if(!from||!to||e.touches.length)return;
  const dx=to.clientX-from.clientX;
  if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(to.clientY-from.clientY)*1.6)change(dx<0?1:-1);
 },{passive:true});
 function dismiss(){copy.hidden=true;share.focus({preventScroll:true})}
 by('ex-done').onclick=dismiss;
 copy.onkeydown=e=>{if(e.key==='Escape')dismiss()};
 const input=by('ex-address');
 input.onclick=()=>input.select();
 copy.onsubmit=async e=>{
  e.preventDefault();input.focus();input.select();
  try{await navigator.clipboard.writeText(input.value);by('ex-message').textContent='Link copied'}
  catch{by('ex-message').textContent='Choose Copy on your device'}
 };
 share.onclick=async()=>{
  const u=new URL(location.protocol==='file:'?'https://www.voidastra.com/deep-field.html':location.href);
  u.search='';u.hash=currentHash();
  const url=u.href;
  if(navigator.share)try{await navigator.share({title:'MoM-z14 · '+by('ex-position').textContent,url});return}catch(e){if(e.name==='AbortError')return}
  input.value=url;by('ex-message').textContent='';copy.hidden=false;input.focus();input.select();
 };
 function follow(){
  if(location.hash==='#spectrum'){load();return}
  const n=routeIndex();
  if(n===-1)return;
  display(n);load();
 }
 display(first);panel.dataset.active='true';
 by('ex-control').hidden=share.hidden=bands.hidden=false;
 if('IntersectionObserver' in window){
  const arrivals=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){arrivals.disconnect();load()}
  },{rootMargin:'120px 0px'});
  arrivals.observe(panel);
 }else load();
 window.addEventListener('hashchange',follow);
 window.addEventListener('pageshow',e=>{if(e.persisted)follow()});
 follow();
})();
