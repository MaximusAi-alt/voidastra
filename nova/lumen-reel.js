/* Progressive poster chooser. The original six articles and scene links remain the list. */
(() => {
 const theatre=document.getElementById('cinema');
 if (!theatre || !window.MutationObserver) return;
 const find=selector=>theatre.querySelector(selector);
 const films=Array.from(theatre.querySelectorAll('.cut'));
 const main=films.map(f=>f.querySelector('.cut-main'));
 const chooser=find('.reel-nav'),mode=find('#reel-mode'),count=find('#reel-count');
 const strip=find('.reel-picks'),cuts=find('.cuts');
 if (!mode||!films.length||!main.every(Boolean))return;
 let index=0,all=false;
 const title=i=>main[i].querySelector('strong').textContent;
 const buttons=films.map((f,i)=>{
  const button=document.createElement('button');
  button.type='button';
  button.setAttribute('aria-label','Show '+title(i));
  button.title=title(i);
  const picture=document.createElement('img');
  picture.alt='';picture.loading='lazy';picture.decoding='async';
  picture.src=main[i].querySelector('img').dataset.preview;
  button.appendChild(picture);
  button.addEventListener('click',()=>select(i));
  strip.appendChild(button);
  return button;
 });
 function select(i,move=false){
  index=(i+films.length)%films.length;
  films.forEach((f,n)=>{
   f.toggleAttribute('data-show',n===index);
   buttons[n].setAttribute('aria-pressed',String(index===n));
  });
  if(move)buttons[index].focus({preventScroll:true});
  count.textContent=String(index+1).padStart(2,'0')+' / '+String(films.length).padStart(2,'0');
  find('.reel-live').textContent=title(index)+', '+(index+1)+' of '+films.length;
 }
 function sync(){
  const filtered=films.some(f=>f.hidden)||['query','kind','band'].some(id=>document.getElementById(id)?.value);
  const anchor=films.find(f=>f.id&&location.hash==='#'+f.id);
  const browse=!filtered&&!anchor;
  theatre.toggleAttribute('data-reel',browse&&!all);
  mode.hidden=!browse;
  chooser.hidden=!browse||all;
  mode.textContent=all?'Posters':'All films';
  mode.setAttribute('aria-label',all?'Show poster carousel':'List all films');
 }
 find('#reel-left').addEventListener('click',()=>select(index-1));
 find('#reel-right').addEventListener('click',()=>select(index+1));
 mode.addEventListener('click',()=>{all=!all;sync()});
 strip.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  const at=buttons.indexOf(e.target);
  const choice={ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:films.length-1}[e.key];
  if(at<0||typeof choice!=='number')return;
  e.preventDefault();select(choice,true);
 });
 let start,blockedUntil=0;
 cuts.addEventListener('pointerdown',e=>{
  start=e.isPrimary&&e.button===0&&theatre.hasAttribute('data-reel')&&e.target.closest('.cut-main')?
   {x:e.clientX,y:e.clientY,id:e.pointerId}:null;
 });
 cuts.addEventListener('pointercancel',()=>{start=null});
 cuts.addEventListener('pointerup',e=>{
  if(!start||start.id!==e.pointerId)return;
  const dx=e.clientX-start.x,dy=e.clientY-start.y;
  start=null;
  if(Math.abs(dx)<45||Math.abs(dx)<1.65*Math.abs(dy))return;
  blockedUntil=performance.now()+360;
  select(index+(dx<0?1:-1));
 });
 cuts.addEventListener('click',e=>{
  if(e.detail&&performance.now()<blockedUntil){e.preventDefault();e.stopImmediatePropagation();blockedUntil=0}
 },true);
 new MutationObserver(sync).observe(cuts,{attributes:true,subtree:true,attributeFilter:['hidden']});
 for(const id of ['query','band','kind','clear','reset']){
  const el=document.getElementById(id);
  el?.addEventListener(id==='query'?'input':el.tagName==='SELECT'?'change':'click',sync);
 }
 addEventListener('hashchange',sync);
 addEventListener('pageshow',sync);
 // Preserve the selected poster for Back without creating another history entry.
 main.forEach((a,i)=>a.addEventListener('click',()=>{
  if(!theatre.hasAttribute('data-reel'))return;
  try{history.replaceState({...history.state,voidPoster:i},'')}catch{}
 }));
 const saved=history.state?.voidPoster;
 select(Number.isInteger(saved)&&saved>=0&&saved<films.length?saved:0);
 sync();
})();
