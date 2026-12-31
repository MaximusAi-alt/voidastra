'use strict';
(() => {
 const $=id=>document.getElementById(id),canvas=$('near'),sky=$('sky'),space=$('space');
 const ctx=canvas.getContext('2d');
 if(!ctx||!window.makeObjects||!$('chart').showModal)return;
 const records=JSON.parse($('records').textContent);
 const layout=[[60,12,-112,11],[-75,9,33,12],[-32,50,170,16],[29,-57,206,15],[0,0,105,14.5],[118,14,116,19],[-70,-39,-82,11],[158,52,-43,12]];
 const {sin,cos,hypot,atan2,PI}=Math, clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const motion=matchMedia('(prefers-reduced-motion:reduce)');
 const camera={p:[0,0,0],yaw:0,pitch:0};
 const input=new Set(),visited=new Set();
 let tour=0,dwell=0,afterClose=null;
 let selected=4, mode='idle',speed=1,leg=null,drag=null,raf=0,clock=0;
 let W,H,dpr,fov,focal,turn=null,skyDraw=null,skyLast=[],statusText='',arrived=false;
 const paintObject=window.makeObjects(ctx,()=>{if(W&&H)draw()});
 const labels=['Earthrise','HL Tauri','Cosmic Cliffs','Crab Nebula','Sgr A*','Andromeda','NGC 6505','COSMOS'];
 const pins=records.map((record,i)=>{
   const b=document.createElement('button');
   b.className='pin';b.setAttribute('aria-label','Face '+record.name);
   b.innerHTML='<i aria-hidden="true"></i><small>'+labels[i]+'</small>';
   b.tabIndex=-1;b.onclick=()=>select(i);$('beacons').appendChild(b);
   const pick=document.createElement('button');
   const sample=$('fallback').querySelector('[data-flight="'+record.id+'"]');
   if(sample){
     for(const part of sample.children)pick.appendChild(part.cloneNode(true));
     pick.lastElementChild.removeAttribute('aria-hidden');
   }else{
     pick.append(record.name,document.createElement('em'));
   }
   pick.onclick=()=>closeDialog(()=>select(i));
   $('choices').appendChild(pick);
   return b;
 });
 let seed=257;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 // Wrap a deterministic local volume as the observer translates. Rotation alone never shifts the points.
 const stars=new Float32Array(6200*4);
 for(let i=0;i<stars.length;i+=4){
   stars[i]=rand()*116;stars[i+1]=rand()*116;stars[i+2]=rand()*116;stars[i+3]=rand()**4;
 }
 const wrap=v=>v-116*Math.floor(v/116+.5);
 const direction=()=>[sin(camera.yaw)*cos(camera.pitch),sin(camera.pitch),cos(camera.yaw)*cos(camera.pitch)];
 function bearing(v) {return [atan2(v[0],v[2]),atan2(v[1],hypot(v[0],v[2]))]}
 function face(i){return bearing(sub(layout[i],camera.p))}
 function orient(a,b,t){
   camera.yaw=a[0]+atan2(sin(b[0]-a[0]),cos(b[0]-a[0]))*t;
   camera.pitch=a[1]+(b[1]-a[1])*t;
 }
 function announce(text){$('announcement').textContent=text}
 let viewBounds=null, emissionTime=0, sweep=0;
 function draw(travel=0) {
   const {p,yaw,pitch}=camera;
   const forward=direction(),right=[cos(yaw),0,-sin(yaw)],up=[-sin(yaw)*sin(pitch),cos(pitch),-cos(yaw)*sin(pitch)];
   if(skyDraw&&(skyLast[0]!==yaw||skyLast[1]!==pitch)){
     skyDraw(yaw,pitch,fov);skyLast=[yaw,pitch];
   }
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
   const objects=layout.map((where,i)=>{
     const delta=sub(where,p),depth=dot(delta,forward);
     const a=dot(delta,right),b=dot(delta,up),s=focal/Math.max(.01,depth);
     return {i,depth,x:W/2+a*s,y:H/2-b*s,r:where[3]*s,bearing:atan2(a,b),angle:atan2(delta[0],delta[2]),distance:hypot(...delta)};
   });
   const order=[...objects].sort((a,b)=>b.depth-a.depth);
   const center=objects[selected],masks=[];
   for(const o of order){
     const {x,y,r,depth,i,distance}=o;
     if(depth<=.4 || x<-4*r || y<-3*r || x>W+4*r || y>H+3*r)continue;
     const fade=clamp((depth/layout[i][3]-.5)*1.6,0,1);
     if(!fade)continue;
     // A halo can reach the screen before its disc. Load Earth only when
     // the disc itself enters the view, whichever stop is selected.
     const disc=(i===0||i===4)&&r>=5&&Math.max(0,-x,x-W)**2+Math.max(0,-y,y-H)**2<r*r;
     paintObject(i,x,y,r,o.angle,fade,motion.matches?0:emissionTime,disc,mode==='flying'||mode==='cruise'||!!turn);
     if(disc){
       o.rim=i===4?r*1.012:r;
       o.fade=fade;
       masks.push(o);
     }
   }
   const streak=motion.matches?0:Math.min(travel,.95);
   ctx.lineCap='round';
   for(let j=0;j<stars.length;j+=4){
     const x=wrap(stars[j]-p[0]),y=wrap(stars[j+1]-p[1]),z=wrap(stars[j+2]-p[2]);
     const depth=x*forward[0]+y*forward[1]+z*forward[2];
     if(depth<.7||depth>57)continue;
     const m=focal/depth;
     const dx=(x*right[0]+z*right[2])*m,dy=-(x*up[0]+y*up[1]+z*up[2])*m;
     if(Math.abs(dx)>W*.52||Math.abs(dy)>H*.52)continue;
     const mag=stars[j+3];
     let alpha=clamp((56-hypot(x,y,z))*.065,0,1)*(.26+.74*mag);
     if(alpha<=0)continue;
     const r=Math.min(2.1,(.43+mag)*(.54+9/depth));
     const sx=W/2+dx,sy=H/2+dy;
     const tail=streak>.015?Math.min(.2,streak/depth):0;
     for(let k=0;k<masks.length;k++){
       const disc=masks[k];
       // The nearest point on the entire trail can be inside the rim even
       // when its leading point is clear. Include the width of the mark.
       const ox=sx-disc.x,oy=sy-disc.y;
       const t=tail?clamp((ox*dx+oy*dy)/(dx*dx+dy*dy||1),0,tail):0;
       const edge=disc.rim+r*(tail ? .5 : Math.SQRT1_2);
       const gap=(ox-dx*t)**2+(oy-dy*t)**2-edge*edge;
       // Ease the last two pixels into the illustrated rim as the camera turns.
       const band=4*(edge+1);
       if(gap<band){
         alpha*=1-disc.fade*clamp(1-gap/band,0,1);
       }
     }
     if(!alpha)continue;
     ctx.globalAlpha=alpha;
     ctx.fillStyle=j%7<2?'#ffe5bd':j%5<2?'#a4c5ff':'#f7faff';
     if(tail){
       ctx.lineWidth=r;ctx.strokeStyle=ctx.fillStyle;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx-dx*tail,sy-dy*tail);ctx.stroke();
     }else ctx.fillRect(sx-r/2,sy-r/2,r,r);
   }
   ctx.globalAlpha=1;
   const visible=[];
   for(const o of order.reverse()){
     const {i,x,y,depth}=o,b=pins[i];
     const flip=x>W*.57,px=flip?x-109:x-14;
     const hitsView=viewBounds && Math.abs(y-viewBounds.y)<viewBounds.height/2+23 &&
       (flip?x-118:x-15)<viewBounds.right && (flip?x+15:x+118)>viewBounds.left;
     const show=!hitsView&&i!==selected&&depth>3&&x>15&&x<W-15&&y>(H<400?63:85)&&y<H-66&&
       !visible.some(v=>Math.abs(v[0]-px)<116&&Math.abs(v[1]-y)<44)&&
       !(center.depth>0&&Math.abs(x-center.x)<center.r*1.35+40&&Math.abs(y-center.y)<center.r*1.35+16);
     b.hidden=!show;
     if(show){
       visible.push([px,y]);b.style.flexDirection=flip?'row-reverse':'row';
       b.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate('+(flip?'calc(-100% + 14px)':'-14px')+',-50%)';
     }
   }
   const away=center.depth<=0||Math.abs(center.x-W/2)>W*.36||Math.abs(center.y-H/2)>H*.37;
   $('locate').hidden=!away||mode==='flying'||!!turn;
   $('hint').hidden=!$('locate').hidden;
   if(away)$('locate').firstElementChild.style.transform='rotate('+center.bearing+'rad)';
 }
 // Fit only a completed arrival in portrait Clear view. The camera stays
 // where it landed. The sky and every foreground layer share one lens.
 function projection(){
   fov=W<H?1.10:.94;
   focal=H/(2*Math.tan(fov/2));
   if(arrived&&!viewBounds&&W<H){
     const target=layout[selected],range=hypot(...sub(target,camera.p));
     // The two rings have bright arcs just outside their nominal radii.
     const radius=W*((selected===6||selected===7) ? .42 : .45);
     const limit=radius*range/target[3];
     if(limit>0&&limit<focal){
       focal=limit;
       fov=2*Math.atan(H/(2*focal));
     }
   }
   skyLast=[];
 }
 function resize(){
   W=space.clientWidth;H=space.clientHeight;
   if(!(W&&H))return;
   const scene=space.getBoundingClientRect(),control=viewButton.getBoundingClientRect();
   viewBounds=document.body.hasAttribute('data-clear-view')?null:{
     left:control.left-scene.left,right:control.right-scene.left,
     y:control.top-scene.top+control.height/2,height:control.height
   };
   dpr=Math.min(3,devicePixelRatio||1,4096/Math.max(W,H));
   for(const c of [canvas,sky]){c.width=Math.round(W*dpr);c.height=Math.round(H*dpr)}
   projection();draw();
 }
 function ui(){
   const running=mode==='flying'||mode==='dwell',paused=mode==='paused',free=mode==='cruise',reduced=motion.matches;
   const n=records[selected];
   $('tour').hidden=reduced;
   $('track').hidden=!running&&!paused;
   if(!running&&!paused)$('track').firstElementChild.style.transform='scaleX(0)';
   $('target').textContent=n.name;
   // Only four of the eight stops have a matching Universe photograph.
   const exit=$('exit');
   if(['earthrise','carina','andromeda','cosmos'].includes(n.id)){
     exit.href='universe.html#'+n.id;
     exit.setAttribute('aria-label','Exit flight · View '+n.name+' in Universe');
     exit.title='View '+n.name+' in Universe';
   }else{
     exit.href='universe.html';
     exit.removeAttribute('aria-label');
     exit.removeAttribute('title');
   }
   statusText=tour&&running?'Tour':running?'In flight':paused?'Flight paused':free?'Free flight':arrived?'Arrived':'Destination';
   $('status').textContent=statusText+'  ·  0'+(selected+1)+' / 08';
   $('fly').lastElementChild.textContent=running?'Pause':paused?'Resume':arrived?'Next stop':reduced?'Go there':'Fly there';
   $('fly').firstElementChild.style.display=running||paused?'none':'';
   $('hint').textContent=mode==='dwell'?'Tour · Continuing shortly':running?'Drag to take control':arrived?'Open the observation below':free?'Drag to steer · Tap Stop to brake':'Drag to steer · Tap a name to turn';
   $('cruise').setAttribute('aria-pressed',free);
   $('cruise').firstElementChild.textContent=free?'Ⅱ':'▷';
   $('cruise').lastElementChild.textContent=free?'Stop':reduced?'Step':'Cruise';
   $('speed').textContent=speed+'×';
   $('speed').setAttribute('aria-label','Cruise speed '+speed+' times. Change speed');
 }
 function wake(){if(!raf&&!document.hidden)raf=requestAnimationFrame(tick)}
 function stop(){
   turn=null;mode='idle';leg=null;arrived=false;input.clear();tour=0;dwell=0;
 }
 function aim(){
   stop();
   if(motion.matches)orient([0,0],face(selected),1);
   else turn={start:[camera.yaw,camera.pitch],end:face(selected),time:0};
   ui();wake();
 }
 function select(index){
   sweep=0;
   selected=(index+records.length)%records.length;
   history.replaceState(null,'','#'+records[selected].id);
   aim();announce(records[selected].name+' selected');
 }
 function start(remaining=0){
   const target=layout[selected],v=sub(target,camera.p);
   const d=hypot(...v),u=d>.01?v.map(x=>x/d):[0,0,1];
   const endRadius=target[3]*focal/(Math.min(W,H)*(selected===4?.295:.32));
   const end=u.map((c,i)=>target[i]-c*endRadius);
   const theta=atan2(u[0],u[2]);
   const bend=Math.min(32,hypot(...sub(end,camera.p))*.18);
   const startAngle=[camera.yaw,camera.pitch];
   stop();
   tour=remaining;
   leg={from:camera.p.slice(),to:end,startAngle,arc:[bend*cos(theta),.26*bend,-bend*sin(theta)],elapsed:0,duration:clamp(2.3+d*.011,3,5.6)};
   mode='flying';
   if(motion.matches)finish();
   ui();wake();
 }
 function finish(){
   camera.p=leg.to;orient([0,0],face(selected),1);
   visited.add(selected);
   if(tour>1&&!motion.matches){mode='dwell';dwell=2.7}else stop();
   arrived=true;
   if(!viewBounds)projection();
   announce('Arrived at '+records[selected].name+'. Observation available.');ui();
 }
 function fly(){
   if(mode==='flying'||mode==='dwell'){mode='paused';ui();draw();return}
   if(mode==='paused'){mode=dwell>0?'dwell':'flying';ui();wake();return}
   if(arrived)select(selected+1);
   start();
 }
 function advance(distance){
   const f=direction();camera.p=camera.p.map((v,i)=>v+f[i]*distance);
 }
 function cruise(){
   const active=mode==='cruise';stop();
   if(!active){
     if(motion.matches)advance(9*speed);
     else mode='cruise';
   }
   ui();wake();
 }
 function brake(){
   input.clear();turn=null;drag=null;sweep=0;
   if(mode==='flying'||mode==='dwell')mode='paused';
   if(mode==='cruise')mode='idle';
   ui();wake();
 }
 const viewButton=$('clear-view');
 const flightInstructions=space.getAttribute('aria-label');
 function setClearView(active) {
   if(active)brake();
   document.body.toggleAttribute('data-clear-view',active);
   viewButton.setAttribute('aria-expanded',String(!active));
   viewButton.lastElementChild.textContent=active?'Show controls':'Clear view';
   $('view-disclosure').hidden=!active;
   space.setAttribute('aria-label',active
     ?'Illustrated space. Drag or use the arrow keys to look around.'
     :flightInstructions);
   resize();
 }
 viewButton.onclick=()=>setClearView(viewButton.getAttribute('aria-expanded')==='true');
 function rotate(dx,dy){
   sweep=0;
   if(mode!=='cruise'&&(mode!=='idle'||arrived)){stop();ui()}
   turn=null;
   camera.yaw+=dx;camera.pitch=clamp(camera.pitch+dy,-1.53,1.53);wake();
 }
 function tick(now){
   raf=0;
   const dt=clock?clamp((now-clock)*.001,0,.055):0;clock=now;
   const before=camera.p;
   if(turn){
     turn.time+=dt;const t=clamp(turn.time/.78,0,1);
     orient(turn.start,turn.end,t*t*(3-2*t));if(t>=1)turn=null;
   }
   if(mode==='dwell'){
     dwell-=dt;
     if(dwell<=0){
       const remaining=tour-1;
       select(selected+1);start(remaining);
     }
   }
   if(mode==='flying'){
     leg.elapsed+=dt;
     const t=clamp(leg.elapsed/leg.duration,0,1),s=t*t*(3-2*t);
     $('track').firstElementChild.style.transform='scaleX('+t+')';
     camera.p=leg.from.map((v,j)=>v+(leg.to[j]-v)*s+leg.arc[j]*sin(s*PI));
     const m=Math.min(1,t*4);orient(leg.startAngle,face(selected),m*m*(3-2*m));
     if(t===1)finish();
   }else if(mode==='cruise')advance(dt*25*speed);
   if(input.size){
     const dx=Number(input.has('ArrowRight'))-Number(input.has('ArrowLeft')),dy=Number(input.has('ArrowUp'))-Number(input.has('ArrowDown'));
     rotate(dx*dt*1.2,dy*dt);
   }
   if(!motion.matches&&!document.hidden){
     if(mode==='flying'||mode==='cruise'||turn)emissionTime+=dt;
     else if(mode==='idle'&&sweep>0&&selected===4){
       emissionTime+=dt*Math.min(1,sweep/1.2);
       sweep=Math.max(0,sweep-dt);
     }
   }
   draw(hypot(...sub(camera.p,before)));
   if(turn||mode==='cruise'||mode==='flying'||mode==='dwell'||input.size||
      (mode==='idle'&&sweep>0&&selected===4&&!motion.matches))wake();else clock=0;
 }
 function home(){
   stop();Object.assign(camera,{p:[0,0,0],yaw:0,pitch:0});selected=4;speed=1;history.replaceState(null,'',location.pathname+location.search);
   ui();wake();announce('Back at the starting view');
 }
 // Keep this observation with its own history entry. Opening a copied
 // destination URL still starts from the chart, without a fabricated visit.
 function flightView(){
   return {id:records[selected].id,p:camera.p,yaw:camera.yaw,pitch:camera.pitch,
     reached:[...visited],arrived,speed,emissionTime,leg,tour,dwell};
 }
 function restoreView(view){
   const vector=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
   const validStop=i=>Number.isInteger(i)&&i>=0&&i<records.length;
   if(!view||view.id!==records[selected].id||!vector(view.p,3)||
      !Number.isFinite(view.yaw)||!Number.isFinite(view.pitch)||
      !Array.isArray(view.reached)||!view.reached.every(validStop))return;
   stop();
   camera.p=view.p.slice();camera.yaw=view.yaw;camera.pitch=view.pitch;
   for(const i of view.reached)visited.add(i);
   arrived=view.arrived===true&&view.reached.includes(selected);
   speed=[1,3,6].includes(view.speed)?view.speed:1;
   if(Number.isFinite(view.emissionTime))emissionTime=view.emissionTime;
   // An interrupted approach stays paused. Never auto-start a tour on Back.
   const l=view.leg;
   if(!motion.matches&&l&&vector(l.from,3)&&vector(l.to,3)&&vector(l.arc,3)&&vector(l.startAngle,2)&&
      Number.isFinite(l.duration)&&l.duration>0&&Number.isFinite(l.elapsed)&&l.elapsed>=0&&l.elapsed<=l.duration+.06){
     leg={...l,elapsed:Math.min(l.elapsed,l.duration)};mode='paused';
     tour=Number.isInteger(view.tour)?clamp(view.tour,0,records.length):0;
     dwell=Number.isFinite(view.dwell)?clamp(view.dwell,0,2.7):0;
     $('track').firstElementChild.style.transform='scaleX('+(leg.elapsed/leg.duration)+')';
   }
   ui();wake();
 }
 function focusRecord(){
   const panel=$('record');
   if(!panel.open)return;
   const story=history.state?.fromStory,link=story?$('story'):panel.querySelector('.close');
   link.focus({preventScroll:true});
   if(story){
     const box=link.getBoundingClientRect();
     if(box.bottom>panel.getBoundingClientRect().bottom-5||box.top<panel.querySelector('.bar').getBoundingClientRect().bottom+5)
       link.scrollIntoView({block:'center',behavior:'instant'});
   }
 }
 $('story').addEventListener('click',e=>{
   if(e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
   if(history.state?.flightPanel==='record')history.replaceState({...history.state,fromStory:true},'');
 });
 // WebKit can restore document focus after the dialog has already opened.
 window.addEventListener('pageshow',()=>requestAnimationFrame(()=>{
   if($('record').open&&(document.activeElement===document.body||document.activeElement===$('story')))focusRecord();
 }));
 function openDialog(id){
   brake();const panel=$(id);
   if(!history.state?.flightPanel){
     const state={flightPanel:id};
     if(id==='record')state.view=flightView();
     history.pushState(state,'');
   }
   panel.showModal();panel.scrollTop=0;
   if(id==='record')focusRecord();
   else panel.querySelector('.close').focus({preventScroll:true});
 }
 function closeDialog(then){
   afterClose=typeof then==='function'?then:null;
   if(history.state?.flightPanel)history.back();
   else dismiss();
 }
 function dismiss(){
   const panel=document.querySelector('dialog[open]');
   panel?.close();
   if(panel===$('record'))$('observe').focus({preventScroll:true});
   const fn=afterClose;afterClose=null;fn?.();
 }
 for(const panel of document.querySelectorAll('dialog'))panel.oncancel=e=>{e.preventDefault();closeDialog()};
 window.addEventListener('popstate',()=>{
   const id=history.state?.flightPanel;
   if(!id)dismiss();
   else if(id==='record'){restoreView(history.state.view);observe()}
   else if(id==='chart')$('route').click();
   else if(id==='manual')openDialog(id);
 });
 $('tour').onclick=()=>closeDialog(()=>{select(0);start(8)});

 function observe(){
   const r=records[selected];
   $('scope').textContent=r.kicker;$('record-title').textContent=r.name;
   $('caption').textContent=r.caption;$('story').href=r.story;
   $('credit').textContent=r.credit;$('source').href=r.source;
   $('irsa').hidden=r.id!=='andromeda';
   $('licence').href=r.terms;$('licence').textContent=r.licence||'Image use';
   $('photo-status').hidden=true;$('photo').hidden=false;
   $('photo').setAttribute('aria-busy','true');
   $('photo').onload=()=>$('photo').removeAttribute('aria-busy');
   $('photo').onerror=()=>{$('photo').removeAttribute('aria-busy');$('photo').hidden=true;$('photo-status').hidden=false};
   $('photo').alt=r.alt;$('photo').src=r.image;
   openDialog('record');
 }
 const remaining=$('remaining');
 function filterRoute(only){
   remaining.setAttribute('aria-pressed',String(only));
   for(const button of $('choices').children)button.hidden=only&&button.hasAttribute('data-reached');
 }
 remaining.onclick=()=>filterRoute(remaining.getAttribute('aria-pressed')!=='true');
 $('choices').addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
   const options=[...$('choices').children].filter(t=>!t.hidden);
   const at=options.indexOf(e.target);
   if(at<0)return;
   const dest={ArrowDown:at+1,ArrowUp:at-1,Home:0,End:options.length-1}[e.key];
   if(typeof dest!=='number')return;
   e.preventDefault();options[clamp(dest,0,options.length-1)].focus();
 });
 $('route').onclick=()=>{
   [...$('choices').children].forEach((b,i)=>{
     if(i===selected)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');
     const last=b.lastElementChild;
     b.toggleAttribute('data-reached',visited.has(i));
     last.textContent=i===selected?'Selected':visited.has(i)?'Visited':'↗';
     if(i===selected&&visited.has(i)){
       const status=document.createElement('span');status.className='sr';status.textContent=', visited';last.append(status);
     }
     if(visited.has(i)||i===selected)last.removeAttribute('aria-hidden');
     else last.setAttribute('aria-hidden','true');
   });
   $('log').textContent=visited.size+' of 8 reached · Tap an illustration to turn.';
   if(visited.size===records.length)$('log').textContent='All eight reached · Revisit any illustration.';
   remaining.hidden=!visited.size||visited.size===records.length;
   filterRoute(false);
   openDialog('chart');
 };
 $('fly').onclick=fly;$('observe').onclick=observe;$('how').onclick=()=>openDialog('manual');
 $('cruise').onclick=cruise;$('locate').onclick=aim;$('home').onclick=home;
 $('prev').onclick=()=>select(selected-1);$('next').onclick=()=>select(selected+1);
 $('speed').onclick=()=>{speed=speed===1?3:speed===3?6:1;ui();announce('Cruise speed '+speed+' times')};
 for(const b of document.querySelectorAll('.close,#return'))b.onclick=closeDialog;
 space.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||e.target.closest('button'))return;
   space.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 space.onpointermove=e=>{
   if(!drag||e.pointerId!==drag.id)return;
   const dx=drag.x-e.clientX,dy=e.clientY-drag.y;
   if(dx||dy)rotate(dx/focal*1.45,dy/focal*1.45);
   drag.x=e.clientX;drag.y=e.clientY;
 };
 space.onpointercancel=space.onlostpointercapture=space.onpointerup=()=>{drag=null};
 window.addEventListener('keydown',e=>{
   if(document.querySelector('dialog[open]')||e.metaKey||e.altKey||e.ctrlKey||e.target.closest('button,a')&&e.key===' ')return;
   const clearView=document.body.hasAttribute('data-clear-view');
   if(clearView&&e.key==='Escape'){
     e.preventDefault();setClearView(false);viewButton.focus();return;
   }
   if(clearView&&e.key===' '){e.preventDefault();return}
   if(e.key.startsWith('Arrow')){
     e.preventDefault();
     if(!e.repeat)rotate((e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0)*.065,(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)*.065);
     if(!motion.matches)input.add(e.key);wake();
   }else if(!e.repeat&&e.key===' '){e.preventDefault();if(mode==='flying'||mode==='paused'||mode==='dwell')fly();else cruise()}
   else if(e.key==='Escape')brake();
 });
 window.addEventListener('keyup',e=>input.delete(e.key));
 window.addEventListener('blur',brake);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;clock=0;brake()}else wake()});
 motion.addEventListener('change',()=>{brake();if(motion.matches&&leg){tour=0;finish()};ui();wake()});
 function route(){
   const requested=records.findIndex(r=>'#'+r.id===location.hash);
   if(requested<0){stop();selected=4;ui();wake();return}
   stop();selected=requested;orient([0,0],face(selected),1);ui();wake();
 }
 window.addEventListener('hashchange',route);
 const guideLink=document.activeElement?.closest('#fallback [data-flight]');
 $('cockpit').hidden=false;$('how').hidden=false;$('fallback').hidden=true;
 route();resize();
 // Only hand off focus if someone was using a guide link while we loaded.
 if(guideLink&&!history.state?.flightPanel){
   // Fragment positioning can clear focus after the guide becomes hidden.
   document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(()=>{
     if(document.activeElement!==document.body&&document.activeElement!==guideLink)return;
     const sameStop=guideLink.dataset.flight===records[selected].id;
     $(sameStop?'observe':'route').focus({preventScroll:true});
   }),{once:true});
 }
 if(selected===4&&!motion.matches)sweep=4.2;
 if(history.state?.flightPanel)window.dispatchEvent(new Event('popstate'));
 if(window.ResizeObserver)new ResizeObserver(resize).observe(space);else addEventListener('resize',resize);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
   try{skyDraw=window.makeSky?.(sky);skyLast=[];wake()}catch{sky.hidden=true}
 }));
})();
