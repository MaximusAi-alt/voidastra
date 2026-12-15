'use strict';
(() => {
 const $=s=>document.getElementById(s);
 const sky=$('sky'),dust=$('dust'),space=$('space'),g=dust.getContext('2d');
 if(!g||!window.createWorlds||!$('record').showModal)return;
 const data=JSON.parse($('records').textContent),motion=matchMedia('(prefers-reduced-motion:reduce)');
 const {sin,cos,hypot,asin,atan2,PI}=Math,tau=2*PI;
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const plus=(v,w,k=1)=>[v[0]+w[0]*k,v[1]+w[1]*k,v[2]+w[2]*k];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const unit=v=>{const r=hypot(...v)||1;return v.map(n=>n/r)};
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const forward=(az,el)=>[sin(az)*cos(el),sin(el),cos(az)*cos(el)];
 const angles=v=>[atan2(v[0],v[2]),atan2(v[1],hypot(v[0],v[2]))];
 const smooth=x=>x*x*(3-2*x);
 const tint=['#b7a494','#f3c578','#57a3ed','#cd6740','#e5b98d','#e6c595','#8fdad8','#599bca'];
 const radius=[5.8,8.2,8.5,6.9,19,16.1,11.3,10.8];
 const start=[.435,.54,.551,.298,.66,.49,.32,.47];
 const axis=[.06,.09,.32,.42,-.1,-.39,1.47,-.31];
 const yaw0=[-.8,-.68,-.74,-.74,-.62,-.84,-.78,-.7];
 const pitch0=[.12,.20,.03,.05,.02,.33,.09,.1];
 // Deliberately compressed radii and invented phases. These do not represent a date.
 const worlds=data.map((r,i)=>{
   const theta=.8-.43*i,az=theta+yaw0[i],el=pitch0[i];
   const position=forward(theta,0).map(v=>v*[105,196,304,425,636,808,1004,1222][i]);
   const n=forward(az+PI,-el),east=forward(az+PI/2,0);
   const pole=unit(plus(plus([0,cos(axis[i]),0],east,sin(axis[i])),n,i===6?.32:0));
   const a=unit(plus(n,pole,-dot(n,pole))),b=cross(a,pole);
   const zero=plus(a.map(v=>v*cos(tau*start[i])),b,-sin(tau*start[i]));
   return {...r,i,position,r:radius[i],az,el,pole,zero,sun:unit(position.map(v=>-v))};
 });
 const points=new Map(),held=new Set();
 const camera={p:[0,0,0],az:0,el:0};
 let w=0,h=0,dpr,fov,focal,skyDraw,scene,lastSky=[],request=0,last=0;
 let active=5,speed=1,magnification=1,mode='orbit',leg=null,remaining=0,dwell=0,paused='';
 const hashIndex=()=>worlds.findIndex(v=>'#'+v.id===location.hash);
 const tiles=worlds.map((v,i)=>{
   const a=document.createElement('button');a.dataset.id=v.id;
   a.type='button';a.setAttribute('aria-label','Fly to '+v.name);a.title=v.name;
   a.style.setProperty('--tone',tint[i]);a.style.setProperty('--size',[9,14,15,12,25,19,17,16][i]+'px');
   a.innerHTML='<span class="icon" aria-hidden="true"><i></i></span><span>'+v.name+'</span>';
   a.onclick=()=>depart(i);$('strip').appendChild(a);return a;
 });
 const wake=()=>{if(!request&&!document.hidden)request=requestAnimationFrame(frame)};
 scene=window.createWorlds($('worlds'),data,wake);
 space.dataset.renderer=scene.mode;
 let seed=451;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const stars=Array.from({length:3200},()=>[rand()*220,rand()*220,rand()*220,rand()]);
 const belt=Array.from({length:2100},()=>{
   const t=rand()*tau,r=474+rand()*76;
   return [r*sin(t),(rand()-.5)*(rand()*25+5),r*cos(t),rand()**4];
 });
 const wrap=x=>x-220*Math.floor(x/220+.5);
 function draw(moved=0){
   if(!w||!h)return;
   const {p,az,el}=camera,front=forward(az,el),right=forward(az+PI/2,0),up=cross(front,right);
   const view=v=>[dot(v,right),dot(v,up),dot(v,front)];
   if(skyDraw&&(az!==lastSky[0]||el!==lastSky[1])){
     skyDraw(az,el,fov);lastSky=[az,el];
   }
   g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
   const midX=w*.5,midY=h*.5;
   const bodies=[];
   for(const planet of worlds){
     const delta=plus(planet.position,p,-1),body=view(delta).map(v=>v/planet.r);
     if(body[2]<.025)continue;
     const r=focal/body[2];
     const x=midX+body[0]*r,y=midY-body[1]*r;
     const fade=clamp((hypot(...body)-1.02)*2.7,0,1);
     bodies.push({i:planet.i,x,y,r,body,sun:view(planet.sun),pole:view(planet.pole),zero:view(planet.zero),fade,orbit:planet.az-az});
   }
   bodies.sort((a,b)=>b.body[2]*radius[b.i]-a.body[2]*radius[a.i]);
   const sun=view(p.map(v=>-v));
   if(sun[2]>15){
     const r=Math.max(2,19*focal/sun[2]),x=midX+sun[0]*focal/sun[2],y=midY-sun[1]*focal/sun[2];
     const fire=g.createRadialGradient(x,y,0,x,y,r*7);
     for(const [offset,c] of [[0,'#ffffff'],[.1,'#fff2bf'],[.142,'#ffd176'],[.149,'#ffb14dc9'],[.22,'#ff8c3566'],[.55,'#ff733018'],[1,'#ef5d1600']])fire.addColorStop(offset,c);
     g.fillStyle=fire;g.fillRect(x-7*r,y-7*r,r*14,r*14);
   }
   for(const a of belt){
     const [x,y,z]=view(plus(a,p,-1));if(z<3)continue;
     const u=midX+x*focal/z,v=midY-y*focal/z;
     if(u<0||u>w||v<0||v>h)continue;
     const sz=clamp((.07+.32*a[3])*focal/z,.5,7);
     g.globalAlpha=clamp(.11+a[3]*.61,0,1);g.fillStyle='#ffd2a2';g.fillRect(u,v,sz,sz*.73);
   }
   if(moved>.001&&!motion.matches){
     g.lineWidth=1;g.strokeStyle='#dceeff';
     for(const a of stars){
       const X=wrap(a[0]-p[0]),Y=wrap(a[1]-p[1]),Z=wrap(a[2]-p[2]),z=X*front[0]+Y*front[1]+Z*front[2];
       if(z<2||z>107)continue;
       const u=(X*right[0]+Z*right[2])*focal/z,v=-(X*up[0]+Y*up[1]+Z*up[2])*focal/z;
       if(Math.abs(u)>midX||Math.abs(v)>midY)continue;
       const tail=clamp(moved/z,0,.16);
       g.globalAlpha=clamp((108-hypot(X,Y,Z))*.05,0,1)*a[3]*.83*Math.min(1,moved*3);
       g.beginPath();g.moveTo(midX+u,midY+v);g.lineTo(midX+u*(1-tail),midY+v*(1-tail));g.stroke();
     }
   }
   g.globalAlpha=1;scene.draw(bodies,w,h,dpr,focal);
   const state=scene.loaded(active)?'ready':scene.failed(active)?'unavailable':'loading';
   if(space.dataset.surface!==state){space.dataset.surface=state;hint()}
 }
 function size(){
   w=space.clientWidth;h=space.clientHeight;
   if(!w||!h)return;
   dpr=Math.min(2.5,devicePixelRatio||1,2880/Math.max(w,h));
   for(const c of [dust,sky]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
   fov=w<h?1.02:.96;focal=h/(2*Math.tan(fov/2));lastSky=[];
   if(mode==='orbit')place();
   wake();
 }
 function distance(i){
   const width=Math.min(w,h*(w<h?.73:.94));
   const frac=i===5?.199:i===6?(w<h?.168:.193):(w<h&&h<540?.305:.334);
   return radius[i]*hypot(1,focal/(width*frac*magnification));
 }
 function place(){
   camera.p=plus(worlds[active].position,forward(camera.az,camera.el),-distance(active));
 }
 function hint(){
   $('hint').textContent=scene.failed(active)?'Surface unavailable · Guide still works':mode==='fly'?'Flying to '+worlds[active].name:mode==='cruise'?'Drag to steer · Tap Stop to brake':mode==='pause'?'Flight paused':mode==='drift'?'Tap a planet to return to orbit':mode==='hold'?'Tour continues shortly':matchMedia('(pointer:fine)').matches?'Drag to orbit · Scroll to zoom':'Drag to orbit · Pinch to zoom';
 }
 function update(){
   const v=worlds[active],moving=mode==='fly'||mode==='hold';
   $('target').textContent=v.name;$('kind').textContent=v.kind+' · '+v.au+' AU from the Sun';
   $('status').textContent=(mode==='cruise'||mode==='drift'?'Free flight':remaining?'Solar tour':'Solar System')+'  /  0'+(active+1);
   $('startLabel').textContent=mode==='pause'?'Resume':moving?'Pause':motion.matches?'Next planet':'Tour all eight';
   $('play').textContent=moving?'Ⅱ':'▶';
   $('cruise').lastElementChild.textContent=mode==='cruise'?'Stop':motion.matches?'Step':'Cruise';
   $('cruise').setAttribute('aria-pressed',mode==='cruise');
   $('progress').hidden=!(mode==='pause'||moving);
   $('speed').textContent=speed+'×';$('speed').setAttribute('aria-label','Flight speed '+speed+' times. Change speed');
   $('minus').disabled=magnification<=.52;
   $('plus').disabled=magnification>=2.75;
   tiles.forEach((b,i)=>{if(i===active)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
   hint();wake();
 }
 function setTarget(i){
   active=i;magnification=1;
   if(location.hash!=='#'+worlds[i].id)history.replaceState(history.state,'','#'+worlds[i].id);
 }
 function reset(i=active){
   setTarget(i);mode='orbit';leg=null;remaining=0;dwell=0;
   camera.az=worlds[i].az;camera.el=worlds[i].el;
   scene.keep([i]);place();update();
 }
 function depart(i,count=0){
   if(motion.matches){reset(i);$('announce').textContent='Viewing '+data[i].name;return}
   const prev=active;setTarget(i);
   if(i===prev&&mode==='orbit'&&!count){reset(i);return}
   const v=worlds[i],travel=hypot(...plus(v.position,camera.p,-1));
   remaining=count;mode='fly';dwell=0;
   scene.keep([...new Set([prev,i])]);
   leg={from:camera.p.slice(),az:camera.az,el:camera.el,duration:clamp(2.35+travel/235,3.1,5.4),elapsed:0,lift:clamp(.14*travel,26,148)};
   $('progress').firstElementChild.style.transform='scaleX(0)';
   update();$('announce').textContent='Flying to '+v.name;
 }
 function advanceLeg(dt){
   leg.elapsed+=dt;
   const v=worlds[active],t=clamp(leg.elapsed/leg.duration,0,1),s=smooth(t);
   const theta=v.az+.83*(1-s),el=v.el+.19*sin(t*PI);
   const to=plus(v.position,forward(theta,el),-distance(active));
   camera.p=leg.from.map((x,j)=>x+(to[j]-x)*s);
   camera.p[1]+=leg.lift*sin(PI*s);
   const [az,pitch]=angles(plus(v.position,camera.p,-1)),q=smooth(Math.min(1,t*3.25));
   camera.az=leg.az+atan2(sin(az-leg.az),cos(az-leg.az))*q;camera.el=leg.el+(pitch-leg.el)*q;
   $('progress').firstElementChild.style.transform='scaleX('+t+')';
   if(t<1)return;
   camera.az=v.az;camera.el=v.el;place();leg=null;
   mode=remaining>1?'hold':'orbit';dwell=2.85;
   if(mode==='orbit')remaining=0;
   scene.keep(mode==='hold'?[active,active+1]:[active]);
   $('announce').textContent='Arrived at '+v.name;update();
 }
 function fly(){
   if(mode==='fly'||mode==='hold'){brake();return}
   if(mode==='pause'){mode=paused;last=0;update();return}
   if(motion.matches){reset((active+1)%8);return}
   depart(0,8);scene.prepareTour();
 }
 function brake(){
   points.clear();held.clear();
   if(mode==='fly'||mode==='hold'){paused=mode;mode='pause'}
   else if(mode==='cruise')mode='drift';
   update();
 }
 function takeOver(){
   if(mode==='hold'||(mode==='pause'&&paused==='hold'))mode='orbit';
   if(mode==='fly'||mode==='pause')mode='drift';
   remaining=0;leg=null;
 }
 function zoom(f){
   if(mode!=='orbit')reset();
   magnification=clamp(magnification*f,.52,2.75);
   place();update();
 }
 function rotate(dx,dy){
   if(mode!=='orbit'&&mode!=='cruise'&&mode!=='drift'){takeOver();update()}
   camera.az+=dx;camera.el=clamp(camera.el+dy,-1.45,1.45);
   if(mode==='orbit')place();
   wake();
 }
 function steer(step){
   if(step>4){
     const n=Math.ceil(step/4);
     for(let j=0;j<n;j++)if(steer(step/n)===false)return false;
     return true;
   }
   const p=plus(camera.p,forward(camera.az,camera.el),step);
   // A grazing path cannot enter a solid world. The pilot can always turn away.
   for(const v of worlds){
     const offset=plus(p,v.position,-1),min=v.r*1.35;
     if(hypot(...offset)<min){camera.p=plus(v.position,unit(offset),min);mode='drift';update();$('hint').textContent='Closest approach · Turn to fly past';return false}
   }
   camera.p=p;
 }
 function cruise(){
   if(mode==='cruise'){brake();return}
   // Leave an orbit on a grazing course so the pilot has a clear path past the limb.
   if(mode==='orbit'){
     const d=distance(active);
     camera.az+=Math.asin(clamp(radius[active]*1.85/d,0,.91));
   }
   takeOver();mode=motion.matches?'drift':'cruise';
   if(motion.matches)steer(speed*7);
   update();
 }
 function frame(now){
   request=0;
   const dt=last?clamp((now-last)*.001,0,.055):0;last=now;
   const prev=camera.p;
   if(mode==='hold'){
     dwell-=dt;
     if(dwell<=0)depart(active+1,remaining-1);
   }
   if(mode==='fly')advanceLeg(dt*Math.sqrt(speed));
   if(mode==='cruise')steer(dt*28*speed);
   if(held.size)rotate(dt*(held.has('ArrowRight')-held.has('ArrowLeft')),dt*(held.has('ArrowUp')-held.has('ArrowDown')));
   draw(mode==='orbit'?0:hypot(...plus(prev,camera.p,-1)));
   if(mode==='fly'||mode==='hold'||mode==='cruise'||held.size)wake();else last=0;
 }
 function separation(){const [a,b]=points.values();return Math.max(1,hypot(a.x-b.x,a.y-b.y))}
 space.onpointerdown=e=>{
   if(e.button||e.target.closest('button')||points.size>1)return;
   space.setPointerCapture(e.pointerId);points.set(e.pointerId,e);
 };
 space.onpointermove=e=>{
   const p=points.get(e.pointerId);if(!p)return;
   const d=points.size===2?separation():0;
   points.set(e.pointerId,e);
   if(d)zoom(separation()/d);
   else rotate((p.clientX-e.clientX)*2.9/Math.min(w,h),(e.clientY-p.clientY)*2.4/Math.min(w,h));
 };
 space.onpointerup=space.onlostpointercapture=space.onpointercancel=e=>points.delete(e.pointerId);
 space.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey){e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-120,120)*.003))}},{passive:false});
 $('center').onclick=()=>reset();$('tour').onclick=fly;$('cruise').onclick=cruise;
 $('speed').onclick=()=>{speed=speed===1?3:speed===3?6:1;update()};
 $('plus').onclick=()=>zoom(1.3);$('minus').onclick=()=>zoom(1/1.3);
 function panel(id){
   brake();const el=$(id);
   if(id==='record'){
     const v=worlds[active];
     $('title').textContent=v.name;$('class').textContent=v.kind+' · 0'+(active+1)+' / 08';
     for(const k of ['feature','caption','year'])$(k).textContent=v[k];
     $('radius').textContent=v.radius.toLocaleString('en-GB')+' km';$('au').textContent=v.au+' AU';
     $('source').href=v.source;$('radii').href=v.secondary;
     $('film').href='solar.html#'+(active===0?'sun':v.id);
   }
   if(!history.state?.orbitPanel)history.pushState({orbitPanel:id},'');
   el.showModal();el.scrollTop=0;el.querySelector('.close').focus({preventScroll:true});
 }
 $('explore').onclick=()=>panel('record');$('how').onclick=()=>panel('manual');
 for(const d of document.querySelectorAll('dialog')){
   d.querySelector('button').onclick=()=>history.back();
   d.oncancel=e=>{e.preventDefault();history.back()};
 }
 addEventListener('popstate',()=>{
   if(history.state?.orbitPanel)panel(history.state.orbitPanel);
   else document.querySelector('dialog[open]')?.close();
 });
 addEventListener('hashchange',()=>reset(hashIndex()<0?5:hashIndex()));
 addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]'))return;
   if(e.key.startsWith('Arrow')){
     e.preventDefault();
     if(!e.repeat)rotate(.13*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),.1*((e.key==='ArrowUp')-(e.key==='ArrowDown')));
     if(!motion.matches)held.add(e.key);wake();
   }else if(e.key==='Home'){e.preventDefault();reset()}
   else if(e.key==='+'||e.key==='=')zoom(1.2);
   else if(e.key==='-')zoom(1/1.2);
   else if(e.key==='Escape')brake();
   else if(e.key===' '&&!e.repeat&&!e.target.closest('button,a')){e.preventDefault();if(['hold','fly','pause'].includes(mode))fly();else cruise()}
 });
 addEventListener('keyup',e=>held.delete(e.key));
 addEventListener('blur',brake);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(request);request=0;last=0;brake()}else wake()});
 motion.addEventListener('change',()=>{brake();if(motion.matches)reset()});
 $('cockpit').hidden=false;$('fallback').hidden=true;$('how').hidden=false;
 size();reset(hashIndex()<0?5:hashIndex());
 if(window.ResizeObserver)new ResizeObserver(size).observe(space);else addEventListener('resize',size);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
   try{skyDraw=window.makeSky(sky);lastSky=[];wake()}catch{sky.hidden=true}
 }));
})();
