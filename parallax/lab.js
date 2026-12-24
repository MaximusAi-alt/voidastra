(()=>{
 const el=id=>document.getElementById(id),val=id=>Number(el(id).value),put=(id,t)=>el(id).textContent=t;
 const attr=(id,k,v)=>el(id).setAttribute(k,v),speak=(id,t)=>attr(id,'aria-valuetext',t);
 let epoch='both';
 function parallax(){
  const n=val('pGap'),gap=n/100,half=n/200,pc=200/n,ly=pc*3.26156;
  const a=210-gap*150,b=210+gap*150,across=gap.toFixed(2)+'″',angle=Number(half.toFixed(3));
  const dis=+pc.toFixed(2)+' parsecs',both=epoch==='both';
  for(const [id,x] of [['A',a],['B',b]]){
   const shown=both||epoch===id.toLowerCase();
   attr('p'+id,'transform','translate('+x+' 134)');
   attr('p'+id,'opacity',shown?1:0);
   attr('pCore'+id,'cx',x);attr('pCore'+id,'opacity',shown?1:0);
  }
  attr('pSpan','d','M'+a+' 76V54H'+b+'V76');
  attr('pHalf','d','M210 197V213H'+b+'V197');
  attr('pBracket','opacity',both?1:0);
  put('pVal',across);put('pDelta',both?'Full gap · '+across:epoch==='a'?'A · First sighting':'B · Six months later');
  put('pAngle',both?'Half gap · '+angle+'″ parallax':'Overlay to compare the two views');
  put('pCap',both?'Six months apart · Shift enlarged':'Same star · Shift enlarged');
  put('pResult',dis);put('pSteps','≈ '+Number(ly.toFixed(1))+' light-years');
  put('pDesc','One simulated star seen six months apart. '+el('pDelta').textContent+'. The full gap is '+gap+' arcseconds. Parallax is half, '+angle+' arcseconds. Shift enlarged.');
  speak('pGap',gap+' arcseconds between sightings, parallax '+angle+' arcseconds, '+dis);
  el('pWin').hidden=n!==20;
  attr('pLess','aria-disabled',n===10);attr('pMore','aria-disabled',n===100);
 }
 for(const [id,step] of [['pLess',-1],['pMore',1]])el(id).onclick=()=>{
  if(el(id).getAttribute('aria-disabled')==='true')return;
  const gap=el('pGap');gap.value=gap.valueAsNumber+step;
  gap.dispatchEvent(new Event('input',{bubbles:true}));
 };
 document.addEventListener('DOMContentLoaded',()=>{
  const row=document.querySelector('#parallax .run-row');
  if(row)el('pWin').after(row);
 },{once:true});
 function doppler(){
  const speed=val('dSpeed'),change=656.28*speed/299792.458,x=210+300*change,wave=(656.28+change).toFixed(2);
  const toward=speed<0,sign=toward?'−':speed>0?'+':'';
  attr('dAbs','x',x-27);attr('dTip','transform','translate('+x+' 0)');attr('dJoin','d','M210 92V109L'+x+' 146V165');
  put('dVal',sign+Math.abs(speed)+' km/s');put('dLive','Star · '+wave+' nm');
  const motion=!speed?'No radial motion':toward?'Approaching':'Moving away';
  put('dResult',motion);
  put('dSteps',!speed?'No shift · The dark lines align':(toward?'Blueshift':'Redshift')+' · '+Math.abs(change).toFixed(2)+' nm '+(toward?'shorter':'longer'));
  put('dDesc','Simulated hydrogen alpha. The top line is at 656.28 nanometres. The lower line is at '+wave+' nanometres. '+motion+'. Both strips show a magnified red interval.');
  speak('dSpeed',speed+' kilometres per second, '+motion.toLowerCase()+', '+wave+' nanometres');
  el('dWin').hidden=speed!==100;el('dTask').hidden=speed===100;
  attr('dLess','aria-disabled',speed===-240);attr('dMore','aria-disabled',speed===240);
  for(const b of document.querySelectorAll('#doppler [data-pick]'))b.setAttribute('aria-current',String(speed===Number(b.dataset.pick.split(':')[1])));
 }
 for(const [id,step] of [['dLess',-5],['dMore',5]])el(id).onclick=()=>{
  if(el(id).getAttribute('aria-disabled')==='true')return;
  const input=el('dSpeed');input.value=input.valueAsNumber+step;
  input.dispatchEvent(new Event('input',{bubbles:true}));
 };
 document.addEventListener('DOMContentLoaded',()=>{
  const row=document.querySelector('#doppler .run-row');
  if(row)el('dWin').after(row);
 },{once:true});
 function flux(){
  const r=val('fDist'),power=val('fPower'),f=power/(r*r),peak=Math.max(1,f);
  const rounded=Number(f.toFixed(4)),sign=f===rounded?'=':'≈';
  const pct=Number((100*f).toFixed(2))+'%';
  put('fDistOut',r+'×');put('fPowerOut',power+'×');
  put('fInput',r+'× distance');put('fLum',power+'× power');
  put('fResult',f===1?'Equal brightness':pct+' as bright');put('fRatio',pct);
  put('fSteps',power+' ÷ '+r+'² '+sign+' '+rounded);
  // Only the bars share an adaptive linear scale. Keep the reference glow fixed.
  attr('fBase','width',140/peak);attr('fMeter','width',140*f/peak);
  put('fScale','Full bar '+(f>1?sign+' '+pct:'= 100%')+' of reference light');
  attr('fStar','transform','scale('+Math.min(.94,.7*Math.pow(f,.22))+')');
  attr('fStar','opacity',Math.min(1,Math.pow(f,.18)));
  put('fDesc','The reference is fixed. At '+r+' times its distance and '+power+' times its light output, the test star delivers '+pct+' of the reference flux.');
  speak('fDist',r+' times the distance, '+pct+' of reference flux');speak('fPower',power+' times the light output, '+pct+' of reference flux');
  el('fWin').hidden=r!==4||power!==16;
  el('fMatch').setAttribute('aria-current',String(r===2&&power===4));
 }
 el('fMatch').onclick=()=>{el('fDist').value=2;el('fPower').value=4;flux()};
 document.addEventListener('DOMContentLoaded',()=>{
  const card=document.querySelector('[data-puzzle="brightness"]'),row=document.querySelector('#brightness .run-row');
  if(card&&row)card.after(row);
 },{once:true});
 for(const [id,fn] of Object.entries({pGap:parallax,dSpeed:doppler,fDist:flux,fPower:flux}))el(id).oninput=fn;
 const epochs=[...document.querySelectorAll('[data-epoch]')];
 epochs.forEach(btn=>btn.onclick=()=>{epoch=btn.dataset.epoch;epochs.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));parallax()});
 document.querySelectorAll('[data-pick]').forEach(btn=>btn.onclick=()=>{
  const [k,x]=btn.dataset.pick.split(':');el(k).value=x;el(k).oninput();
 });
 el('fReset').onclick=()=>{el('fDist').value=2;el('fPower').value=1;flux()};
 parallax();doppler();flux();document.body.classList.add('measuring');
})();
