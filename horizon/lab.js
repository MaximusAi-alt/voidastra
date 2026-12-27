(()=>{
'use strict';
const $=id=>document.getElementById(id),num=id=>+$(id).value, txt=(id,v)=>$(id).textContent=v, attr=(id,k,v)=>$(id).setAttribute(k,v);
const clamp=x=>Math.min(1,Math.max(-1,x));
function eclipse(){
 const diameter=num('ratioE'),offset=num('offsetE');
 const r=diameter/100,d=offset/100;
 // Use the slider's integer units at tangency so 1.01 + 1 and 2.01 agree.
 const kind=offset>=100+diameter?'Clear':offset+100<=diameter?'Total':offset+diameter<=100?'Annular':'Partial';
 let f;
 if(kind==='Clear')f=0;
 else if(kind==='Total')f=1;
 else if(kind==='Annular')f=r*r;
 else {
  const a=Math.acos(clamp((d*d+1-r*r)/(2*d))),b=Math.acos(clamp((d*d+r*r-1)/(2*d*r)));
  f=(a+r*r*b-d*Math.sin(a))/Math.PI;
 }
 attr('moonE','r',97*r);attr('moonE','cx',200+97*d);
 attr('coronaE','opacity',kind==='Total'?'.93':'.33');
 const first=kind==='Partial'&&diameter>=100&&offset===diameter-99;
 attr('edgePointer','opacity',first?'1':'0');
 const contact=offset>0&&offset===Math.abs(diameter-100);
 const note=first?'First sliver on the left.':kind==='Total'?(contact?'Edges touch on the left.':'The bright disc is hidden.'):
 kind==='Annular'?(contact?'Edges touch on the right.':'A ring of sunlight surrounds the Moon.'):
 kind==='Clear'?(offset===100+diameter?'The discs just touch.':'The discs are apart.'):'Sunlight shows on the left.';
 txt('edgeNote',note);
 txt('kindE',kind);
 txt('rE',diameter+'%');txt('dE',d+' solar '+(d===1?'radius':'radii'));
 attr('ratioE','aria-valuetext',diameter+'% of the Sun’s width');
 attr('offsetE','aria-valuetext',$('dE').textContent);
 for(const button of document.querySelectorAll('[data-nudge-e]')){
  const next=offset+Number(button.dataset.nudgeE);
  button.setAttribute('aria-disabled',String(next<0||next>215));
 }
 const pct=f>0&&f<.0005?'<0.1':f<1&&f>.9995?'>99.9':+((100*f).toFixed(1));
 txt('coverage',pct+'% of disc covered');
}
for(const button of document.querySelectorAll('[data-nudge-e]'))button.onclick=()=>{
 if(button.getAttribute('aria-disabled')==='true')return;
 const slider=$('offsetE');
 slider.value=slider.valueAsNumber+Number(button.dataset.nudgeE);
 slider.dispatchEvent(new Event('input',{bubbles:true}));
};

// Keep keyboard order and visual order identical after the shared controls load.
document.addEventListener('DOMContentLoaded',()=>{
 const puzzle=document.querySelector('[data-puzzle="eclipse"]');
 const row=document.querySelector('#eclipse .run-row');
 if(row&&puzzle)puzzle.after(row);
},{once:true});
for(const k of ['ratioE','offsetE'])$(k).oninput=eclipse;
document.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{[$('ratioE').value,$('offsetE').value]=b.dataset.e.split(',');eclipse()});
function span(seconds){
 const s=Math.round(seconds);return Math.floor(s/60)+' min '+String(s%60).padStart(2,'0')+' s'
}
let signalIdle=()=>{};
function signal(){
 signalIdle();
 const km=num('rangeL'),light=km*1e6/299792.458,t=num('legL')/100,x=t<=1?t:2-t;
 for(const k of ['pulseL','coreL']){
  attr(k,'cx',69+262*x);attr(k,'cy',t<=1?128-228*x*(1-x):142+228*x*(1-x));
 }
 txt('clockL','+ '+span(t*light));txt('kmL',km+' million km');
 txt('whereL',t===0?'On Earth':t===1?'At Mars':t===2?'Back on Earth':(t<1?'Outgoing ':'Returning ')+Math.round((t%1)*100)+'%');
 txt('returnL',span(2*light));txt('outL','Round trip · '+span(light)+' one way');
}
function binary(){
 const m=num('massB'),angle=num('phaseB'),a=168/(1+m),b=168-a;
 attr('trackA','r',a);attr('trackB','r',b);
 attr('starA','cx',200-a);attr('starB','cx',200+b);attr('joinB','d','M'+(200-a)+' 170H'+(200+b));
 attr('starsB','transform','rotate('+(-angle)+' 200 170)');
 txt('ratioB',m+'×');txt('angleB',angle+'°');txt('shareB',+(100/(1+m)).toFixed(1)+'%')
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let stop=()=>{};
function run(id,range,update,step,ms){
 const btn=$(id),slider=$(range),label=btn.textContent,max=+slider.max;
 const idle=()=>{
  const reply=id==='sendL'&&num(range)>=100&&num(range)<max;
  btn.textContent=reduced.matches?'Step forward':reply?'Follow reply ▷':label;
 };
 function set(v){slider.value=v;update()}
 let running=false,frame=0,fresh=true;
 if(id==='sendL')signalIdle=()=>{if(!running)idle()};
 btn.onclick=()=>{
  const was=running;stop();if(was)return;
  if(num(range)>=max||(!reduced.matches&&fresh&&id==='sendL'&&num(range)<100))set(0);
  fresh=false;
  if(reduced.matches){set(Math.min(max,num(range)+step));return}
  let start=performance.now(),base=num(range);
  running=true;btn.textContent='Pause';
  stop=()=>{cancelAnimationFrame(frame);running=false;idle();stop=()=>{}};
  function tick(now){set(base+max*(now-start)/ms);if(num(range)>=max)stop();else frame=requestAnimationFrame(tick)}
  frame=requestAnimationFrame(tick)
 };
 reduced.addEventListener('change',()=>{stop();idle()});idle();
}
const preset=(id,k,v,render)=>$(id).onclick=()=>{stop();$(k).value=v;render()};
for(const k of ['rangeL','legL'])$(k).oninput=()=>{stop();signal()};
for(const k of ['massB','phaseB'])$(k).oninput=()=>{stop();binary()};
preset('arrivalL','legL',100,signal);preset('backL','legL',200,signal);
preset('equalB','massB',1,binary);preset('swapB','massB',.5,binary);
run('sendL','legL',signal,25,6400);run('turnB','phaseB',binary,30,10000);
addEventListener('pagehide',()=>stop());document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
eclipse();signal();binary();document.body.classList.add('extras-on')
})();
