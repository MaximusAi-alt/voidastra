'use strict';
(()=>{
 const id=n=>document.getElementById(n);
 const gallery=id('voyage'),view=id('view'),sky=id('sky'),range=id('depth');
 // A local fragment carries only the view and a known origin. Keep ordinary
 // Hubble links shareable after arrival, including reload and drawer history.
 function surveyReturn(){
  const arrival=/^#(island&)?survey=([a-z0-9.]{1,40})$/.exec(location.hash);
  const state=arrival?arrival[2]:history.state?.surveyReturn;
  if(typeof state!=='string'||state.length>40)return '';
  const values=/^(0|[1-9]\d?|100)\.([12])\.(core|m32|m110)\.([01])\.(sky|scene|read|cinema|stars|article|film(?:2[4-9]\d|3[01]\d)[01])$/.exec(state);
  if(!values)return '';
  const [,split,zoom,target,marks,source]=values;
  if((zoom==='1'&&target!=='core')||(arrival&&Boolean(arrival[1])!==(target==='m32')))return '';
  if(arrival){
   const clean=location.href.split('#')[0]+(target==='m32'?'#island':'');
   try{history.replaceState({...history.state,surveyReturn:state},'',clean)}catch{}
  }
  const origins={sky:'',scene:'?from=first-light',read:'?from=reader',cinema:'?from=encore',article:'?from=question',stars:'?from=question&trail=stars'};
  const from=source.startsWith('film')?'?from=first-light&tick='+source.slice(4,7)+'&mute='+source[7]:origins[source];
  const hash='#split='+split+'&zoom='+zoom+(target==='core'?'':'&target='+target)+(marks==='1'?'&marks=1':'');
  const href='andromeda.html'+from+hash;
  const name=target==='core'?'Andromeda':target.toUpperCase();
  const view=split==='100'?'infrared':split==='0'?'optical':split+'% infrared, '+(100-Number(split))+'% optical';
  const label='Return to your '+name+' comparison · '+view+(marks==='1'?' · markers on':'');
  const foot=document.querySelector('footer a[href="andromeda.html"]');
  for(const link of [gallery.querySelector('.survey'),foot]){
   if(!link)continue;
   link.href=href;link.setAttribute('aria-label',link.textContent.trim()+' · '+label);
   link.title=label;
  }
  return href;
 }
 const comparison=surveyReturn();
 function updateReturn(){
  gallery.querySelector('.survey').href=comparison||(slug==='island'?'andromeda.html#split=100&zoom=2&target=m32':'andromeda.html');
 }
 const ctx=sky.getContext('2d',{alpha:false}),photo=id('vista');
 if(!ctx||!window.ResizeObserver)return;
 function colourKey(){
  const drawer=id('palette'),trigger=document.querySelector('.about'),close=id('dismiss');
  if(typeof drawer.showModal!=='function')return;
  const original=id('colour-key'),content=drawer.querySelector('.content');
  const record=drawer.querySelector('.record-link');
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-expanded','false');
  let inHistory=false,follow=false;
  function open(restored=false){
   if(drawer.open)return;
   content.append(original);drawer.showModal();
   close.focus({preventScroll:true});
   drawer.scrollTop=0;trigger.setAttribute('aria-expanded','true');
   if(restored){inHistory=true;return}
   try{history.pushState({...history.state,colourKey:true},'');inHistory=true}catch{inHistory=false}
  }
  function finish(){
   inHistory=false;
   id('colours').append(original);
   if(drawer.open)drawer.close();
   trigger.setAttribute('aria-expanded','false');
   if(follow){
    follow=false;id('record').open=true;
    id('record').querySelector('summary').focus({preventScroll:true});id('record').scrollIntoView();
   }else trigger.focus({preventScroll:true});
  }
  function dismiss(){
   if(inHistory&&history.state?.colourKey)history.back();
   else finish();
  }
  trigger.onclick=e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
   e.preventDefault();
   if(end!==null)move(zoom);
   open();
  };
  close.onclick=dismiss;
  drawer.oncancel=e=>{e.preventDefault();dismiss()};
  drawer.onclick=e=>{if(e.target===drawer){
   const r=drawer.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
  }};
  record.onclick=e=>{e.preventDefault();follow=true;dismiss()};
  addEventListener('popstate',()=>{
   if(history.state?.colourKey)open(true);
   else if(drawer.open)finish();
  });
  if(history.state?.colourKey)open(true);
 }
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const map=gallery.querySelector('.locator'),locator=map.querySelector('.finder');
 const overview=map.querySelector('img');
 let baseImage=null;
 const tabs=Array.from(id('routes').querySelectorAll('button'));
 const action=id('travel'),actionText=action.querySelector('span'),pin=id('pin');
 const W=42208,H=9870,edge=256,span=3*edge;
 // Coordinates are pixels of the published heic2501a mosaic, measured from its
 // upper left. They identify crops, not stellar positions or survey coordinates.
 const stops={
  blue:{name:'Blue stars',x:25728,y:2432,
   wide:['Where’s the blue?','Along the outer disc, blue patches stand out against the golden glow.'],
   field:['A patch of blue','Find the blue knots. Zoom in to pick out a bright point with fine spikes.'],
   scene:'Faint blue knots and individual bright points trace the outer part of Andromeda’s disc.',
   close:['Between the stars','Look past the bright point. Even the gaps are crowded with blue and gold.'],
   alt:'A blue star field with a bright spiked point surrounded by a multitude of small blue and gold lights.'},
  dust:{name:'Dust lane',x:8832,y:5248,
   wide:['A gap in the stars?','Follow the dark ribbon through Andromeda. Dust hides stars behind it.'],
   field:['A lane of dust','Trace the dark streak. Dust blocks some of the starlight behind it.'],
   scene:'A ragged dark lane cuts through the mottled light of Andromeda’s disc.',
   close:['A veil of dust','Look for points of light among the dark patches. The dust forms an uneven veil.'],
   alt:'Dark streaks crossing a dense field of gold and blue stars in the Andromeda galaxy.'},
  island:{name:'M32',x:11136,y:2432,
   mosaic:['A second galaxy','The little golden oval above and left of Andromeda’s bright centre is M32.'],
   wide:['A smaller galaxy','M32 is a companion of Andromeda. Zoom in to see what makes its golden glow.'],
   field:['Inside the golden oval','That glow is M32, a galaxy in its own right. Zoom in to see the stars at its edge.'],
   scene:'A golden glow from the companion galaxy M32 shines against a field of much fainter stars.',
   close:['The edge of M32','Look from left to right. Points of light merge into a soft golden glow.'],
   alt:'The points of light around M32 become a golden glow that brightens towards the right.'}
 };
 let transfer=null,rightMargin=.25;
 let slug='blue',zoom=0,w=0,h=0,scaleMin=1,scaleMax=1,startZoom=0,frame=0,end=null,mark='',active=false;
 const limit=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const ease=x=>x*x*(3-2*x);
 const layers=new Map(),inflight=new Map(),failed=new Set();
 // Each level is nine unmodified 256 px tiles from one ESA/Hubble zoom level.
 // Build it offscreen and promote it only when all nine have decoded.
 function getLevel(key,tier){
  const k=key+tier;
  if(layers.has(k)||inflight.has(k)||failed.has(k))return;
  const {x,y}=stops[key],unit=2**(8-tier),block=edge*unit;
  const col=Math.floor(x/block)-1,row=Math.floor(y/block)-1;
  const jobs=Array.from({length:9},(_,i)=>new Promise((resolve,reject)=>{
   const im=new Image();
   im.onload=()=>im.naturalWidth===edge&&im.naturalHeight===edge?resolve(im):reject();
   im.onerror=reject;
   im.src='andromeda/'+tier+'-'+(col+i%3)+'-'+(row+Math.floor(i/3))+'.jpg';
  }));
  inflight.set(k,Promise.all(jobs).then(pics=>{
   const plane=document.createElement('canvas');plane.width=plane.height=span;
   const c=plane.getContext('2d',{alpha:false});
   pics.forEach((pic,i)=>c.drawImage(pic,(i%3)*edge,Math.floor(i/3)*edge));
   // Feather only the outer border against the coarser view of these same pixels.
   const inset=24;
   const patch=document.createElement('canvas');patch.width=patch.height=span;
   const blend=patch.getContext('2d');
   blend.drawImage(plane,0,0);blend.globalCompositeOperation='destination-in';
   for(const dir of [[span,0],[0,span]]){
    const alpha=blend.createLinearGradient(0,0,...dir);
    alpha.addColorStop(0,'transparent');alpha.addColorStop(inset/span,'black');
    alpha.addColorStop(1-inset/span,'black');alpha.addColorStop(1,'transparent');
    blend.fillStyle=alpha;blend.fillRect(0,0,span,span);
   }
   layers.set(k,{plane:patch,x:col*block,y:row*block,side:span*unit});
  }).catch(()=>failed.add(k)).finally(()=>{inflight.delete(k);if(key===slug)paint()}));
 }
 function request(z){
  if(z>.44)getLevel(slug,6);
  if(z>.59)getLevel(slug,7);
  if(z>.77)getLevel(slug,8);
 }
 // Target and viewport use the same pixel coordinates as the camera.
 // The dot marks a chosen crop, not the centre of the current viewport.
 const destination=map.querySelector('i'),caption=id('readout'),phase=document.createElement('span');
 map.append(destination);
 const factor=document.createElement('b');
 caption.append(factor,phase);
 const mast=map.parentElement,header=gallery.querySelector('header');
 const sideways=matchMedia('(orientation:landscape) and (max-height:540px)');
 function placeMap(){
  if(sideways.matches)header.querySelector('.home').after(map);
  else mast.append(map);
 }
 placeMap();sideways.addEventListener?.('change',placeMap);
 function positionCaption(item,name){
  if(name==='Moving')return ['Travelling to '+item.name,'The view pulls back across the mosaic, then moves in on the new region.','Crossing the Andromeda mosaic towards '+item.name+'.'];
  if(name==='Mosaic')return [...(item.mosaic||item.wide),photo.alt+' Selected region: '+item.name+'.'];
  if(name==='Wide')return [...item.wide,'Wider view of the disc of Andromeda, towards '+item.name+'.'];
  if(name==='Field')return [...item.field,item.scene];
  if(name==='Preview')return ['A closer look at '+item.name,'This enlarged view uses the wider image until the detail arrives.','Enlarged preview of '+item.name+' from the wider mosaic.'];
  return [...item.close,item.alt];
 }
 function updateText(){
  if(gallery.dataset.stop!==slug)gallery.dataset.stop=slug;
  const detail=transfer?'field':zoom>.78?'deep':zoom<.45?'overview':'field';
  if(gallery.dataset.depth!==detail)gallery.dataset.depth=detail;
  const item=stops[slug];
  const name=transfer?'Moving':zoom===0?'Mosaic':zoom<.45?'Wide':zoom<=.78?'Field':+sky.dataset.resolution<7?'Preview':'Detail';
  const key=slug+name;
  const label=transfer?'Zoom in':end!==null?'Pause':zoom>.97?'Pull back':'Zoom in';
  if(actionText.textContent!==label)actionText.textContent=label;
  view.classList.toggle('deep',zoom>.97);
  if(mark===key)return;
  mark=key;
  const [title,description,alt]=positionCaption(item,name);
  phase.textContent=name;
  destination.style.left=100*item.x/W+'%';destination.style.top=100*item.y/H+'%';
  id('question').textContent=title;
  id('answer').textContent=description;
  sky.setAttribute('aria-label',alt);
  for(const t of tabs)t.setAttribute('aria-pressed',String(t.dataset.stop===slug));
 }
 function camera(){
  const item=stops[transfer?.outbound||slug],s=scaleMin*Math.pow(scaleMax/scaleMin,zoom);
  const wide=1-ease(limit(zoom/Math.max(.01,startZoom)));
  const detail=ease(limit((zoom-startZoom)/(.66-startZoom)));
  const x=17400+(W/2-17400)*wide+(item.x-17400)*detail;
  const y=4960+(H/2-4960)*wide+(item.y-4960)*detail;
  // Halfway into a tall frame, the galaxy centre and the chosen crop can no
  // longer fit together. Ease the camera towards the crop before it leaves.
  const centre=(v,goal,extent,window,inset)=>{
   if(window>=extent)return extent/2;
   const d=(v-goal)/window,inner=.5-inset-.07;
   if(Math.abs(d)>inner){
    const t=limit((Math.abs(d)-inner)/.14);
    v=goal+Math.sign(d)*window*(inner+.07*t*(2-t));
   }
   return limit(v,window/2,extent-window/2);
  };
  const cx=centre(x,item.x,W,w/s,x<item.x?rightMargin:.14),cy=centre(y,item.y,H,h/s,.2);
  return {s,left:cx-w/(2*s),top:cy-h/(2*s),width:w/s,height:h/s};
 }
 function paint(){
  if(!active||!w||!h)return;
  if(!transfer)request(zoom);
  const {s,left,top,width,height}=camera(),target=stops[slug];
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  const draw=(image,x,y,iw,ih)=>ctx.drawImage(image,(x-left)*s,(y-top)*s,iw*s,ih*s);
  draw(baseImage,0,0,W,H);
  let detail=0;
  for(const tier of [6,7,8]){
   const tile=layers.get((transfer?.outbound||slug)+tier);
   if(!tile)continue;
   const start=tier===6?.47:tier===7?.635:.775;
   if(zoom<=start)continue;
   ctx.globalAlpha=ease(limit((zoom-start)/.13));
   draw(tile.plane,tile.x,tile.y,tile.side,tile.side);ctx.globalAlpha=1;detail=tier;
  }
  sky.dataset.resolution=String(detail);
  const px=(target.x-left)/width,py=(target.y-top)/height;
  pin.hidden=zoom>.69||px<.07||px>.93||py<.1||py>.9;
  if(!pin.hidden){pin.style.left=px*100+'%';pin.style.top=py*100+'%'}
  const xp=limit(left/W),yp=limit(top/H);
  Object.assign(locator.style,{left:100*xp+'%',top:100*yp+'%',width:100*(limit((left+width)/W)-xp)+'%',height:100*(limit((top+height)/H)-yp)+'%'});
  const number=Number((s/scaleMin).toFixed(1));
  range.value=String(Math.round(zoom*1000));
  range.style.setProperty('--progress',100*zoom+'%');
  range.setAttribute('aria-valuetext',number+' times the whole mosaic · '+target.name);
  const scale=number+'×';if(factor.textContent!==scale)factor.textContent=scale;
  const key=transfer?'':zoom>.84?slug+8:zoom>.7?slug+7:zoom>.55?slug+6:'';
  id('retry').hidden=!failed.has(key);
  id('loading').hidden=!inflight.has(key);
  if(!id('loading').hidden&&id('loading').textContent!=='Loading detail…')id('loading').textContent='Loading detail…';
  if(zoom>.84&&failed.has(key)){
   updateText();mark='error';
   id('answer').textContent='The finest detail didn’t load. Retry, pull back or read the three close-ups below.';
  }else updateText();
 }
 function size(){
  const bounds=view.getBoundingClientRect(),density=Math.min(2,devicePixelRatio||1,2200/Math.max(bounds.width,bounds.height,1));
  rightMargin=limit(88/Math.max(1,bounds.width),.14,.32);
  w=Math.max(1,Math.round(bounds.width*density));h=Math.max(1,Math.round(bounds.height*density));
  if(sky.width!==w)sky.width=w;
  if(sky.height!==h)sky.height=h;
  scaleMin=Math.min(w/W,h/H);scaleMax=Math.max(w,h)/(span-54);
  startZoom=limit(Math.log(Math.max(.96*h/H,scaleMin)/scaleMin)/Math.log(scaleMax/scaleMin),.02,.38);
 }
 function save(){
  const hash='#'+slug+'&z='+Math.round(zoom*1000);
  try{history.replaceState(history.state,'',location.href.split('#')[0]+hash)}catch{}
  updateReturn();
 }
 function cancel(){cancelAnimationFrame(frame);end=null;transfer=null}
 function move(to){
  cancel();zoom=limit(to);paint();save();
 }
 function run(to){
  if(end!==null){move(zoom);return}
  if(motion.matches||Math.abs(zoom-to)<.015){move(to);return}
  const from=zoom,begin=performance.now(),duration=560+2250*Math.abs(to-from);
  end=to;request(Math.max(to,zoom));updateText();
  const step=now=>{
   const t=limit((now-begin)/duration);
   zoom=from+(to-from)*ease(t);
   if(t>=1||Math.abs(to-zoom)<.0005){move(to);return}
   paint();frame=requestAnimationFrame(step);
  };
  frame=requestAnimationFrame(step);
 }
 function dive(){
  if(transfer)move(.58);
  run(zoom>.97?startZoom:1);
 }
 function pick(to){
  const old=transfer?.outbound||slug,at=zoom;
  cancel();slug=to;
  if(motion.matches||old===to){move(old===to&&at>=.45?at:.58);return}
  // Both paths share a single, exact wide view. Pull back through the old
  // pixels, then move into the new field. The requested target can interrupt.
  const wide=0;
  const down=at-wide<.01?0:220+1060*(at-wide);
  const up=420+1000*(.58-wide),begin=performance.now();
  transfer={outbound:old};end=.58;request(.58);updateText();
  const step=now=>{
   const dt=Math.max(0,now-begin);
   if(dt>=down+up){move(.58);return}
   if(dt<down)zoom=at-(at-wide)*ease(dt/down);
   else{transfer.outbound=null;zoom=wide+(.58-wide)*ease((dt-down)/up)}
   paint();frame=requestAnimationFrame(step);
  };
  frame=requestAnimationFrame(step);
 }
 function restore(){
  const [name,...args]=location.hash.slice(1).split('&');
  if(Object.hasOwn(stops,name)&&!args.length)gallery.scrollIntoView();
  if(!Object.hasOwn(stops,name)&&name&&active)return;
  cancel();
  slug=Object.hasOwn(stops,name)?name:'blue';
  const input=new URLSearchParams(args.join('&')).get('z');
  zoom=/^(?:\d{1,3}|1000)$/.test(input)?Number(input)/1000:Object.hasOwn(stops,name)?.58:startZoom;
  updateReturn();
  paint();
 }
 function enableImmersion(){
  const button=id('immerse');
  const hiddenParts=[gallery.querySelector('header'),gallery.querySelector('.mast'),...document.querySelectorAll('main>section:not(#voyage),footer')];
  let y=0;
  function expand(on){
   if(on)y=scrollY;
   for(const el of hiddenParts)el.hidden=on;
   document.body.classList.toggle('expanded',on);
   const text=on?'Exit expanded image':'Expand image';
   button.title=text;
   button.setAttribute('aria-label',text);
   button.setAttribute('aria-pressed',String(on));
   button.querySelector('path').setAttribute('d',on?'M6 6l12 12M6 18L18 6':'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5');
   if(end!==null)cancel();
   size();paint();scrollTo(0,on?0:y);
   button.focus({preventScroll:true});
  }
  button.hidden=false;
  button.onclick=()=>expand(!document.body.classList.contains('expanded'));
  document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&document.body.classList.contains('expanded'))expand(false);
  });
  window.addEventListener('hashchange',()=>{
   if(document.body.classList.contains('expanded'))expand(false);
  });
 }
 function start(){
  // The thumbnail and publication photo are versions of the same complete
  // mosaic. Keep camera and interaction state intact when the latter arrives.
  const large=photo.naturalWidth===4000&&photo.naturalHeight===935;
  const small=overview.naturalWidth===1280&&overview.naturalHeight===299;
  if(!large&&!small)return;
  map.hidden=!small;
  baseImage=large?photo:overview;
  sky.dataset.base=String(baseImage.naturalWidth);
  if(active){paint();return}
  gallery.classList.add('ready');
  id('console').hidden=sky.hidden=id('readout').hidden=false;
  id('simple').hidden=true;
  size();restore();active=true;paint();
  new ResizeObserver(()=>{
   const wide=Math.abs(zoom-startZoom)<.001;
   size();if(wide&&end===null)zoom=startZoom;paint();
  }).observe(view);
  action.onclick=dive;
  id('all').onclick=()=>{if(transfer?.outbound)slug=transfer.outbound;cancel();run(0)};
  // Scrubbing can produce hundreds of input events. Write history on settlement.
  let idle;
  range.oninput=()=>{
   cancel();zoom=limit(range.valueAsNumber/1000);paint();
   clearTimeout(idle);idle=setTimeout(save,140);
  };
  range.onchange=()=>{clearTimeout(idle);save()};
  range.addEventListener('pointerdown',()=>{if(end!==null)move(zoom)});
  range.addEventListener('keydown',e=>{
   if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&!e.altKey&&!e.metaKey&&!e.ctrlKey){
    e.preventDefault();move(zoom+(['ArrowRight','ArrowUp'].includes(e.key)?.035:-.035));
   }
  });
  for(const tab of tabs)tab.onclick=()=>pick(tab.dataset.stop);
  for(const link of document.querySelectorAll('.jump')){
   link.href='#'+link.parentElement.dataset.go+'&z=1000';
   link.onclick=e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();slug=link.parentElement.dataset.go;move(1);
    gallery.scrollIntoView();action.focus({preventScroll:true});
   };
  }
  id('retry').onclick=()=>{
   failed.delete(slug+6);failed.delete(slug+7);failed.delete(slug+8);mark='';paint();action.focus({preventScroll:true});
  };
  enableImmersion();colourKey();
  let gesture=null,suppressUntil=0;
  const distance=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
  sky.addEventListener('touchstart',e=>{
   if(e.touches.length!==2)return;
   const length=distance(e);
   if(length<12)return;
   cancel();gesture={length,at:zoom};suppressUntil=performance.now()+750;
  },{passive:true});
  sky.addEventListener('touchmove',e=>{
   if(e.touches.length!==2||!gesture)return;
   if(e.cancelable)e.preventDefault();
   const change=Math.log(distance(e)/gesture.length)/Math.log(scaleMax/scaleMin);
   zoom=limit(gesture.at+change);paint();
  },{passive:false});
  function endGesture(){
   if(!gesture)return;
   gesture=null;save();suppressUntil=performance.now()+400;
  }
  sky.addEventListener('touchend',endGesture);
  sky.addEventListener('touchcancel',endGesture);
  sky.onclick=()=>{if(performance.now()>suppressUntil)dive()};
  window.addEventListener('hashchange',restore);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&end!==null)move(zoom)});
  motion.addEventListener?.('change',()=>{if(motion.matches&&end!==null)move(end)});
 }
 for(const layer of [overview,photo]){
  if(!layer.complete)layer.addEventListener('load',start,{once:true});
 }
 start();
})();
