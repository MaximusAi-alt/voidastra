(()=>{
const $=id=>document.getElementById(id),num=id=>Number($(id).value);
function overlap(d,r){
 if(d>=1+r)return 0;
 if(d<=1-r)return r*r;
 const angle=x=>Math.acos(Math.max(-1,Math.min(1,x)));
 const a=angle((d*d+r*r-1)/(2*d*r)), b=angle((d*d+1-r*r)/(2*d));
 return (r*r*a+b-d*Math.sin(b))/Math.PI
}
function position(el,x,y){el.setAttribute('cx',x);el.setAttribute('cy',y)}
function transit(){
 const r=num('size')/100,x=num('cross')/100;
 $('silhouette').setAttribute('r',r*98);$('silhouette').setAttribute('cx',200+98*x);
 $('sizeValue').textContent=num('size')+'% of star radius';
 const blocked=overlap(Math.abs(x),r);
 $('place').textContent=x===0?'Mid-transit':(blocked===0?'Clear':Math.abs(x)>1-r?'At limb':'On star')+(x>0?' · right':' · left');
 $('dim').textContent=Number((100*blocked).toFixed(3))+'%';
 position($('dot'),200+x*110,280+375*blocked);
 $('curve').setAttribute('d',Array.from({length:321},(_,i)=> (i?'L':'M')+(24+1.1*i)+' '+(280+375*overlap(Math.abs(i-160)/100,r))).join(' '));
}
let frame=0,last=0,clock=0;
function orbit(){
 const a=num('distance'),t=num('epoch'),p=Math.pow(a,1.5),scale=162/Math.max(a,1);
 $('reference').setAttribute('r',scale);$('custom').setAttribute('r',scale*a);
 function planet(id,r,period){const v=t*2*Math.PI/period;position($(id),200+r*Math.cos(v),190-r*Math.sin(v))}
 planet('blue',scale,1);planet('gold',scale*a,p);
 $('period').textContent=Number(p.toFixed(p<1?3:2));$('years').textContent=p===1?'Earth year':'Earth years';
 $('au').textContent=a+' AU';$('epochText').textContent=t+(t===1?' year':' years');
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function stop(){cancelAnimationFrame(frame);frame=0;last=0;$('animate').textContent=reduced.matches?(num('epoch')>=4?'Start at zero':'Step forward'):'Run orbits ▷'}
reduced.addEventListener('change',stop);
stop();
function tick(now){
 if(last){
   clock+=Math.min(100,now-last)/6000;const t=clock;
   $('epoch').value=t;
   orbit();
   if(num('epoch')>=4)return stop()
 }
 last=now;frame=requestAnimationFrame(tick)
}
$('animate').onclick=()=>{
 if(frame)return stop();
 if(reduced.matches){
   // At most a quarter turn of the faster planet, in whole slider ticks.
   const ticks=Math.floor(25*Math.min(1,Math.pow(num('distance'),1.5)));
   $('epoch').value=num('epoch')>=4?0:Math.min(4,num('epoch')+ticks/100);
   stop();
   orbit();
   return;
 }
 if(num('epoch')>=4)$('epoch').value=0;
 clock=num('epoch');$('animate').textContent='Pause orbits';frame=requestAnimationFrame(tick)
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
function wave(){
 const z=num('shift'),x=v=>27+346*(v-400)/1700,lines=[450,500,650];
 $('received').setAttribute('d',lines.map(v=>'M'+x(v*(1+z))+' 203v58').join(''));
 $('rays').setAttribute('d',lines.map(v=>'M'+x(v)+' 129L'+x(v*(1+z))+' 203').join(''));
 $('z').textContent='z = '+z.toFixed(1);$('observed').textContent=Math.round(500*(1+z)).toLocaleString('en-GB')+' nm';
}
for(const id of ['size','cross'])$(id).oninput=transit;
for(const id of ['distance','epoch'])$(id).oninput=()=>{stop();orbit()};
$('shift').oninput=wave;
transit();orbit();wave();document.body.classList.add('active');
})();
