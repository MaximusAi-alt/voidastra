'use strict';
(() => {
 const q=s=>document.querySelector(s), canvas=q('#disc'), ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)return;
 const tilt=q('#angle'),output=q('output'),zoomIn=q('#in'),zoomOut=q('#out');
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
 const colours=['#ffbb70','#fff6d6','#84b9ff','#f69bba'];
 const limit=(n,min,max)=>Math.max(min,Math.min(n,max));
 const sprite=colours.map(colour=>{
   const c=document.createElement('canvas');c.width=c.height=72;
   const a=c.getContext('2d'),g=a.createRadialGradient(36,36,0,36,36,36);
   g.addColorStop(0,colour);g.addColorStop(.23,colour+'78');g.addColorStop(.55,colour+'22');g.addColorStop(1,colour+'00');
   a.fillStyle=g;a.fillRect(0,0,72,72);return c
 });
 let pitch=54,yaw=.65,zoom=1,request=0,moving=false,settle;
 function paint(){
   request=0;
   const w=canvas.width,h=canvas.height;
   const unit=Math.min(w,h)*.49*zoom,cx=w*.5,cy=h*.49,rad=pitch*tau/360;
   const cp=Math.cos(rad),sp=Math.sin(rad),ca=Math.cos(yaw),sa=Math.sin(yaw),bank=-.24*sp,co=Math.cos(bank),si=Math.sin(bank);
   ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#03060d';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#e3eaff';
   for(const [x,y,a] of stars){ctx.globalAlpha=a*.8;ctx.fillRect(x*w,y*h,1.5,1.5)}
   ctx.globalCompositeOperation='lighter';
   const step=moving?2:1,px=limit(Math.min(w,h)/540,1,2.35),gain=limit(Math.min(w,h)/1110,.29,.92);
   for(let i=0;i<N;i+=step){
    const j=i*5,X=points[j],Y=points[j+1],Z=points[j+2],x=X*ca-Y*sa,b=X*sa+Y*ca;
    const y=b*cp-Z*sp,depth=3.3-b*sp-Z*cp,scale=3.3/depth;
    const sx=cx+unit*scale*(x*co-y*si),sy=cy+unit*scale*(y*co+x*si);
    if(sx<-80||sy<-80||sx>w+80||sy>h+80)continue;
    const col=points[j+3],light=points[j+4]*gain,sz=scale*px*zoom**.4;
    if(i%53===0){
      const r=sz*(col===0?34:18);
      ctx.globalAlpha=Math.min(1,light*.16*step);
      ctx.drawImage(sprite[col],sx-r,sy-r,r*2,r*2);
    }
    ctx.fillStyle=colours[col];
    ctx.globalAlpha=Math.min(1,light*(moving?.79:.42));
    const dot=sz*(.58+light*.53);
    ctx.fillRect(sx,sy,dot,dot);
   }
   ctx.globalAlpha=.7;
   const core=unit*.135;
   ctx.drawImage(sprite[0],cx-core,cy-core,core*2,core*2);
   ctx.globalAlpha=1;
 }
 function refresh(quick=false){
   moving=quick;
   clearTimeout(settle);
   if(quick)settle=setTimeout(()=>refresh(),100);
   if(!request)request=requestAnimationFrame(paint);
   tilt.value=Math.round(pitch);output.textContent=tilt.value+'°';
   tilt.setAttribute('aria-valuetext',tilt.value+' degrees from face-on');
   zoomIn.disabled=zoom>=3.5;zoomOut.disabled=zoom<=.55;
   q('#insight').textContent=pitch>78?'Seen edge-on, the arms overlap. Look for the central bulge rising above the thin disc.':pitch<19?'Look down on the disc. Follow either arm as it sweeps out from the bright centre.':'The bright centre sits in a thin disc. Tilt the disc to see how easily its spiral pattern disappears.';
 }
 function resize(){
   const d=Math.min(Math.max(devicePixelRatio,1.45),3,3840/Math.max(canvas.clientWidth,canvas.clientHeight));
   canvas.width=Math.round(d*canvas.clientWidth);canvas.height=Math.round(d*canvas.clientHeight);refresh()
 }
 function reset(){pitch=54;yaw=.65;zoom=1;refresh()}
 function setZoom(n,fast=false){zoom=limit(n,.55,3.5);refresh(fast)}
 tilt.oninput=()=>{pitch=Number(tilt.value);refresh(true)};
 q('#edge').onclick=()=>{pitch=90;refresh()};
 q('#face').onclick=()=>{pitch=0;refresh()};
 zoomIn.onclick=()=>setZoom(zoom*1.3);zoomOut.onclick=()=>setZoom(zoom/1.3);
 q('#reset').onclick=reset;
 canvas.onkeydown=e=>{
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   switch(e.key){
    case 'ArrowUp':pitch=limit(pitch-5,0,90);break;
    case 'ArrowDown':pitch=limit(pitch+5,0,90);break;
    case 'ArrowRight':yaw+=.14;break;
    case 'ArrowLeft':yaw-=.14;break;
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
 canvas.onpointerdown=e=>{if(e.button!==0)return;canvas.setPointerCapture(e.pointerId);active.set(e.pointerId,e)};
 canvas.onpointermove=e=>{
   const last=active.get(e.pointerId);if(!last)return;
   const d=active.size===2?distance():0;active.set(e.pointerId,e);
   if(d){setZoom(zoom*distance()/d,true);return}
   yaw+=(e.clientX-last.clientX)*.009;
   pitch=limit(pitch+(e.clientY-last.clientY)*125/canvas.clientHeight,0,90);refresh(true);
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{active.delete(e.pointerId);refresh()};
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(canvas);
 else addEventListener('resize',resize);
 resize();
})();
