(()=>{
 const lab=document.getElementById('read-light');
 const query=new URLSearchParams(location.search);
 const fields=query.getAll('light');
 const valid=/^([1-3]),(0|[1-9][0-9]?|1[0-5][0-9]|160)$/;
 const linked=fields.length===1&&!query.has('run')&&valid.exec(fields[0]);
 const back=lab&&performance.getEntriesByType('navigation')[0]?.type==='back_forward';
 const match=(back&&valid.exec(history.state?.lcMoment))||linked;
 if(!lab){
  const link=document.querySelector('a[href="lab.html#read-light"]');
  if(link&&match&&location.hash==='#lens'){
   link.href='lab.html?light='+match[0]+'#read-light';
   link.textContent='Return to curve '+match[1]+' at the same point ↗';
  }
  return;
 }
 const moment=lab.querySelector('.lc-moment'),bookmark=moment.querySelector('a');
 const lens=lab.querySelector('a[href$="#lens"]');
 const transit=document.querySelector('#transit a[href="#read-light"]');
 const webb=lab.querySelector('.lc-webb');
 const returning=back&&match&&match[1]==='3'&&history.state?.lcWebb;
 const selected=match&&(returning||location.hash==='#read-light');
 const start=selected?Number(match[1])-1:0;
 let keyNow;
 webb.addEventListener('click',e=>{
  if(!e.target.closest('a')||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  try{history.replaceState({...history.state,lcMoment:keyNow,lcWebb:progressCount(),lcWebbTarget:[...webb.querySelectorAll('a')].indexOf(e.target.closest('a'))},'')}catch{}
 });
 function progressCount(){return steps.filter(s=>s.dataset.solved).length}
 lens.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
  // Preserve the current view on Back without changing a saved Lab URL.
  try{history.replaceState({...history.state,lcMoment:keyNow,lcWebb:0},'')}catch{}
 });
 function point(index,position){
  keyNow=(index+1)+','+position;
  const key='?light='+keyNow;
  bookmark.href='lab.html'+key+'#read-light';
  bookmark.textContent='Curve '+(index+1)+' · Point '+(position+1)+' of 161 ↗';
  lens.href='read-quest-microlensing.html'+key+'#lens';
  transit.textContent='Return to curve '+(index+1)+' ↓';
 }

 const steps=[...lab.querySelectorAll('.lc-case')],progress=lab.querySelector('#lc-progress');
 function show(index){
  steps.forEach((s,i)=>{s.hidden=i!==index});
  progress.hidden=false;
  progress.textContent=(index+1)+' / '+steps.length;
  const step=steps[index];
  moment.open=false;
  point(index,step.querySelector('input').valueAsNumber);
  const heading=step.querySelector('h2');
  heading.focus({preventScroll:true});
  lab.scrollIntoView({behavior:'instant',block:'start'});
 }
 for(const [i,step] of steps.entries()){
  const select=s=>step.querySelector(s),scan=select('input'),status=select('.lc-response'),next=select('.lc-next');
  const lines=[...step.querySelectorAll('.lc-chart polyline')],cursor=select('.lc-cursor'),dots=cursor.querySelectorAll('circle');
  const answers=[...step.querySelectorAll('.lc-choices button')];
  const reveal=select('.lc-reveal'),objects=reveal.querySelectorAll('.lc-object');
  const plot=select('.lc-chart svg');
  function read(){
   const n=scan.valueAsNumber;
   if(!step.hidden)point(i,n);
   const displacement=(n-80)*(i===1 ? .04*20 : .02*39);
   for(const object of objects)object.setAttribute('cx',displacement);
   const values=lines.map((line,j)=>{
    const {x,y}=line.points.getItem(n);
    if(!j)cursor.setAttribute('transform','translate('+x+' 0)');
    dots[j].setAttribute('cy',y);
    const flux=100+(i===1?(152-y)/.92:(37-y)/27);
    return (lines.length===1?'':(j?'B ':'A '))+Number(flux.toFixed(1))+'%';
   });
   select('output').textContent=values.join('  ·  ');
   scan.setAttribute('aria-valuetext',Math.round(n/1.6)+' percent through, brightness '+values.join(', '));
  }
  function reset(){
   if(i===2){webb.hidden=true;webb.open=false}
   scan.value=80;reveal.hidden=true;read();
   status.textContent='';next.hidden=true;
   answers.forEach(b=>{b.removeAttribute('aria-disabled');delete b.dataset.mark});
   delete step.dataset.solved;
  }
  scan.addEventListener('input',read);
  function scrub(e){
   const box=plot.getBoundingClientRect();
   const position=((e.clientX-box.left)*360/box.width-49)/298;
   scan.value=Math.round(160*Math.max(0,Math.min(1,position)));
   read();
  }
  plot.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   plot.setPointerCapture(e.pointerId);scrub(e);
  });
  plot.addEventListener('pointermove',e=>{if(plot.hasPointerCapture(e.pointerId))scrub(e)});
  plot.classList.add('lc-ready');
  dots[1].setAttribute('visibility',lines.length===1?'hidden':'visible');
  cursor.setAttribute('visibility','visible');
  select('.lc-probe').hidden=false;
  select('.lc-choices').hidden=false;
  select('.lc-static').hidden=true;
  step.hidden=i!==start;
  function answer(b,restoring=false){
   if(step.dataset.solved)return;
   const right=b.value===step.dataset.right;
   b.dataset.mark=right?'right':'wrong';
   if(!right){
    status.textContent='Try again. '+step.dataset.hint;
   }else{
    step.dataset.solved='true';reveal.hidden=false;
    const complete=steps.every(s=>s.dataset.solved);
    status.textContent=(complete?'Three solved. ':'Correct. ')+select('.lc-static p').lastChild.textContent.trim();
    answers.forEach(a=>a.setAttribute('aria-disabled','true'));
    if(i===2)webb.hidden=false;
    next.hidden=false;
    if(complete)progress.textContent='3 / 3 ✓';
    if(i===steps.length-1)next.textContent=complete?'Try again ↻':'Start at curve 1 ↻';
   }
   if(restoring)return;
   const end=(right?(i===2?webb.querySelector('summary'):next):status).getBoundingClientRect().bottom;
   if(end>innerHeight-12)window.scrollBy({top:end-innerHeight+16,behavior:'instant'});
  }
  answers.forEach(b=>b.onclick=()=>answer(b));
  next.onclick=()=>{if(i===steps.length-1)lab.dispatchEvent(new Event('lc-reset'));show((i+1)%steps.length)};
  lab.addEventListener('lc-reset',reset);
  reset();
  if(i===start&&selected){scan.value=match[2];read()}
  if(returning&&i>=steps.length-returning)answer(answers.find(b=>b.value===step.dataset.right),true);
 }
 if(!selected)transit.textContent='Test yourself · Read the light ↓';
 lab.querySelector('a[href="#transit"]').addEventListener('click',()=>{
  transit.textContent='Return to curve '+(steps.findIndex(s=>!s.hidden)+1)+' ↓';
 });
 if(returning)webb.open=true;
 if(returning!==3)progress.textContent=(start+1)+' / '+steps.length;
 lab.addEventListener('lc-reset',()=>{
  if(history.state?.lcWebb)try{history.replaceState({...history.state,lcMoment:null,lcWebb:0},'')}catch{}
 });
 // A browser can restore form values after deferred scripts have run.
 window.addEventListener('pageshow',()=>{
  const control=lab.querySelector('.lc-case:not([hidden]) input');
  if(control)control.dispatchEvent(new Event('input'));
  if(webb.open&&history.state?.lcWebb){
   const target=webb.querySelectorAll('a')[history.state.lcWebbTarget];
   if(target)requestAnimationFrame(()=>{
    target.focus({preventScroll:true});
    const box=target.getBoundingClientRect();
    if(box.top<0||box.bottom>innerHeight)target.scrollIntoView({block:'center',behavior:'instant'});
   });
  }
 });
 moment.hidden=false;
 progress.hidden=false;
})();
