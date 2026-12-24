/* Two intervals of the same length on one Kepler ellipse. The geometry also renders
   at build time with no scripts. Distances integrate along the curve, not its chord. */
'use strict';
(function(root){
 const inNode=typeof module==='object'&&module.exports;
 const k=inNode?require('./kepler.js'):root.VoidKepler;
 if(!k)return;
 const fmt=new Intl.NumberFormat('en-GB',{maximumSignificantDigits:3});
 const arc=(centre,months)=>{
  const days=months*k.year/12;
  const points=[];
  let length=0,last,swept=0;
  for(let i=0;i<=512;i++){
   const next=k.point(centre+days*(i/512-.5));
   if(last){
    length+=Math.hypot(next.x-last.x,next.y-last.y);
    swept+=(last.x*next.y-last.y*next.x)/2;
   }
   if(i%8===0)points.push([(400+370*(k.e+next.x/k.a)).toFixed(2),(200+370*next.y/k.a).toFixed(2)]);
   last=next;
  }
  const d='M'+points.join('L');
  return {d,sector:d+'L'+(400+370*k.e).toFixed(2)+' 200Z',length,swept};
 };
 function compare(months){
  if(!Number.isInteger(months)||months<1||months>24)throw new RangeError('Months must be between 1 and 24');
  const near=arc(0,months),far=arc(k.P/2,months);
  const duration=months===12?'1 year':months===24?'2 years':months===1?'1 month':months+' months';
  const ratio=near.length/far.length;
  const readings=[near,far].map(v=>fmt.format(v.length)+' AU');
  const times=String(Math.round(ratio*10)/10);
  const announcement=duration+' at each end. Near the black hole, '+readings[0]+'. Far away, '+readings[1]+'. S2 travels '+times+' times as far near the black hole.';
  return {near,far,duration,times,readings,announcement};
 }
 if(inNode){module.exports=compare;if(require.main===module)process.stdout.write(JSON.stringify(compare(12)));return}
 const panel=document.getElementById('sweep');
 if(!panel)return;
 const seek=panel.querySelector('#months'),buttons=Array.from(panel.querySelectorAll('[data-span]'));
 function change(n){
  const c=compare(n);
  const next=document.querySelector('#orbit .next');
  next.href=n===12?'#sweep':'#sweep-'+n;
  next.firstChild.nodeValue='Compare '+(n===12?'a year':c.duration)+' at each end ';
  panel.querySelector('#share-sweep span').textContent='Share '+c.duration+' at each end';
  seek.value=String(n);seek.setAttribute('aria-valuetext',c.announcement);
  seek.style.setProperty('--level',(n-1)/23*100+'%');
  panel.querySelector('#sweep-reading').textContent=c.announcement;
  panel.querySelector('#span-time').textContent=c.duration;
  for(const [i,id] of ['near','far'].entries()){
   panel.querySelector('#'+id+'-sweep').setAttribute('d',c[id].sector);
   panel.querySelector('#'+id+'-line').setAttribute('d',c[id].d);
   panel.querySelector('#'+id+'-travel').textContent=c.readings[i];
  }
  panel.querySelector('#times').textContent=c.times;
  for(const b of buttons)b.setAttribute('aria-pressed',String(Number(b.dataset.span)===n));
 }
 function remember(){
  const key='sweep-'+seek.valueAsNumber;
  document.body.dataset.selection=key;
  try{history.replaceState({question:history.state?.question,view:key},'','#'+key)}catch{}
 }
 function restore(){
  const match=/^#sweep(?:-([0-9]{1,2}))?$/.exec(location.hash);
  if(!match)return;
  const n=match[1]?Number(match[1]):12;
  if(n<1||n>24)return;
  change(n);document.body.dataset.selection=match[1]?'sweep-'+n:'sweep';
  const target=location.hash;
  const align=()=>{if(location.hash===target)panel.scrollIntoView({block:'start',behavior:'instant'})};
  requestAnimationFrame(align);
  // Font loading and browser reload restoration can move the chapter by a line.
  // Only correct small offsets. Let visitors who have already scrolled keep their place.
  if(document.readyState!=='complete')window.addEventListener('pageshow',()=>{
   (document.fonts?.ready||Promise.resolve()).then(()=>requestAnimationFrame(()=>{
    if(Math.abs(panel.getBoundingClientRect().top)<32)align();
   }));
  },{once:true});
 }
 seek.oninput=()=>change(seek.valueAsNumber);
 seek.onchange=remember;
 for(const button of buttons)button.onclick=()=>{
  change(+button.dataset.span);remember();
  panel.querySelector('#sweep-summary').textContent=seek.getAttribute('aria-valuetext');
 };
 change(12);
 panel.querySelector('#sweep-panel').hidden=false;
 addEventListener('hashchange',restore);
 restore();
})(globalThis);
