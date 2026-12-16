(()=>{
 const el=id=>document.getElementById(id),val=id=>Number(el(id).value),put=(id,t)=>el(id).textContent=t;
 const attr=(id,k,v)=>el(id).setAttribute(k,v),speak=(id,t)=>attr(id,'aria-valuetext',t);
 let epoch='both';
 function parallax(){
  const gap=val('pGap')/100,half=gap/2,pc=1/half,ly=pc*3.26156;
  const a=210-gap*150,b=210+gap*150,across=gap.toFixed(2)+'″';
  const dis=+pc.toFixed(2)+' parsecs';
  attr('pA','transform','translate('+a+' 134)');attr('pB','transform','translate('+b+' 134)');
  attr('pA','opacity',epoch==='b'?0:1);attr('pB','opacity',epoch==='a'?0:1);
  attr('pSpan','d','M'+a+' 97V78H'+b+'V97M'+a+' 174V204M'+b+' 174V204');
  attr('pBracket','opacity',epoch==='both'?1:0);
  put('pVal',across);put('pDelta',epoch==='both'?across+' across':'View '+epoch.toUpperCase());
  put('pCap',epoch==='both'?'One star · Six months apart':epoch==='a'?'First sighting':'Six months later');
  put('pResult',dis);put('pSteps','Half the gap is '+Number(half.toFixed(3))+'″ · About '+Number(ly.toFixed(1))+' light-years');
  put('pDesc','The same star in two observations six months apart. Separation of '+gap+' arcseconds. '+el('pCap').textContent);
  speak('pGap',gap+' arcseconds, '+dis);el('pWin').hidden=val('pGap')!==20;
 }
 function doppler(){
  const speed=val('dSpeed'),change=656.28*speed/299792.458,x=210+300*change,wave=(656.28+change).toFixed(2);
  const toward=speed<0,sign=speed<0?'−':speed>0?'+':'';
  attr('dAbs','x',x-27);attr('dJoin','d','M210 99V113L'+x+' 155V172');
  put('dVal',sign+Math.abs(speed)+' km/s');put('dLive','Star · '+wave+' nm');
  put('dResult',!speed?'At rest along our sightline':toward?'Approaching':'Moving away');
  put('dSteps',!speed?'No Doppler shift':(toward?'Blueshift':'Redshift')+' · '+Math.abs(change).toFixed(2)+' nm '+(toward?'shorter':'longer'));
  put('dDesc','Observed hydrogen line at '+wave+' nanometres compared with 656.28 at rest.');
  speak('dSpeed',speed+' kilometres per second, '+wave+' nanometres');el('dWin').hidden=speed!==100;
 }
 function flux(){
  const r=val('fDist'),power=val('fPower'),f=power/(r*r),pct=Number((100*f).toFixed(2))+'%',peak=Math.max(1,f);
  put('fDistOut',r+'×');put('fPowerOut',power+'×');
  put('fResult',f===1?'Equal brightness':pct+' as bright');put('fRatio',pct);
  put('fSteps',power+' ÷ '+r+'² '+(f===Number(f.toFixed(4))?'=':'≈')+' '+Number(f.toFixed(4))+' times the reference flux');
  for(const [id,val] of [['fRef',1],['fStar',f]]){
   const frac=val/peak;
   attr(id,'transform','scale('+Math.pow(frac,.34)+')');attr(id,'opacity',Math.pow(frac,.2));
   attr(id==='fRef'?'fBase':'fMeter','width',140*frac);
  }
  put('fDesc','Test star delivers '+pct+' of the reference flux.');
  speak('fDist',r+' times the distance, '+pct+' of reference flux');speak('fPower',power+' times the light output, '+pct+' of reference flux');
  el('fWin').hidden=r!==4||power!==16;
 }
 for(const [id,fn] of Object.entries({pGap:parallax,dSpeed:doppler,fDist:flux,fPower:flux}))el(id).oninput=fn;
 const epochs=[...document.querySelectorAll('[data-epoch]')];
 epochs.forEach(btn=>btn.onclick=()=>{epoch=btn.dataset.epoch;epochs.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));parallax()});
 document.querySelectorAll('[data-pick]').forEach(btn=>btn.onclick=()=>{
  const [k,x]=btn.dataset.pick.split(':');el(k).value=x;el(k).oninput();
 });
 el('fReset').onclick=()=>{el('fDist').value=2;el('fPower').value=1;flux()};
 parallax();doppler();flux();document.body.classList.add('measuring');
})();
