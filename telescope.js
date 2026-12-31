'use strict';
(() => {
 const id=x=>document.getElementById(x);
 const main=id('observatory'), glass=id('glass'), outer=id('field'), inner=id('inside'), ring=id('ring');
 const nav=main.querySelector('nav'), controls=main.querySelector('.desk');
 const hdButton=id('hd'), zoomIn=id('in'), zoomOut=id('out');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const fields={
  crab:{feature:'wisps',target:'Find wisps',u:.5,v:.5,z:1.65,title:'Crab Nebula',context:'M1  /  Taurus',names:['Hubble','Webb'],
   src:['plates/weic2326d.jpg','plates/weic2326e.jpg'],large:['optics/weic2326d.jpg','optics/weic2326e.jpg'],
   alt:['Orange strands and blue haze in Hubble’s visible-light view of the Crab Nebula','Wisps of infrared light around the pulsar in Webb’s view of the Crab Nebula'],
   sizes:[[1280,1115],[1280,1115]],ratio:1115/1280,
   text:'Trace the orange filaments, then find the smoky curls around the pulsar in Webb’s infrared light.'},
  // Same SIMBAD projection as the M110 marker in andromeda.html.
  m31:{feature:'m110',target:'Find M110',u:747.527/1200,v:410.646/1100,z:1.85,
   title:'Andromeda',context:'M31  /  Local Group',names:['PS1','WISE'],
   src:['frames/ps1.jpg','frames/wise.jpg'],sizes:[[1200,1100],[1200,1100]],ratio:1100/1200,
   alt:['Pan-STARRS1 optical field with stars and the bright nucleus of Andromeda','WISE infrared light traces Andromeda’s turquoise disc and a faint companion above and to the right'],
   text:'Find the faint oval of M110 above and to the right of Andromeda’s bright centre.'},
  carina:{feature:'star',target:'Find star',u:.4057,v:.196,z:2.4,title:'Cosmic Cliffs',context:'NGC 3324  /  Carina',names:['Roman','Webb'],
   src:['atlas/assets/rim.webp','atlas/assets/webb.webp'],sizes:[[2560,2560],[3000,1738]],ratio:1738/3000,
   alt:['Roman’s image of young stars along Carina’s dusty ridge','Webb’s infrared image of the serrated dust ridge and young stars in the Cosmic Cliffs'],
   text:'Sweep across a bright star. Notice how the pattern of spikes changes with the telescope.'}
 };
 // World units are fractions of the reference image width in both axes.
 // For each layer, convert its unit square into that common plane.
 function layers(key,ratio){
  const identity=[1,0,0,ratio,0,0];
  if(key!=='carina')return [identity,identity];
  const [a,b,c,d,e,f]=window.CARINA.matrix;
  const A=a*45680/2560,B=b*28406/2560,C=c*45680/2560,D=d*28406/2560;
  const X=(e*45680-21248)/2560,Y=(f*28406-18944)/2560,det=A*D-B*C;
  return [[D/det,-B*ratio/det,-C/det,A*ratio/det,(C*Y-D*X)/det,(B*X-A*Y)*ratio/det],identity];
 }
 // Intersect the four edges of both plates. The projected viewport must
 // stay inside both even after swapping telescopes, pinching or rotating.
 function limits(maps){
  const planes=[];
  for(const [a,b,c,d,e,f] of maps){
   const det=a*d-b*c;
   for(const [x,y] of [[d/det,-c/det],[-b/det,a/det]]){
    const z=x*e+y*f;
    planes.push([x,y,1+z],[-x,-y,-z]);
   }
  }
  return planes;
 }
 let active,planes,maps,images,hd=false,swap=false,full=false;
 let flight=0,guided=false,pending=null,failed=null;
 const shortView=matchMedia('(max-width:780px) and (max-height:700px) and (orientation:portrait)');
 shortView.addEventListener?.('change',()=>{if(active)tell()});
 const clues={
  crab:'Compare the wisps around the pulsar.',
  carina:'Compare the spikes around this star.',
  m31:'Compare the faint oval of M110 in both views.'
 };
 let restingX,restingY;
 let width,height,scale,base,cx,cy,lx,ly,radius,zoom=1,generation=0,scheduled=0,noticeTimer,animation;
 const points=new Map();
 const message=(s,delay=0)=>{
  clearTimeout(noticeTimer);
  id('notice').classList.toggle('visually-hidden',delay>0);
  id('notice').textContent=s;
  if(delay)noticeTimer=setTimeout(()=>{id('notice').textContent=''},delay);
 };
 function constrain(){
  // Project the requested camera centre onto the nearest edge or corner.
  const bounds=planes.map(([a,b,c])=>[a,b,c-(Math.abs(a)*width+Math.abs(b)*height)/(2*scale)]);
  const fits=(x,y)=>bounds.every(([a,b,c])=>a*x+b*y<=c+1e-8);
  if(fits(cx,cy))return;
  let best=Infinity,bx=.5,by=fields[active].ratio/2;
  function consider(x,y){
   const d=(x-cx)**2+(y-cy)**2;
   if(d<best&&fits(x,y)){best=d;bx=x;by=y}
  }
  bounds.forEach(([a,b,c],i)=>{
   const t=(a*cx+b*cy-c)/(a*a+b*b);
   consider(cx-t*a,cy-t*b);
   for(let j=0;j<i;j++){
    const [u,v,w]=bounds[j],det=a*v-u*b;
    if(Math.abs(det)>1e-9)consider((c*v-w*b)/det,(a*w-u*c)/det);
   }
  });
  cx=bx;cy=by;
 }
 function moveLens(x,y){
  const m=radius*.5;
  lx=clamp(x,m,width-m);ly=clamp(y,m,height-m);
 }
 function paint(){
  scheduled=0;
  const x=width/2-scale*cx,y=height/2-scale*cy;
  images.forEach((img,i)=>{
   const [a,b,c,d,e,f]=maps[i],w=img.naturalWidth,h=img.naturalHeight;
   img.style.transform='matrix('+[a*scale/w,b*scale/w,c*scale/h,d*scale/h,x+e*scale,y+f*scale]+')';
  });
  inner.style.clipPath=full?'none':'circle('+radius+'px at '+lx+'px '+ly+'px)';
  ring.style.transform='translate3d('+(lx-radius)+'px,'+(ly-radius)+'px,0)';
  ring.classList.toggle('at-edge',ly+radius>height||radius<60||lx<radius*.8||lx>width-radius*.8);
  const readout=+(zoom.toFixed(2))+'×';
  if(id('zoom').textContent!==readout)id('zoom').textContent=readout;
  zoomOut.setAttribute('aria-disabled',String(zoom<=1));
  zoomIn.setAttribute('aria-disabled',String(zoom>=4));
 }
 function queue(){if(!scheduled)scheduled=requestAnimationFrame(paint)}
 function layout(reset=false){
  if(!active)return;
  if(flight)cancelFlight();
  const oldW=width,oldH=height,oldScale=scale;
  width=glass.clientWidth;height=glass.clientHeight;
  if(!width||!height)return;
  const mid=fields[active].ratio/2;
  base=1.003*Math.max(...planes.map(([a,b,c])=>(Math.abs(a)*width+Math.abs(b)*height)/(2*(c-a*.5-b*mid))));
  if(reset){zoom=1;cx=.5;cy=mid}
  scale=base*zoom;
  main.classList.toggle('scrollable',height>innerHeight+2);
  const top=main.querySelector('header').getBoundingClientRect().bottom-glass.getBoundingClientRect().top;
  const low=main.querySelector('.caption').getBoundingClientRect().top-glass.getBoundingClientRect().top;
  const wide=width>780&&height>540&&low>height*.55&&parseFloat(getComputedStyle(main).fontSize)<22;
  radius=Math.round(Math.min(width*.365,wide?height*.289:Math.max(48,(low-top)*.43)));
  ring.style.width=ring.style.height=radius*2+'px';
  const ox=restingX,oy=restingY;
  restingX=width*(wide?.56:.5);
  restingY=wide?height*.437:(top+low)/2;
  if(reset)moveLens(restingX,restingY);
  else if(oldScale&&oldW&&oldH){
   // Keep the same point in the shared plate plane under the moving aperture.
   const u=cx+(lx-oldW/2)/oldScale,v=cy+(ly-oldH/2)/oldScale;
   moveLens(restingX+(lx-ox)*width/oldW,restingY+(ly-oy)*height/oldH);
   if(!full&&zoom>1){
    cx=u-(lx-width/2)/scale;
    cy=v-(ly-height/2)/scale;
   }
  }else moveLens(restingX,restingY);
  constrain();
  glass.classList.toggle('compact-label',radius<112);
  cancelAnimationFrame(scheduled);paint();
 }
 // Only named features have reproducible destinations. Hand positions and
 // optional higher resolution are local to this visit.
 function address(focused=false){
  const url=new URL(location.href);
  url.searchParams.set('field',active);
  if(focused)url.searchParams.set('focus',fields[active].feature);
  else url.searchParams.delete('focus');
  if(lensField){
   if(focused&&hasLens())url.searchParams.set('lens',currentLens());
   else url.searchParams.delete('lens');
  }
  if(url.href!==location.href){
   try{history.replaceState(history.state,'',url)}
   catch{/* Some file readers forbid query changes. Keep the viewer usable. */}
  }
 }
 function explore(){
  if(guided){guided=false;address();tell()}
 }
 function aim(next,x=lx,y=ly,dx=0,dy=0){
  explore();
  const old=scale;
  zoom=clamp(next,1,4);scale=base*zoom;
  cx+=(x-width/2)*(1/old-1/scale)-dx/scale;
  cy+=(y-height/2)*(1/old-1/scale)-dy/scale;
  constrain();queue();
 }
 function tell(){
  const pair=fields[active].names,back=pair[+swap],front=pair[+!swap];
  const names=id('swap').querySelectorAll('strong');
  names[0].textContent=back;names[1].textContent=front;
  ring.querySelector('span').textContent=front;
  main.classList.toggle('full',full);
  const tags=id('swap').querySelectorAll('small');
  tags[0].textContent=full?'Switch':'Outside';
  tags[1].textContent=full?'Shown':'Lens';
  ring.hidden=full;
  outer.setAttribute('aria-hidden',String(full));
  id('expand').setAttribute('aria-pressed',String(full));
  id('expand').setAttribute('aria-label',full?'Return to the lens':'Fill view with '+front);
  id('expand').querySelector('span').textContent=full?'Lens':'Fill view';
  const bands=featureNotes[active].bands;
  const long=i=>pair[i]+' '+bands[i].toLowerCase();
  const description=full?'Showing '+long(+!swap)+'. Switch to '+long(+swap):long(+swap)+' outside, '+long(+!swap)+' inside the lens';
  id('swap').setAttribute('aria-label','Swap telescopes. '+description+'. Hold for a temporary comparison.');
  const help=id('help'),row=document.createElement('span');
  row.className='passbands';
  const label=i=>{
   const b=document.createElement('b');
   const band=bands[i].replace('Visible light','Visible').replace('Visible and near-infrared','Visible + near-IR').replace('Near-infrared','Near-IR');
   b.textContent=pair[i]+' · '+band;
   return b;
  };
  if(!full)row.append(label(+swap),' / ');
  row.append(label(+!swap));
  const hint=guided&&!full&&shortView.matches?clues[active]:full?'Hold the arrows to compare · Pinch to zoom':'Drag the lens · Hold the arrows to compare';
  help.replaceChildren(row,document.createTextNode(hint));
  glass.setAttribute('aria-label',fields[active].title+' telescope view. '+description);
 }
 function mount(){
  outer.replaceChildren(images[+swap]);
  inner.replaceChildren(images[+!swap]);
  inner.hidden=false;tell();queue();
 }
 function requestImage(url,size,alt){
  const img=new Image();img.alt=alt;img.draggable=false;img.decoding='async';
  img.src=url;
  return img.decode().then(()=>{
   if(img.naturalWidth!==size[0]||img.naturalHeight!==size[1])throw Error('Wrong image dimensions');
   img.style.width=img.naturalWidth+'px';img.style.height=img.naturalHeight+'px';
   return img;
  });
 }
 function describe(key){
  const meta=fields[key];
  id('title').textContent=meta.title;
  id('context').textContent=meta.context;
  id('lede').textContent=meta.text;
  glass.setAttribute('aria-label',meta.title+' telescope view');
  for(const k of Object.keys(fields)){
   id(k).setAttribute('aria-pressed',String(key===k));
   id(k+'-credit').hidden=key!==k;
  }
  id('target').querySelector('span').textContent=meta.target;
  document.title=meta.title+' · Telescope · VOID Astra';
 }
 const retry=id('retry');
 let preview=null;
 function unavailable(key){
  const i=preview?.key===key?preview.index:-1;
  retry.hidden=false;
  retry.removeAttribute('aria-disabled');
  main.classList.add('recover');
  if(i<0){
   message('Comparison unavailable.');
   return;
  }
  main.classList.add('single');
  outer.replaceChildren(preview.photo);
  const names=fields[key].names;
  message(names[i]+' only · '+names[1-i]+' unavailable');
 }
 async function select(key,{detail=false,saveField=false,focus}={}){
  const step=++generation,meta=fields[key];
  if(!active){
   // Retry preserves an incoming feature link on the same field.
   if(startField===key&&failed===key)focus=query.get('focus');
   if(preview?.key!==key){
    preview=null;
    main.classList.remove('single');
    outer.replaceChildren();
   }
   if(key!==failed&&key!==pending){
    retry.hidden=true;
    main.classList.remove('recover');
   }
   retry.setAttribute('aria-disabled','true');
  }
  const focusOnArrival=focus===meta.feature;
  pending=null;failed=null;

  if(key===active&&detail===hd){message('');hdButton.setAttribute('aria-disabled',String(hd));return}
  pending=key;
  if(!active){
   describe(key);
   main.classList.add('opening');
  }
  message(detail?'Loading both HD images…':'Opening '+meta.title+'…');
  hdButton.setAttribute('aria-disabled','true');
  try{
   const geometry=layers(key,meta.ratio);
   const pair=await Promise.all((detail?meta.large:meta.src).map(async(url,i)=>{
    if(!active&&preview?.key===key&&preview.index===i)return preview.photo;
    const photo=await requestImage(url,detail?[4000,3483]:meta.sizes[i],meta.alt[i]);
    // A valid plate may finish decoding after the other one has failed.
    if(!active&&step===generation){
     preview={key,index:i,photo};
     if(failed===key)unavailable(key);
    }
    return photo;
   }));
   if(focusOnArrival)await document.fonts?.ready;
   if(step!==generation)return;
   pending=null;
   const fresh=active!==key;
   if(fresh){guided=false;swap=false;full=false;points.clear()}
   active=key;maps=geometry;planes=limits(maps);images=pair;hd=detail;
   if(saveField)address(guided||focusOnArrival);
   const fromRetry=document.activeElement===retry;
   preview=null;retry.hidden=true;
   main.classList.remove('opening','recover','single');
   main.classList.add('ready');
   glass.tabIndex=0;
   glass.setAttribute('aria-describedby','help keys');
   describe(key);
   const restoreFieldFocus=key!=='crab'&&document.activeElement===hdButton;
   hdButton.hidden=key!=='crab';hdButton.setAttribute('aria-disabled',String(hd));
   hdButton.toggleAttribute('data-ready',hd);
   hdButton.innerHTML=hd?'HD ✓':'HD <small>9.7 MB</small>';
   hdButton.setAttribute('aria-label',hd?'HD photographs loaded':'Load both 4,000 pixel photographs, 9.7 MB');
   hdButton.title=hd?'HD photographs loaded':'Load 4,000 px photographs · 9.7 MB';
   controls.hidden=false;
   if(restoreFieldFocus)id(key).focus({preventScroll:true});
   mount();layout(fresh);message(hd?'HD loaded':saveField?meta.title+' opened.':'',1800);
   if(fromRetry)glass.focus({preventScroll:true});
   if(panel.open)introduce();
   if(focusOnArrival)focusFeature(true);
   else if(fresh&&!reduce.matches&&ring.animate){
    animation?.cancel();
    animation=inner.animate([{opacity:.02},{opacity:1}],{duration:500,easing:'cubic-bezier(.19,1,.22,1)'});
   }
  }catch{
   if(step!==generation)return;

   pending=null;failed=key;
   if(panel.open)notesStatus();
   if(!active){unavailable(key);return}
   message(detail?'HD unavailable. Standard images retained. Choose HD to retry.':'Could not open '+meta.title+'. Choose a field to retry.');
   hdButton.setAttribute('aria-disabled',String(hd));
  }
 }
 retry.onclick=()=>{if(!active&&failed)select(failed,{saveField:true})};
 for(const k of Object.keys(fields))id(k).onclick=()=>select(k,{detail:k===active&&hd,saveField:true});
 hdButton.onclick=()=>{if(hdButton.getAttribute('aria-disabled')==='false')select('crab',{detail:true})};
 const flip=id('swap');
 let peek=null,suppressClick=false;
 function exchange(temporary=false){
  swap=!swap;mount();
  if(!temporary&&guided&&hasLens())address(true);
 }
 function endPeek(e){
  if(!peek||e?.pointerId!=null&&peek.id!==e.pointerId)return;
  const old=peek;peek=null;clearTimeout(old.timer);
  if(old.showing){
   suppressClick=true;
   flip.removeAttribute('data-peeking');
   if(active===old.field&&swap!==old.before)exchange(true);
  }
 }
 // A brief press remains a regular button click. A sustained press borrows
 // the same two decoded photographs and leaves the camera and URL alone.
 document.addEventListener('pointerdown',()=>endPeek(),true);
 flip.addEventListener('pointerdown',e=>{
  suppressClick=false;
  if(!e.isPrimary||e.button!==0||pending||points.size)return;
  try{flip.setPointerCapture(e.pointerId)}catch{return}
  peek={id:e.pointerId,before:swap,field:active,showing:false};
  peek.timer=setTimeout(()=>{
   peek.showing=true;flip.setAttribute('data-peeking','');exchange(true);
  },340);
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture'])flip.addEventListener(name,endPeek);
 for(const name of ['pagehide','blur'])window.addEventListener(name,()=>endPeek());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)endPeek()});
 document.addEventListener('keydown',()=>endPeek(),true);
 flip.addEventListener('contextmenu',e=>{if(peek)e.preventDefault()});
 flip.onclick=e=>{
  if(suppressClick&&e.detail){suppressClick=false;return}
  exchange();
 };
 function expand(){
  full=!full;tell();queue();
  if(!reduce.matches&&inner.animate){
   animation?.cancel();
   const r=Math.hypot(Math.max(lx,width-lx),Math.max(ly,height-ly))+1;
   const keyframes=[radius,r].map(size=>({clipPath:'circle('+size+'px at '+lx+'px '+ly+'px)'}));
   animation=inner.animate(full?keyframes:keyframes.reverse(),{duration:450,easing:'cubic-bezier(.22,.72,.18,1)'});
  }
 }
 id('expand').onclick=expand;
 function cancelFlight(){
  if(flight){cancelAnimationFrame(flight);flight=0;explore()}
  animation?.cancel();
 }
 // Keep both plates in one camera. Target coordinates refer to the published
 // reference frame, including the same bright star as the Cliffs field guide.
 function focusFeature(immediate=false){
  // A new explicit Find supersedes a different field that is still decoding.
  if(pending&&pending!==active){
   generation++;pending=null;
   hdButton.setAttribute('aria-disabled',String(hd));
   message('');
  }
  cancelFlight();
  const field=fields[active],u=field.u,v=field.ratio*field.v;
  guided=true;full=false;
  if(immediate===true)swap=hasLens()&&startLens===lensKeys[active][0];
  else if(!hasLens())swap=false;
  mount();
  const x=restingX,y=restingY;
  const a=[cx,cy,zoom,lx,ly],z=hd?2.1:field.z;
  const b=[u-(x-width/2)/(base*z),v-(y-height/2)/(base*z),z,x,y];
  const start=performance.now();
  function tick(now){
   const t=immediate===true||reduce.matches?1:clamp((now-start)/820,0,1),s=t*t*t*(10+t*(-15+6*t));
   [cx,cy,zoom,lx,ly]=a.map((v,i)=>v+(b[i]-v)*s);
   scale=base*zoom;constrain();
   if(t===1)moveLens(width/2+(u-cx)*scale,height/2+(v-cy)*scale);
   cancelAnimationFrame(scheduled);paint();
   flight=t<1?requestAnimationFrame(tick):0;
   if(t===1&&immediate!==true)address(true);
  }
  tick(start);
 }
 id('target').onclick=focusFeature;
 for(const e of ['pointerdown','wheel','keydown','click'])main.addEventListener(e,cancelFlight,true);
 function reset(){address();guided=false;full=false;swap=false;points.clear();mount();layout(true)}
 id('resetView').onclick=reset;
 zoomIn.onclick=()=>{if(zoom<4)aim(zoom*1.35)};
 zoomOut.onclick=()=>{if(zoom>1)aim(zoom/1.35)};
 glass.addEventListener('keydown',e=>{
  if(!active||e.metaKey||e.ctrlKey||e.altKey)return;
  const keys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(Object.hasOwn(keys,e.key)){
   explore();
   const [x,y]=keys[e.key],step=Math.max(12,radius*.16);
   if(e.shiftKey||full)aim(zoom,lx,ly,-step*x,-step*y);
   else{moveLens(lx+step*x,ly+step*y);queue()}
  }else if(['+','='].includes(e.key))aim(zoom*1.2);
  else if(e.key==='-')aim(zoom/1.2);
  else if(e.key===' '){if(!e.repeat)exchange()}
  else if(e.key==='0')reset();
  else if(e.key==='Escape'&&full)expand();
  else return;
  e.preventDefault();
 });
 function local(e){
  const r=glass.getBoundingClientRect();
  return {x:e.clientX-r.left,y:e.clientY-r.top};
 }
 let mode='idle',origin;
 function pair(){
  const [p,q]=points.values();
  return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.max(4,Math.hypot(p.x-q.x,p.y-q.y))};
 }
 glass.onpointerdown=e=>{
  if(!active||e.button!==0||points.size>=2)return;
  if(main.scrollHeight>innerHeight+2&&e.pointerType==='touch'&&local(e).y>main.querySelector('.caption').offsetTop)return;
  explore();
  glass.setPointerCapture(e.pointerId);
  const p=local(e);points.set(e.pointerId,p);
  if(points.size===2){mode='pinch';return}
  origin=p;
  mode=full?'pan':Math.hypot(p.x-lx,p.y-ly)<=radius?'lens':'wait';
 };
 glass.onpointermove=e=>{
  if(!points.has(e.pointerId)||mode==='idle')return;
  const p=local(e),old=points.get(e.pointerId),before=points.size===2?pair():null;
  points.set(e.pointerId,p);
  if(before){
   const now=pair();
   aim(zoom*now.d/before.d,before.x,before.y,now.x-before.x,now.y-before.y);
  }else if(mode==='wait'){
   if(Math.hypot(p.x-origin.x,p.y-origin.y)>4){
    if(zoom>1){mode='pan';aim(zoom,lx,ly,p.x-origin.x,p.y-origin.y)}
    else{mode='lens';moveLens(p.x,p.y);queue()}
   }
  }else if(mode==='pan')aim(zoom,lx,ly,p.x-old.x,p.y-old.y);
  else if(mode==='lens'){moveLens(lx+p.x-old.x,ly+p.y-old.y);queue()}
 };
 function release(e){
  if(!points.has(e.pointerId))return;
  if(e.type==='pointerup'&&mode==='wait'){moveLens(origin.x,origin.y);queue()}
  points.delete(e.pointerId);
  // After a pinch, keep the remaining finger anchored to its last position.
  // Releasing it without moving cannot become a tap.
  mode=points.size===1?'pan':'idle';
 }
 for(const event of ['pointercancel','lostpointercapture','pointerup'])glass.addEventListener(event,release);
 glass.addEventListener('wheel',e=>{
  if(!active||e.metaKey||e.altKey||e.shiftKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  if(!e.ctrlKey&&document.documentElement.scrollHeight>document.documentElement.clientHeight+2)return;
  const p=local(e);e.preventDefault();
  const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
  aim(zoom*Math.exp(-clamp(pixels,-80,80)*.01),p.x,p.y);
 },{passive:false});
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!e.defaultPrevented&&full&&!panel.open)expand();
 });
 const notes=id('notes'),panel=document.createElement('dialog');
 const featureNotes={
  crab:{span:.36,bands:['Visible light','Infrared'],note:'Detail crops · Which view brings out the wisps?',action:'Find the wisps'},
  carina:{span:.135,bands:['Visible and near-infrared','Near-infrared'],note:'Approximate alignment · Compare the star’s spikes.',action:'Find the star'},
  m31:{span:.19,bands:['Optical','Infrared'],note:'Detail crops · Where does M110 stand out?',action:'Find M110'}
 };
 // Use the lens's existing transforms and decoded plates. The two small
 // canvases share a centre and extent in the reference plane.
 function notesStatus(){
  const label=notes.querySelector('.label');
  const other=pending||failed;
  label.textContent=other&&other!==active
   ?(pending?'Loading ':'Unavailable · ')+fields[other].title
   :'Telescope / Image notes';
 }
 function introduce(){
  const key=active||pending||failed;
  const article=id(({crab:'m1',carina:'ngc3324',m31:'andromeda'})[key]);
  const intro=id('field-intro'),field=fields[active],data=featureNotes[active];
  if(!article)return;
  id('notesTitle').textContent=fields[key].title;
  notesStatus();
  // Reuse the original story link immediately after Find. Other records
  // retain their own link after the credits, as in the static edition.
  const story=article.querySelector('.story');
  if(intro.nextElementSibling!==article){
   const previous=document.activeElement;
   const prior=intro.nextElementSibling?.querySelector('.story');
   if(prior)prior.parentNode.append(prior);
   intro.after(article);
   article.querySelector('h3').after(story);
   if(prior&&prior===previous)story.focus({preventScroll:true});
   else if(article.contains(previous))previous.focus({preventScroll:true});
  }
  if(!field)return;
  intro.querySelectorAll('figure').forEach((figure,i)=>{
   const canvas=figure.querySelector('canvas'),ctx=canvas.getContext('2d');
   const [a,b,c,d,e,f]=maps[i],source=images[i],s=canvas.width/data.span;
   const w=source.naturalWidth,h=source.naturalHeight;
   if(ctx){
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(a*s/w,b*s/w,c*s/h,d*s/h,canvas.width/2+(e-field.u)*s,canvas.height/2+(f-field.ratio*field.v)*s);
    ctx.drawImage(source,0,0);
   }else canvas.hidden=true;
   figure.querySelector('strong').textContent=field.names[i];
   figure.querySelector('span').textContent=data.bands[i];
  });
  id('crop-note').textContent=data.note;
  const link=id('visit-feature');
  link.querySelector('span').textContent=data.action;
  link.href='telescope.html?field='+active+'&focus='+field.feature;
  if(hasLens())link.href+='&lens='+currentLens();
  if(returnView)link.href+='&story='+returnView;
  intro.hidden=false;
 }
 const fragment=document.getElementById(location.hash.slice(1));
 if(typeof panel.showModal==='function'&&!(fragment&&notes.contains(fragment))){
  panel.setAttribute('aria-labelledby','notesTitle');
  document.body.append(panel);
  id('details').setAttribute('aria-haspopup','dialog');
  id('details').onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();// Bring the selected field's provenance to the top, preserving access to all records.
   introduce();
   panel.append(notes);panel.showModal();panel.scrollTop=0;
  };
  id('back').onclick=e=>{if(panel.open){e.preventDefault();panel.close()}};
  id('visit-feature').onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!panel.open)return;
   e.preventDefault();
   panel.close();
   glass.focus({preventScroll:true});focusFeature();
  };
  panel.onclose=()=>{
   if(!panel.open&&document.activeElement===document.body)id('details').focus({preventScroll:true});
  };
  panel.append(notes);
 }
 if(!('decode' in Image.prototype)||!CSS.supports('clip-path','circle(20px at 10px 10px)')){
  main.classList.add('still');
  outer.querySelector('source')?.remove();
  return;
 }
 nav.hidden=false;
 id('directions').hidden=false;
 id('keys').hidden=false;
 let layoutPending=0;
 const resize=typeof ResizeObserver==='function'?new ResizeObserver(()=>{
  // Keep writes out of the resize delivery cycle, especially during a font swap.
  if(!layoutPending)layoutPending=requestAnimationFrame(()=>{
   layoutPending=0;
   layout();
  });
 }):null;
 resize?.observe(glass);
 // A root font change can move the caption even when the viewport is unchanged.
 const em=document.createElement('i');
 em.setAttribute('aria-hidden','true');
 em.style.cssText='position:absolute;visibility:hidden;width:1rem;height:1rem;pointer-events:none';
 main.append(em);resize?.observe(em);
 document.fonts?.ready.then(()=>layout());
 window.addEventListener('resize',()=>layout());
 const query=new URLSearchParams(location.search);
 const startField=query.get('field');
 // The selected record opens in the lens. A story restores only a named
 // photograph, Cliffs divider or M31 survey view, never an arbitrary URL.
 const one=k=>query.getAll(k).length===1?query.get(k):null;
 const source=one('story');
 const crabView=['hubble','webb','hubble-detail','webb-detail'].includes(source);
 const cliffsView=source==='cliffs'||/^star-(?:0|[1-9]\d?|100)$/.test(source);
 const surveyView=/^m31\.(0|[1-9]\d?|100)\.([12])\.(core|m32|m110)\.([01])\.(sky|scene|read|cinema|stars|article|film(?:2[4-9]\d|3[01]\d)[01])$/.exec(source);
 const survey=surveyView&&(surveyView[2]==='2'||surveyView[3]==='core');
 const returnView=crabView||cliffsView||survey?source:null;
 const storyField=crabView?'crab':cliffsView?'carina':survey?'m31':null;
 const lensKeys={crab:['hubble','webb'],carina:['roman','webb'],m31:['ps1','wise']};
 const entry=one('field');
 const startLens=Object.hasOwn(lensKeys,entry)&&one('focus')===fields[entry].feature&&lensKeys[entry].includes(one('lens'))?one('lens'):null;
 const lensField=storyField||(startLens?entry:null);
 const hasLens=()=>active===lensField;
 const currentLens=()=>lensKeys[active][+!swap];
 if(returnView){
  const back=main.querySelector('header .brand');
  if(crabView){
   const name=source.startsWith('webb')?'Webb':'Hubble';
   const label=name+(source.endsWith('-detail')?' close-up':' full field');
   const record=id('m1').querySelector('.story');
   back.href=record.href='crab.html#'+source;
   back.setAttribute('aria-label','Crab story · Return to '+label);
   back.querySelector('img').replaceWith('Crab story');
   record.textContent='Return to '+label+' →';
  }else if(surveyView){
   const [,split,zoom,target,marks,origin]=surveyView;
   const origins={sky:'',scene:'?from=first-light',read:'?from=reader',cinema:'?from=encore',article:'?from=question',stars:'?from=question&trail=stars'};
   const from=origin.startsWith('film')?'?from=first-light&tick='+origin.slice(4,7)+'&mute='+origin[7]:origins[origin];
   const hash='#split='+split+'&zoom='+zoom+(target==='core'?'':'&target='+target)+(marks==='1'?'&marks=1':'');
   const name=target==='core'?'Andromeda':target.toUpperCase();
   const label=split==='100'?'infrared':split==='0'?'optical':split+'% infrared and '+(100-Number(split))+'% optical';
   const record=id('andromeda').querySelector('.story');
   back.href=record.href='andromeda.html'+from+hash;
   back.setAttribute('aria-label','Survey · Return to '+name+' · '+label);
   back.querySelector('img').replaceWith('Survey');
   record.textContent='Return to '+name+' survey →';
  }else{
   const wide=source==='cliffs',n=Number(source.slice(5));
   const label=wide?'Webb wide view':n===0?'Webb close-up':n===100?'Roman close-up':n+'% Roman and '+(100-n)+'% Webb';
   back.href=wide?'cliffs.html':'cliffs.html?from=telescope#'+source;
   back.setAttribute('aria-label','Cliffs · Return to '+label);
   back.querySelector('img').replaceWith('Cliffs');
   const original=id('ngc3324').querySelector('.story');
   const link=document.createElement('a');
   link.className='story';
   link.setAttribute('href',back.getAttribute('href'));
   original.classList.remove('story');
   link.textContent='Return to '+(wide?'the Cliffs':n===0?'Webb’s star':n===100?'Roman’s star':'your split')+' →';
   original.before(link);
  }
 }
 select(Object.hasOwn(fields,startField)?startField:'crab',{focus:query.get('focus')});
})();
