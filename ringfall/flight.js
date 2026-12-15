'use strict';
(()=>{
 const main=document.querySelector('main'),articles=[...document.querySelectorAll('article')];
 const links=[...document.querySelectorAll('.stops a')],notice=document.querySelector('#announce');
 const fit=document.querySelector('#fit');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 let at=-1,touch=null,timer;
 function clearCut(){
  clearTimeout(timer);
  articles.forEach(a=>a.classList.remove('outgoing','arrive'));
 }
 function show(){
  const i=Math.max(0,articles.findIndex(a=>'#'+a.id===location.hash));
  if(at===i)return;
  const last=articles[at],next=articles[i];
  const transfer=last?.contains(document.activeElement);
  clearCut();
  links.forEach((link,n)=>{
   if(n===i)link.setAttribute('aria-current','step');
   else link.removeAttribute('aria-current');
   articles[n].classList.toggle('current',i===n);
   articles[n].setAttribute('aria-hidden',String(n!==i));
  });
  if(last&&!reduce.matches&&!main.classList.contains('fitted')){
   last.classList.add('outgoing');next.classList.add('arrive');
   timer=setTimeout(clearCut,980);
  }
  at=i;
  const name=next.querySelector('h2').textContent;
  document.title=name+' · Ringfall · VOID';
  notice.textContent=(i+1)+' of 4. '+name+'. '+next.querySelector('.line').textContent;
  if(transfer)links[at].focus({preventScroll:true});
 }
 function move(i,focus=false){
  if(i===at||i<0||i>=articles.length)return;
  const hash='#'+articles[i].id;
  try{history.pushState(null,'',hash)}catch{location.hash=hash}
  show();
  if(focus)links[i].focus({preventScroll:true});
 }
 function full(){
  clearCut();
  const active=main.classList.toggle('fitted');
  fit.setAttribute('aria-pressed',String(active));
  fit.querySelector('span').textContent=active?'Show text':'Full frame';
  fit.title=active?'Show text':'Show full frame';
  notice.textContent=active?articles[at].querySelector('img').alt:articles[at].querySelector('.line').textContent;
 }
 const ticket=new URLSearchParams(location.search).get('cue')||'';
 const parsed=/^(\d{1,5})\.(finished|tight|uhd|mobile)\.([01])$/.exec(ticket);
 const origin=parsed&&Number(parsed[1])<15750?parsed:null;
 const mode=origin?origin[2]:location.search==='?quality=mobile'||navigator.connection?.saveData===true?'mobile':'finished';
 const suffix='.'+mode+'.'+(origin?origin[3]:'0');
 const close=document.querySelector('header a.exit');
 if(origin)close.href='index.html#rf='+origin[1]+suffix;
 else if(mode==='mobile')close.href='index.html#mobile';
 articles.forEach((a,i)=>{
  const jump=a.querySelector('.jump');
  jump.href='index.html#rf='+a.dataset.ms+suffix;
  links[i].addEventListener('click',e=>{
   if(e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
   e.preventDefault();move(i);
  });
 });
 addEventListener('hashchange',show);
 addEventListener('popstate',show);
 addEventListener('pageshow',show);
 addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;
  if(e.key==='Escape'&&main.classList.contains('fitted')){full();fit.focus();return}
  const left=e.key==='ArrowLeft',right=e.key==='ArrowRight',onNav=links.includes(e.target);
  if(left||right||onNav&&['Home','End'].includes(e.key)){
   e.preventDefault();move(left?at-1:right?at+1:e.key==='Home'?0:articles.length-1,onNav);
  }
 });
 main.addEventListener('touchstart',e=>{
  const t=e.touches[0];
  touch=e.touches.length===1&&!e.target.closest('a,button')?{x:t.clientX,y:t.clientY}:null;
 },{passive:true});
 main.addEventListener('touchcancel',()=>touch=null,{passive:true});
 main.addEventListener('touchend',e=>{
  if(!touch)return;
  const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;
  touch=null;
  if(Math.abs(dx)>46&&Math.abs(dx)>1.5*Math.abs(dy))move(at+(dx<0?1:-1));
 },{passive:true});
 fit.hidden=false;fit.title='Show full frame';fit.onclick=full;
 document.body.classList.add('live');
 show();
})();
