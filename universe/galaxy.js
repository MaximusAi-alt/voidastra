'use strict';
(() => {
 const q=s=>document.querySelector(s), canvas=q('#disc'), ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)return;
 const tilt=q('#angle'),output=q('output'),zoomIn=q('#in'),zoomOut=q('#out'),insight=q('#insight');
 const turn=q('#turn'),turnLabel=q('#turn-label'),turnStatus=q('#turn-status');
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
 q('.guide').hidden=false;
 q('.tools').hidden=false;
 canvas.hidden=false;
 q('.poster').parentElement.hidden=true;
 let seed=24;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const normal=()=>rand()+rand()+rand()+rand()-2;
 // Model-space data. Each point is sampled once and reprojected as the camera turns.
 const N=97000,points=new Float32Array(N*5),tau=2*Math.PI;
 for(let i=0;i<N;i++){
   const r=rand(),bulge=i%5===0,arm=i%3!==0;
   const radius=bulge?.17*r*r:(.035+.98*r**1.18);
   const azimuth=2.91*Math.log(radius+.07)+Math.PI*(Math.floor(i/5)%2)+.096*Math.sin(radius*23)+(arm?.22*normal():rand()*tau);
   const scatter=bulge?.116:.051;
   const j=i*5;
   points[j]=radius*Math.cos(azimuth)+normal()*scatter;
   points[j+1]=radius*Math.sin(azimuth)+normal()*scatter;
   points[j+2]=normal()*(bulge?.098:.024+.02*(1-radius));
   points[j+3]=bulge||radius<.18?0:rand()<.24?1:rand()<.05?3:2;
   points[j+4]=(bulge?.195:arm?.92:.7)*(1-r**5)*(.18+rand()**5*1.85);
 }
 const stars=Array.from({length:440},()=>[rand(),rand(),rand()**4]);
 const colours=['#ffc384','#ffead6','#82b8ff','#ff7bba'];
 const limit=(n,min,max)=>Math.max(min,Math.min(n,max));
 const sprite=colours.map(colour=>{
   const c=document.createElement('canvas');c.width=c.height=72;
   const a=c.getContext('2d'),g=a.createRadialGradient(36,36,0,36,36,36);
   g.addColorStop(0,colour);g.addColorStop(.23,colour+'78');g.addColorStop(.55,colour+'22');g.addColorStop(1,colour+'00');
   a.fillStyle=g;a.fillRect(0,0,72,72);return c
 });
 const startTilt=38,startYaw=.40;
 let pitch=startTilt,yaw=startYaw,zoom=1,request=0,moving=false,settle;
 function paint(){
   const w=canvas.width,h=canvas.height;
   const unit=Math.min(w,h)*.49*zoom,cx=w*.5,cy=h*.49,rad=pitch*tau/360;
   const cp=Math.cos(rad),sp=Math.sin(rad),ca=Math.cos(yaw),sa=Math.sin(yaw),bank=-.24*sp,co=Math.cos(bank),si=Math.sin(bank);
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#03060d';ctx.fillRect(0,0,w,h);
   const haloSize=unit*1.16;
   ctx.globalAlpha=.21;
   ctx.drawImage(sprite[2],cx-haloSize,cy-haloSize,haloSize*2,haloSize*2);
   ctx.fillStyle='#e3eaff';
   for(const [x,y,a] of stars){
     ctx.globalAlpha=a*.86;
     ctx.fillRect(x*w,y*h,1.5,1.5);
     if(a>.91){
       const r=Math.min(21,w*.020)*a*(.5+5*(a-.9));
       ctx.globalAlpha=.5*a;
       ctx.drawImage(sprite[2],x*w-r,y*h-r,2*r,2*r);
       ctx.globalAlpha=.94;
       ctx.fillRect(x*w,y*h,2,2);
     }
   }
   ctx.globalCompositeOperation='lighter';
   // Render a deterministic subset in motion. Every stop restores the entire model.
   const step=moving?7:1,px=limit(Math.min(w,h)/540,1,2.35),gain=limit(Math.min(w,h)/1110,.29,.92);
   // In this illustration many points project onto one another close to 90 degrees.
   const exposure=gain*(1-.58*sp**10);
   const dotScale=px*zoom**.4;
   // Use the same model points for halos in motion and at rest.
   // Merge the two sorted sets so shared points need only one projection.
   for(let i=0,star=0,halo=0;i<N;i=Math.min(star,halo)){
    const glow=i===halo,dotPoint=i===star;
    if(glow)halo+=53;
    if(dotPoint)star+=step;
    const j=i*5,X=points[j],Y=points[j+1],Z=points[j+2],x=X*ca-Y*sa,b=X*sa+Y*ca;
    const y=b*cp-Z*sp,depth=3.3-b*sp-Z*cp,scale=3.3/depth;
    const sx=cx+unit*scale*(x*co-y*si),sy=cy+unit*scale*(y*co+x*si);
    if(sx<-80||sy<-80||sx>w+80||sy>h+80)continue;
    const col=points[j+3],light=points[j+4]*exposure,sz=scale*dotScale;
    if(glow){
      const r=sz*(col===0?32:25);
      ctx.globalAlpha=Math.min(1,light*(col===0 ? .13 : .25));
      ctx.drawImage(sprite[col],sx-r,sy-r,r*2,r*2);
    }
    if(!dotPoint)continue;
    ctx.fillStyle=colours[col];
    ctx.globalAlpha=Math.min(1,light*(moving?1.29:.42));
    const dot=sz*(.58+light*.53)*(moving?1.68:1);
    ctx.fillRect(sx,sy,dot,dot);
   }
   ctx.globalAlpha=.7;
   const core=unit*.135;
   ctx.drawImage(sprite[0],cx-core,cy-core,core*2,core*2);
   ctx.globalAlpha=1;
 }
 const stops=[
   {pitch:0,label:'Face-on',duration:750,hold:950},
   {pitch:48,label:'Tilted',duration:1450,hold:950},
   {pitch:90,label:'Edge-on',duration:1450,hold:0}
 ];
 let guideState='idle',step=0,leg=null,dirty=true;
 function updateGuide(label,status){
   if(turnLabel.textContent!==label)turnLabel.textContent=label;
   if(status&&turnStatus.textContent!==status)turnStatus.textContent=status;
 }
 function schedule(){if(!request)request=requestAnimationFrame(frame)}
 function refresh(quick=false){
   moving=quick;dirty=true;
   clearTimeout(settle);
   if(quick&&guideState!=='playing')settle=setTimeout(()=>refresh(),100);
   schedule();
 }
 function syncControls(){
   const angle=Math.round(pitch),value=String(angle);
   if(output.value!==value+'°'){
     tilt.value=value;output.value=value+'°';
     tilt.setAttribute('aria-valuetext',value+' degrees from face-on');
   }
   zoomIn.disabled=zoom>=3.5;zoomOut.disabled=zoom<=.55;
   const description=angle>78?'Seen edge-on, the arms overlap. Look for the central bulge rising above the thin disc.':angle<19?'Look down on the disc. Follow either arm as it sweeps out from the bright centre.':'The bright centre sits in a thin disc. Tilt the disc to see how easily its spiral pattern disappears.';
   if(insight.textContent!==description)insight.textContent=description;
 }
 function makeLeg(){return {from:pitch,zoom,elapsed:0,last:null,arrived:false}}
 function advance(now){
   const stop=stops[step];
   if(leg.last!==null)leg.elapsed+=Math.min(40,now-leg.last);
   leg.last=now;
   const fraction=limit(leg.elapsed/stop.duration,0,1);
   if(fraction<1){
     const eased=fraction*fraction*(3-2*fraction);
     pitch=leg.from+(stop.pitch-leg.from)*eased;
     zoom=leg.zoom+(1-leg.zoom)*eased;
     moving=true;dirty=true;
     return;
   }
   if(!leg.arrived){
     pitch=stop.pitch;zoom=1;
     moving=false;dirty=true;
     leg.arrived=true;
     updateGuide('Pause turn',stop.label+' · '+stop.pitch+'°');
   }
   if(leg.elapsed<stop.duration+stop.hold)return;
   if(step===stops.length-1){
     guideState='complete';
     updateGuide('Replay turn','Edge-on · 90°');
     return;
   }
   step++;
   leg=makeLeg();
 }
 function frame(now){
   request=0;
   if(guideState==='playing')advance(now);
   if(dirty){dirty=false;syncControls();paint()}
   if(guideState==='playing')schedule();
 }
 function manualControl(){
   if(guideState==='idle')return;
   guideState='idle';step=0;leg=null;
   updateGuide('Turn the disc','Face-on to edge-on');
 }
 function pauseGuide(){
   guideState='paused';
   updateGuide('Continue turn','Paused at '+Math.round(pitch)+'°');
   refresh();
 }
 turn.addEventListener('click',()=>{
   if(reduceMotion.matches){
     if(guideState==='complete')step=0;
     if(guideState==='paused'&&leg?.arrived)step=Math.min(step+1,stops.length-1);
     const stop=stops[step];
     pitch=stop.pitch;zoom=1;
     step++;
     guideState=step===stops.length?'complete':'manual';
     updateGuide(guideState==='complete'?'Replay turn':'Next · '+stops[step].label,stop.label+' · '+stop.pitch+'°');
     refresh();
     return;
   }
   if(guideState==='playing'){pauseGuide();return}
   if(guideState==='paused'&&leg)leg.last=null;
   else {
     if(guideState!=='manual')step=0;
     leg=makeLeg();
   }
   guideState='playing';
   updateGuide('Pause turn',leg.arrived?stops[step].label+' · '+stops[step].pitch+'°':'Turning to '+stops[step].label.toLowerCase());
   schedule();
 });
 reduceMotion.addEventListener('change',()=>{
   if(reduceMotion.matches&&guideState==='playing')pauseGuide();
 });
 document.addEventListener('keydown',event=>{
   if(!event.defaultPrevented&&event.key==='Escape'&&guideState==='playing'){event.preventDefault();pauseGuide()}
 });
 function resize(){
   const d=Math.min(Math.max(devicePixelRatio,1.45),3,3840/Math.max(canvas.clientWidth,canvas.clientHeight));
   canvas.width=Math.round(d*canvas.clientWidth);canvas.height=Math.round(d*canvas.clientHeight);refresh()
 }
 function reset(){manualControl();pitch=startTilt;yaw=startYaw;zoom=1;refresh()}
 function setZoom(n,fast=false){manualControl();zoom=limit(n,.55,3.5);refresh(fast)}
 tilt.oninput=()=>{manualControl();pitch=Number(tilt.value);refresh(true)};
 q('#edge').onclick=()=>{manualControl();pitch=90;refresh()};
 q('#face').onclick=()=>{manualControl();pitch=0;refresh()};
 zoomIn.onclick=()=>setZoom(zoom*1.3);zoomOut.onclick=()=>setZoom(zoom/1.3);
 q('#reset').onclick=reset;
 canvas.onkeydown=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   switch(e.key){
    case 'ArrowUp':manualControl();pitch=limit(pitch-5,0,90);break;
    case 'ArrowDown':manualControl();pitch=limit(pitch+5,0,90);break;
    case 'ArrowRight':manualControl();yaw+=.14;break;
    case 'ArrowLeft':manualControl();yaw-=.14;break;
    case 'Home':reset();break;
    case '+':case '=':setZoom(zoom*1.2);break;
    case '-':setZoom(zoom/1.2);break;
    default:return
   }
   e.preventDefault();refresh()
 };
 canvas.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return;
  const next=limit(zoom*Math.exp(-limit(e.deltaY,-170,170)*.0025),.55,3.5);
  if(next===zoom)return;
  e.preventDefault();setZoom(next,true)
 },{passive:false});
 const active=new Map();
 function distance(){const [a,b]=active.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
 canvas.onpointerdown=e=>{if(e.button!==0)return;manualControl();refresh();canvas.setPointerCapture(e.pointerId);active.set(e.pointerId,e)};
 canvas.onpointermove=e=>{
   const last=active.get(e.pointerId);if(!last)return;
   const d=active.size===2?distance():0;active.set(e.pointerId,e);
   if(d){setZoom(zoom*distance()/d,true);return}
   yaw+=(e.clientX-last.clientX)*.009;
   pitch=limit(pitch+(e.clientY-last.clientY)*125/canvas.clientHeight,0,90);refresh(true);
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{active.delete(e.pointerId);refresh()};
 // Plain links land on the static figures. The enhanced view opens the same angle.
 const projections=new Map([['#face-on',0],['#edge-on',90]]);
 function project(hash,focus){
   if(!projections.has(hash))return;
   manualControl();
   pitch=projections.get(hash);yaw=.65;zoom=1;
   refresh();
   if(focus)canvas.focus({preventScroll:true});
 }
 for(const link of document.querySelectorAll('.project')){
   const figure=link.closest('figure');
   const anchor=document.createElement('span');
   anchor.id=figure.id;
   anchor.style.display='block';
   figure.removeAttribute('id');
   document.body.prepend(anchor);
   link.hidden=false;
   link.addEventListener('click',event=>{
     if(event.altKey||event.ctrlKey||event.shiftKey||event.metaKey)return;
     if(location.hash===link.hash)project(link.hash,true);
   });
 }
 window.addEventListener('hashchange',()=>{
   if(!location.hash)reset();
   else project(location.hash,true);
 });
 project(location.hash,false);
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);
 else addEventListener('resize',resize);
 resize();
})();
