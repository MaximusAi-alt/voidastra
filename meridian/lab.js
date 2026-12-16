(()=>{
 const el=id=>document.getElementById(id),val=id=>+el(id).value,write=(id,t)=>el(id).textContent=t;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 function moon(){
  const k=val('ageM'),c=Math.cos(k*Math.PI/50),wax=k<=50;
  const r=Math.abs(c)*122,edge=wax?1:0,bend=(wax===(c<0))?1:0;
  el('litPath').setAttribute('d',k===0||k===100?'M0 0':('M200 24 A122 122 0 0 '+edge+' 200 268 '+(r<.01?'L200 24':'A'+r+' 122 0 0 '+bend+' 200 24')+'Z'));
  const name=k===0||k===100?'New Moon':k===25?'First quarter':k===50?'Full Moon':k===75?'Third quarter':(wax?'Waxing ':'Waning ')+(c>0?'crescent':'gibbous');
  write('moonName',name);write('ageOut',k+'%');write('dayM','About '+(29.5*k/100).toFixed(1)+' days into the cycle');
  const pct=50*(1-c),lit=(pct>0&&pct<.5?'<1':pct>99.5&&pct<100?'>99':Math.round(pct))+'% sunlit';
  write('litM',lit);el('ageM').setAttribute('aria-valuetext',k+'%, '+name+', '+lit);
 }
 const pad=v=>String(v).padStart(2,'0'),clock=m=>pad(Math.floor(m/60))+':'+pad(m%60);
 const lat=v=>!v?'Equator':Math.abs(v)+'° '+(v>0?'N':'S');
 function day(){
  const a=val('latD'),d=val('seasonD'),t=Math.PI/180;
  const h=24*Math.acos(Math.min(1,Math.max(-1,-Math.tan(a*t)*Math.tan(d*t))))/Math.PI;
  const mins=Math.round(h*60),arc=el('arcD');
  arc.setAttribute('stroke-dasharray',h+' 24');arc.setAttribute('transform','rotate('+(-90-7.5*h)+' 200 158)');
  write('latOut',lat(a));write('seasonOut',lat(d));
  write('hoursD',Math.floor(mins/60)+' h '+pad(mins%60)+' min');
  write('spanD',h===24?'Midnight Sun · No sunset':h===0?'Polar night · No sunrise':'Sunrise '+clock(Math.round(720-h*30))+' · Sunset '+clock(Math.round(720+h*30)));
  for(const id of ['latD','seasonD'])el(id).setAttribute('aria-valuetext',lat(val(id))+', '+el('hoursD').textContent+' of daylight');
 }
 let frame=0;
 function turn(){
  const k=val('turnR');
  [4,2,1].forEach((n,i)=>el('lap'+i).setAttribute('transform','rotate('+(-3.6*k*n-(i===2?90:0))+' 200 158)'));
  const text='Orbits · Io '+4*k/100+' · Europa '+2*k/100+' · Ganymede '+k/100;
  write('turnOut',k+'%');write('lapsR',text);el('turnR').setAttribute('aria-valuetext',k+'%, '+text);
 }
 function stop(){cancelAnimationFrame(frame);frame=0;write('playR',motion.matches?'Step 5%':'Play')}
 el('playR').onclick=()=>{
  if(frame){stop();return}
  if(val('turnR')===100)el('turnR').value=0;
  if(motion.matches){el('turnR').value=val('turnR')+5;turn();return}
  const t=performance.now()-val('turnR')*150;
  write('playR','Pause');
  function run(now){el('turnR').value=Math.min(100,(now-t)/150);turn();if(val('turnR')>=100)stop();else frame=requestAnimationFrame(run)}
  frame=requestAnimationFrame(run);
 };
 for(const [id,update] of Object.entries({turnR:turn,latD:day,seasonD:day,ageM:moon})){
  el(id).oninput=()=>{if(id==='turnR')stop();update()};update();
 }
 for(const b of document.querySelectorAll('.meridian [data-set]'))b.onclick=()=>{
  const [i,x]=b.dataset.set.split(':');el(i).value=x;el(i).oninput();
 };
 motion.addEventListener('change',stop);document.addEventListener('visibilitychange',stop);window.addEventListener('pagehide',stop);stop();
 document.body.classList.add('meridian-on');
})();
