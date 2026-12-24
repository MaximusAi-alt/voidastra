(()=>{
 const root=document.getElementById('tilt');
 if(!root)return;
 const get=s=>root.querySelector(s),dial=get('#ts-angle'),read=get('#ts-read');
 const views=Array.from(root.querySelectorAll('.ts-scene'));
 // Each mark has a fixed 3D position. Only the orthographic camera changes.
 let seed=73566;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const models=views.map((scene,i)=>{
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  const points=Array.from({length:2000},()=>{
   const a=random()*Math.PI*2;
   const r=i?Math.cbrt(.16+.84*random()):.57+.4*random();
   const z=i?(2*random()-1)*r:(random()+random()-1)*.14;
   const d=i?Math.sqrt(Math.max(0,r*r-z*z)):r;
   return [d*Math.cos(a),d*Math.sin(a),z,.35+random()**5*1.12,random()**2];
  });
  return {scene,canvas,ctx,points};
 });
 if(models.some(m=>!m.ctx))return;
 const presets=root.querySelectorAll('[data-tilt]');
 function draw(){
  const angle=dial.valueAsNumber,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  models.forEach(({scene,canvas,ctx,points},i)=>{
   const size=Math.max(1,Math.round(scene.clientWidth*Math.min(3,window.devicePixelRatio||1)));
   if(canvas.width!==size||canvas.height!==size)canvas.width=canvas.height=size;
   ctx.setTransform(size/300,0,0,size/300,0,0);ctx.clearRect(0,0,300,300);
   ctx.globalCompositeOperation='lighter';
   ctx.fillStyle=i?'#8ad6ff':'#ffb553';
   for(const [x,y,z,w,b] of points){
    const px=150+x*137,py=150+(y*c-z*s)*137;
    ctx.globalAlpha=.38+.62*b;
    ctx.beginPath();ctx.arc(px,py,w,0,Math.PI*2);ctx.fill();
    if(w>1){ctx.globalAlpha=.07;ctx.beginPath();ctx.arc(px,py,w*2.6,0,Math.PI*2);ctx.fill()}
   }
  });
  const state=angle===0?'Face on':angle===90?'Edge on':'Tilted';
  get('#ts-value').value=angle+'°';
  dial.setAttribute('aria-valuetext',state+', '+angle+' degrees from face on');
  presets.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.tilt)===angle)));
  const text=angle===0?'Both outlines look round. Look for the opening around the Sun in the belt.':angle===90?'The belt is now a narrow band. The shell still looks round.':'The belt looks oval as you tilt it. The shell keeps its round outline.';
  if(read.textContent!==text)read.textContent=text;
 }
 draw();
 models.forEach(m=>m.scene.append(m.canvas));
 get('#ts-controls').hidden=false;
 let frame=0;
 function queue(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
 dial.addEventListener('input',queue);
 presets.forEach(b=>b.addEventListener('click',()=>{dial.value=b.dataset.tilt;draw()}));
 if(window.ResizeObserver)new ResizeObserver(queue).observe(views[0]);else window.addEventListener('resize',queue);
 window.addEventListener('pageshow',queue);
})();
