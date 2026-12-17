(()=>{
'use strict';
const stats=[[40,0,0],[45,0,0],[50,0,0],[55,0,0],[60,0,0],[63,0,0],[65,3,2],[70,6,5],[75,11,9],[80,17,15],[85,22,19],[90,30,27],[95,35,32],[100,41,38],[105,49,45],[110,54,50],[115,63,58],[120,72,67],[125,82,77],[130,97,91],[135,102,96],[140,108,101],[145,115,108],[150,121,114],[155,127,120],[160,137,129],[165,141,133],[170,146,138],[175,148,140],[180,150,142],[185,151,143],[190,156,148],[195,158,150],[200,165,157]];
const id=k=>document.getElementById(k), slider=id('radius');
const chosen=()=>document.querySelector('[name="sample"]:checked').value;
const toggles=Array.from(document.querySelectorAll('[name="sample"]'));
const choices=Array.from(document.querySelectorAll('[data-r]'));
const points=Array.from(document.querySelectorAll('use.dot'));
const rows=Array.from(document.querySelectorAll('[data-row]'));
const pos=n=>stats.findIndex(s=>s[0]===n);
function load(){
 const p=new URLSearchParams(location.search);
 const at=pos(Number(p.get('radius')));
 slider.value=at<0?pos(63):at;
 toggles[p.get('sample')==='bright'?1:0].checked=true;
 update();
}
function update(){
 const [r,total,bright]=stats[Number(slider.value)];
 const sub=chosen()==='bright',fitted=r===63,n=sub?bright:total;
 const label=n+' of '+(sub?222:239)+' galaxies lie within '+r+' Mpc of the centre.';
 id('notice').textContent='';id('fallback').hidden=true;
 id('guide').textContent=fitted?'Expand the sphere to 80 Mpc. How many galaxies come into view?':
  r<63?'The 1987 sphere reached the dashed line. Try 65 Mpc to find the first galaxies.':
  r<80?'Just outside the 1987 sphere, the first galaxies appear. Try 80 Mpc next.':
  r===80?'Now switch samples. Two of the galaxies inside this sphere miss the brightness cut.':
  r<200?'The dashed circle marks the 1987 fit. You are counting galaxies beyond it too.':
  'Some galaxies lie even farther away. The plot stops at 200 Mpc.';
 id('score').textContent=n;
 id('unit').textContent=n===1?'galaxy':'galaxies';
 id('rad').textContent=r;
 id('result').textContent=label;
 slider.setAttribute('aria-valuetext',r+' megaparsecs, '+n+' galaxies');
 id('orb').setAttribute('r',r);id('plane').setAttribute('rx',r);id('plane').setAttribute('ry',r*.35);
 id('fit').setAttribute('visibility',fitted?'hidden':'visible');
 for(const dot of points){
  dot.classList.toggle('faint',sub&&dot.hasAttribute('data-dim'));
  dot.classList.toggle('lit',Number(dot.dataset.limit)<=r);
 }
 for(const b of choices)b.setAttribute('aria-pressed',Number(b.dataset.r)===r?'true':'false');
 for(const row of rows)row.classList.toggle('picked',Number(row.dataset.row)===r);
}
slider.addEventListener('input',update);
for(const radio of toggles)radio.addEventListener('change',update);
for(const btn of choices)btn.onclick=()=>{slider.value=pos(Number(btn.dataset.r));update()};
id('reset').onclick=()=>{slider.value=pos(63);toggles[0].checked=true;update()};
id('copy').onclick=async()=>{
 const view=new URL(document.querySelector('link[rel=canonical]').href);
 if(location.hostname==='127.0.0.1'||location.hostname==='localhost'){
  view.protocol=location.protocol;view.host=location.host;view.pathname=location.pathname;
 }
 view.searchParams.set('radius',stats[Number(slider.value)][0]);
 if(chosen()==='bright')view.searchParams.set('sample','bright');
 view.hash='experiment';
 try{
  await navigator.clipboard.writeText(view.href);
  id('notice').textContent='Link copied';
 }catch{
  id('fallback').hidden=false;
  const field=id('fallback').querySelector('input');
  field.value=view.href;field.focus();field.select();
 }
};
load();
document.querySelector('.live').hidden=false;
window.addEventListener('pageshow',e=>{if(e.persisted)update()});
})();
for(const region of document.querySelectorAll('.wide-data')){
 const fit=()=>{region.tabIndex=region.scrollWidth>region.clientWidth?0:-1};
 if('ResizeObserver' in window){
  const observer=new ResizeObserver(fit);observer.observe(region);observer.observe(region.querySelector('table'));
 }
 region.addEventListener('keydown',event=>{
  if(event.target!==region||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||region.scrollWidth<=region.clientWidth)return;
  const step=Math.max(50,region.clientWidth*.65);
  if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
   event.preventDefault();region.scrollLeft+=event.key==='ArrowRight'?step:-step;
  }
 });
}
(()=>{
 const bins={"5": [17, 0, 23], "10": [39, 4, 72], "15": [58, 16, 116]},get=k=>document.getElementById(k),field=get('field'),group=get('cluster'),button=get('split-depth'),angles=Array.from(document.querySelectorAll('[data-angle]'));
 let angle=5,split=false;
 const dots=[];
 // Each marker stands for one count. A golden-angle arrangement separates the symbols.
 for(let i=0;i<190;i++){
  const el=document.createElementNS('http://www.w3.org/2000/svg','circle');
  group.append(el);dots.push(el);
 }
 function draw(){
  const series=bins[angle],total=series.reduce((n,v)=>n+v,0);
  let index=0;
  for(const [j,n] of series.entries()){
   for(let i=0;i<n;i++,index++){
    const phase=(split?i:index)*Math.PI*(3-Math.sqrt(5));
    const r=Math.sqrt(split?(i+.5)/n:(index+.5)/total);
    const x=(split?55+j*110:165)+(split?49:95)*r*Math.cos(phase);
    const y=106+(split?96:95)*r*Math.sin(phase);
    const dot=dots[index];
    dot.setAttribute('r',total<90?6.5:total<130?5:4.25);
    dot.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px)';
    dot.style.display='';
   }
  }
  for(;index<dots.length;index++)dots[index].style.display='none';
  for(const b of angles)b.setAttribute('aria-pressed',String(+b.dataset.angle===angle));
  field.classList.toggle('apart',split);
  [...field.querySelectorAll('b')].forEach((b,i)=>b.textContent=i<3?series[i]:total);
  button.setAttribute('aria-expanded',String(split));
  button.firstChild.nodeValue=split?'Bring them back together ':'Separate by distance ';
  get('depth-explanation').hidden=!split;
  get('depth-note').textContent=angle===5?'The middle is empty in this sample. Now widen the field to 10°.':'A wider view takes in galaxies off to the sides of the void.';
  get('depth-summary').textContent=angle+' degrees. '+total+' galaxies.'+(split?' Nearer '+series[0]+', middle '+series[1]+', farther '+series[2]+'.':'');
 }
 for(const b of angles)b.onclick=()=>{angle=+b.dataset.angle;draw()};
 button.onclick=()=>{split=!split;draw()};
 draw();get('layers').hidden=false;
})();
