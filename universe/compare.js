'use strict';
(()=>{
 const $=id=>document.getElementById(id),all=JSON.parse($('worlds').textContent);
 if(!window.renderDisc||!$('about').showModal)return;
 const worlds=new Map(all.map(w=>[w.id,w]));
 const presets=[
   ['ganymede','mercury','A moon wider than a planet'],
   ['earth','jupiter','Eleven Earths across'],
   ['moon','europa','Two moons, two skies'],
   ['venus','earth','Earth’s near twin'],
   ['titan','mercury','Saturn’s giant moon'],
   ['neptune','triton','The ice giant and its moon']
 ];
 const suggestions={moon:'europa',mercury:'ganymede',mars:'earth',saturn:'jupiter',jupiter:'earth',uranus:'neptune',europa:'moon',io:'moon',callisto:'mercury',phobos:'deimos',deimos:'phobos',triton:'neptune'};
 const narrow=matchMedia('(prefers-reduced-motion: reduce)');
 const fmt=(n,p=0)=>n.toLocaleString('en-GB',{maximumFractionDigits:p});
 const name=w=>w.id==='moon'?'the Moon':w.name;
 const width=w=>fmt(w.r*2,w.r<50?1:0)+' km';
 const stage=$('stage'),discs=[$('da'),$('db')];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 let pair=[],index=0,align=0,animation=0,origin,notice,drag=null;
 const plane=$('plane');
 function diameterNote(little,measure,split){
   const n=little.id==='moon'?'lunar':little.name;
   const gap=2*Math.abs(pair[0].r-pair[1].r);
   return measure?'Each outline is one '+n+' diameter.':(split?'Split view · diameters differ by ≈ ':'Difference in diameter · about ')+fmt(gap,gap<50?1:0)+' km';
 }
 function layout(){
   const W=plane.clientWidth,H=plane.clientHeight;if(!W||!H)return;
   const largest=Math.max(...pair.map(w=>w.r)),ratios=pair.map(w=>w.r/largest);
   const t=align/100,wide=W>H*1.32,slant=wide?0:W>H*.91?.48:.95;
   const vx=Math.cos(slant),vy=Math.sin(slant),gap=clamp(Math.min(W,H)*.075,14,36);
   const availW=W-8,availH=H-8;
   // The minimum footprint reserves a 44 px pointer area for a tiny marker.
   // Only r determines diameter. It stays proportional even below one pixel.
   const bounds=(d,f)=>{
     const r=ratios.map(n=>d*n/2),distance=(r[0]+r[1]+gap)*(1-f);
     const dx=distance*vx,dy=distance*vy;
     const a=Math.max(22,r[0]),b=Math.max(22,r[1]);
     const left=Math.min(-a,dx-b),top=Math.min(-a,dy-b);
     const right=Math.max(a,dx+b),bottom=Math.max(a,dy+b);
     return {r,dx,dy,left,top,width:right-left,height:bottom-top};
   };
   let lo=0,hi=Math.min(availW,availH);
   for(let k=0;k<17;k++){const test=(lo+hi)/2,b=bounds(test,t);if(b.height>availH||b.width>availW)hi=test;else lo=test}
   const box=bounds(lo,t),x=(W-box.width)/2-box.left,y=(H-box.height)/2-box.top;
   const small=ratios[0]<ratios[1]?0:1;
   const mark=box.r[small]*2<12;
   stage.classList.toggle('over',t>.02);
   const ruler=$('ruler'),factor=1/ratios[small];
   // The final part of the slide uncovers both surfaces without rescaling.
   const split=factor<1.2, reveal=split?clamp((t-.65)/.35,0,1):0;
   const count=Math.min(15,Math.floor((factor+1)/2));
   const measure=t>.995&&!mark&&factor>=2.8&&factor<30;
   ruler.style.opacity=measure?'1':'0';
   if(measure){
     const key=pair.map(w=>w.id).join('-');
     if(ruler.dataset.pair!==key){
       ruler.replaceChildren();ruler.dataset.pair=key;
       for(let j=-count;j<=count;j++){
         if(!j)continue;
         const ring=document.createElement('i');
         ring.style.width=(100/factor)+'%';ring.style.left=(50+100*j/factor)+'%';
         ruler.append(ring);
       }
     }
     ruler.style.width=ruler.style.height=lo+'px';
     ruler.style.left=(x+(1-small)*box.dx-lo/2)+'px';
     ruler.style.top=(y+(1-small)*box.dy-lo/2)+'px';
   }
   discs.forEach((el,i)=>{
     const X=x+i*box.dx,Y=y+i*box.dy,D=2*box.r[i];
     el.style.width=D+'px';el.style.height=D+'px';el.style.left=(X-D/2)+'px';el.style.top=(Y-D/2)+'px';el.style.zIndex=i===small?'2':'1';
     el.dataset.diameter=D;
     const crop='calc('+(50*reveal)+'% + '+(.5*reveal)+'px)';
     // Fade the halo so the join ends at the rims, without clipping a rectangle.
     if(reveal){
       const glow=1-reveal;
       el.style.boxShadow='0 0 32px rgb(138 157 176 / '+(.13*glow)+'),0 0 65px rgb(152 179 222 / '+(.06*glow)+')';
       el.style.clipPath=i?'inset(-80px -80px -80px '+crop+')':'inset(-80px '+crop+' -80px -80px)';
     }else if(el.style.clipPath){
       el.style.clipPath='';el.style.boxShadow='';
     }
     if(i===small){
       $('locator').hidden=!mark;
       $('locator').style.left=X+'px';$('locator').style.top=Y+'px';
       $('locator').style.borderColor=i?'var(--blue)':'var(--gold)';
       $('small').hidden=!mark;
       if(mark){
         const text=D<1?pair[i].name+' is under 1 px wide. Drag the marker.':'Drag the dashed marker to move '+name(pair[i])+'.';
         if($('small').textContent!==text)$('small').textContent=text;
       }
     }
   });
   if(t===1&&!mark){
     $('small').hidden=false;
     $('small').textContent=diameterNote(pair[small],measure,split);
   }
   if($('small').hidden)stage.removeAttribute('aria-describedby');
   else if(!stage.hasAttribute('aria-describedby'))stage.setAttribute('aria-describedby','small');
   $('align').style.setProperty('--value',align+'%');
   $('align').value=align;
   $('align').setAttribute('aria-valuetext',align===0?'Separated':align===100?(split?'Centres aligned. Left half of '+name(pair[0])+', right half of '+name(pair[1])+'.':'Centres aligned'):Math.round(align)+'% aligned');
   $('apart').setAttribute('aria-pressed',align===0);
   $('together').setAttribute('aria-pressed',align===100);
 }
 function url(){
   const u=new URL(location.href);u.hash='';u.search='';
   u.searchParams.set('a',pair[0].id);u.searchParams.set('b',pair[1].id);
   if(align)u.searchParams.set('align',String(Math.round(align)));
   if(origin)u.searchParams.set('from',origin);
   return u;
 }
 // Accept only a known light study. Keep it on this history entry, out of shared links.
 let study='';
 function readStudy(){
   const value=location.hash?location.hash.slice(1):history.state?.lightStudy;
   if(typeof value!=='string')return '';
   const m=/^study=([a-z]{2,12})\.(\d{1,3})(?:\.(-?\d{1,2})\.(-?\d{1,2}))?$/.exec(value);
   if(!m||!worlds.has(m[1])||+m[2]>145)return '';
   if(m[3]!==undefined&&Math.hypot(+m[3],+m[4])>85)return '';
   return m;
 }
 // This phase belongs to the saved study, not the two diameter illustrations.
 function studyReturn(m){
   const link=$('compare-study');
   if(!link)return;
   if(!m||!/^https?:$/.test(location.protocol)||navigator.connection?.saveData){
     link.hidden=true;
     link.removeAttribute('href');
     return;
   }
   const [,id,light,x,y]=m,angle=Number(light),name=worlds.get(id).name;
   const q=new URLSearchParams({world:id,light:String(angle)});
   if(x!==undefined){
     q.set('detail','2');
     q.set('centre',Number(x)+','+Number(y));
   }
   const cos=Math.cos(angle*Math.PI/180);
   const edge=angle===90?'L12 22':'A'+Math.abs(10*cos)+' 10 0 0 '+(cos>0?1:0)+' 12 22';
   link.querySelector('path').setAttribute('d','M12 2'+edge+'A10 10 0 0 1 12 2Z');
   link.querySelector('.cs-world').textContent=name+' ·';
   link.querySelector('.cs-angle').textContent=angle+'°';
   link.title='Return to '+name+' light study at '+angle+'°'+(x===undefined?'':' · 2× close-up');
   link.setAttribute('aria-label','Return to '+name+' · Study '+angle+'°'+(x===undefined?'':' · 2× close-up'));
   link.href='index.html?'+q+'#sky-orbits';
   link.hidden=false;
 }
 // Previewing the comparison before departure should leave the original
 // flight ready to board. Only known world IDs can define this return.
 let pendingLeg='';
 function readPendingLeg(entry){
   const key=location.hash?location.hash.slice(1):history.state?.pendingLeg;
   if(study||!entry||typeof key!=='string')return '';
   const m=/^depart=([a-z]+)\.([a-z]+)$/.exec(key);
   return m&&entry===m[1]&&worlds.has(m[2])&&m[1]!==m[2]?key:'';
 }
 function sync(state=null){
   if(myPair)state={...state,customPair:myPair};
   if(pendingLeg)state={...state,pendingLeg};
   if(study)state={...state,lightStudy:study};
   try{history.replaceState(state,'',url())}catch{}
 }
 function flight(id){return 'planets.html'+(study?'?'+study:'')+'#'+id}
 // A planned flight opens at the first world. Departure is always opt-in.
 // Keep a genuine way back when the visit began in Flight or a light study.
 function flightLinks(first,second){
   const back=$('back'),route=$('pair-flight');
   back.href=pendingLeg?'planets.html?leg='+pendingLeg.slice(7)+'#'+origin:flight(origin||first.id);
   if(!route)return;
   route.hidden=!!(origin||study);
   back.hidden=!route.hidden;
   if(route.hidden){
     route.removeAttribute('href');
     return;
   }
   route.href='planets.html?leg='+first.id+'.'+second.id+'#'+first.id;
   route.querySelector('.pf-route').textContent=first.name+' → '+second.name;
   route.title='Start at '+name(first)+', then fly to '+name(second);
   route.setAttribute('aria-label','Fly both · '+route.title);
 }
 // Use the same volume-equivalent radii as the discs, in the selected order.
 function measurements(first,second){
   const block=$('diameter-math');
   if(!block)return;
   const max=Math.max(first.r,second.r);
   const gap=2*Math.abs(first.r-second.r);
   const precision=gap<50?1:0;
   const label=fmt(gap,precision)+' km';
   const detail=fmt(gap,2)+' km';
   block.querySelectorAll('.dm-world').forEach((row,i)=>{
     const w=i?second:first;
     row.querySelector('[data-name]').textContent=w.name;
     row.querySelector('[data-value]').textContent=fmt(2*w.r,2)+' km';
     row.querySelector('[data-bar]').style.width=(w.r/max*100)+'%';
   });
   $('dm-gap').textContent=label;
   // An intermediate two-decimal label can land on a half-kilometre boundary.
   const hundredths=Math.round(gap*100)/100;
   const crossed=fmt(hundredths,precision)+' km'!==label;
   const tiny=Math.min(first.r,second.r)/max<.004;
   $('dm-note').textContent=tiny?'Both bars use one scale. The shorter bar may be less than a pixel wide.':
     crossed?'Using the full radii, the difference is just '+(gap<hundredths?'under ':'over ')+detail+'.':
     detail===label?'We subtract before rounding. The main view rounds each diameter separately.':
     'We subtract before rounding. Here, '+detail+' rounds to '+label+'.';
   block.hidden=false;
 }
 function show(a,b,t=0){
   cancelAnimationFrame(animation);drag=null;
   if(!worlds.has(a))a='ganymede';
   if(!worlds.has(b)||b===a)b=suggestions[a]||presets.find(p=>p[0]===a)?.[1]||'earth';
   pair=[worlds.get(a),worlds.get(b)];align=clamp(Math.round(Number(t)||0),0,100);
   index=presets.findIndex(p=>p[0]===a&&p[1]===b);
   if(index<0)myPair=null;
   updateArrows();
   $('index').textContent=index<0?'· Custom':'· 0'+(index+1)+' / 0'+presets.length;
   $('headline').textContent=index<0?pair[0].name+' & '+pair[1].name:presets[index][2];
   const [big,little]=[...pair].sort((l,r)=>r.r-l.r),ratio=big.r/little.r;
   $('together').textContent=ratio<1.2?'Split view':'Overlay';
   const ratioForDisplay=Number(ratio.toPrecision(little.r<10?2:3));
   const number=ratio<1.2?fmt((ratio-1)*100,1)+'% wider':fmt(ratioForDisplay,ratio>=100?0:ratio>=10?1:2)+'× as wide';
   $('fact').innerHTML=big.name+' is about <strong>'+number+'</strong> '+(ratio<1.2?'than ':'as ')+name(little)+'.';
   stage.setAttribute('aria-label',pair.map(w=>w.name+', '+width(w)+' mean diameter').join('. ')+'. Drawn at the same scale.'+(ratio<1.2?' Split view shows '+name(pair[0])+' on the left and '+name(pair[1])+' on the right.':''));
   // Atlas resume controls need an interactive study. Its Share links and
   // the comparison URL stay independent of this visit's return path.
   const atlasStudy=study&&/^https?:$/.test(location.protocol)&&!navigator.connection?.saveData?'?'+study:'';
   for(const [i,k] of ['a','b'].entries()){
     const w=pair[i];$(k).value=w.id;
     $('n'+k).textContent=w.name;
     $('k'+k).textContent=w.name;
     $('w'+k).textContent=width(w);
     const map=$('map'+k);
     map.href='worlds.html'+atlasStudy+'#'+w.id;
     map.querySelector('b').textContent=w.name+' ↗';
     map.querySelector('small').textContent=w.mapKind;
     map.setAttribute('aria-label',w.name+' · '+w.mapKind+'. Open 4K portrait and map credits');
     $('fly'+k).href=flight(w.id);
     $('fly'+k).setAttribute('aria-label','Fly to '+w.name);
     renderDisc(discs[i],w);
   }
   // Reserve room for the final readout before the slider starts moving.
   $('reserve').textContent=diameterNote(little,ratio>=2.8&&ratio<30,ratio<1.2);
   measurements(pair[0],pair[1]);
   flightLinks(pair[0],pair[1]);
   layout();sync();
 }
 // A custom comparison sits between the last and first featured pairs
 // only on this visit. A shared URL describes the visible pair alone.
 let myPair=null;
 function readPair(value){
   if(!Array.isArray(value)||value.length!==3)return null;
   const [a,b,t]=value;
   if(a===b||!worlds.has(a)||!worlds.has(b)||!Number.isInteger(t)||t<0||t>100)return null;
   return presets.some(p=>p[0]===a&&p[1]===b)?null:[a,b,t];
 }
 function destination(delta){
   const count=presets.length;
   if(index<0)return presets[delta>0?0:count-1];
   const next=index+delta;
   if(myPair&&(next<0||next>=count))return myPair;
   return presets[(next+count)%count];
 }
 function updateArrows(){
   for(const [id,delta] of [['prev',-1],['next',1]]){
     const button=$(id),target=destination(delta),restore=target===myPair;
     const label=worlds.get(target[0]).name+' and '+worlds.get(target[1]).name;
     const text=restore?'Restore my pair, '+label+', slider at '+target[2]+' of 100':
       (delta<0?'Previous':'Next')+' featured pair, '+label;
     button.setAttribute('aria-label',text);
     button.title=text;
     const badge=$('my-pair');
     if(!badge||restore===button.classList.contains('recall'))continue;
     button.classList.toggle('recall',restore);
     if(restore)button.replaceChildren(badge.content.cloneNode(true));
     else button.textContent=delta<0?'‹':'›';
   }
 }
 function step(delta){
   const target=destination(delta);
   if(index<0)myPair=[pair[0].id,pair[1].id,Math.round(align)];
   show(target[0],target[1],target===myPair?target[2]:0);
 }
 function slide(value){
   cancelAnimationFrame(animation);
   const from=align,start=performance.now();
   const advance=now=>{
     const t=narrow.matches?1:clamp((now-start)/640,0,1);
     align=from+(value-from)*t*t*(3-2*t);layout();
     if(t<1)animation=requestAnimationFrame(advance);else sync();
   };
   animation=requestAnimationFrame(advance);
 }
 // Remember only a keyboard departure on this history entry. The shared URL
 // stays a comparison, and an ordinary open never steals focus.
 $('pair-flight')?.addEventListener('click',e=>{
   if(e.defaultPrevented||e.detail||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
   sync({flightReturn:e.currentTarget.getAttribute('href')});
 });
 function read(event){
   const saved=readStudy();
   study=saved?saved[0]:'';
   studyReturn(saved);
   const restore=history.state?.atlasReturn;
   const departure=history.state?.flightReturn;
   const q=new URLSearchParams(location.search);
   const entry=q.get('from')||(!q.has('b')&&q.get('a'));
   origin=worlds.has(entry)?entry:null;
   pendingLeg=readPendingLeg(origin);
   myPair=readPair(history.state?.customPair);
   show(q.get('a'),q.get('b'),q.get('align'));
   const route=$('pair-flight');
   if(departure&&route&&!route.hidden&&route.getAttribute('href')===departure&&
      (event?.persisted||event?.type==='popstate'||performance.getEntriesByType('navigation')[0]?.type==='back_forward')){
     requestAnimationFrame(()=>{
       if(document.activeElement===document.body&&!route.hidden&&route.getAttribute('href')===departure)
         route.focus({preventScroll:true});
     });
   }
   // The previous history entry belongs to this pair. No modal state in shared URLs.
   const key=restore&&['mapa','mapb'].find(k=>$(k).hash==='#'+restore);
   if(key){
     if(!$('about').open)$('about').showModal();
     $(key).focus({preventScroll:true});
     $(key).scrollIntoView({block:'nearest'});
     // History restoration can reset the sheet scroll after it reopens.
     const target=$(key),dialog=$('about');
     const reveal=()=>{
       if(!dialog.open||document.activeElement!==target)return;
       const box=dialog.getBoundingClientRect(),r=target.getBoundingClientRect();
       if(r.top<box.top+4||r.bottom>box.bottom-4)
         target.scrollIntoView({block:'center',behavior:'instant'});
     };
     requestAnimationFrame(()=>requestAnimationFrame(reveal));
     document.fonts.ready.then(()=>requestAnimationFrame(reveal));
   }
 }
 for(const k of ['a','b'])$(k).onchange=()=>{
   myPair=null;
   const id=$(k).value,other=k==='a'?1:0;
   if(id===pair[other].id)show(pair[1].id,pair[0].id,align);
   else show($('a').value,$('b').value,align);
 };
 $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
 // Direct manipulation complements the slider and two single-tap endpoints.
 for(const [index,disc] of [...discs,$('locator')].entries()){
   disc.onpointerdown=e=>{
     if(drag||e.button!==0||!e.isPrimary)return;
     cancelAnimationFrame(animation);
     const centre=d=>{const r=d.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};
     // Use the model centres even if the pointer starts on the larger hit area.
     let i=index;
     if(disc===$('locator')){
       i=pair[0].r<pair[1].r?0:1;
       const other=discs[1-i].getBoundingClientRect(),[x,y]=centre(disc);
       // The outer edge of the hit area can meet the other world. Keep its drag direction.
       if(Math.hypot(e.clientX-x,e.clientY-y)>10&&
          Math.hypot(e.clientX-other.left-other.width/2,e.clientY-other.top-other.height/2)<other.width/2)i=1-i;
     }
     const here=centre(discs[i]),there=centre(discs[1-i]);
     const dx=there[0]-here[0],dy=there[1]-here[1],distance=Math.hypot(dx,dy);
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,from:align,ux:dx/(distance||1),uy:dy/(distance||1),
       travel:clamp(align<1?distance:distance>2?distance/(1-align/100):Math.min(stage.clientWidth,stage.clientHeight)*.65,75,440)};
     disc.setPointerCapture(e.pointerId);
   };
   disc.onpointermove=e=>{
     if(!drag||e.pointerId!==drag.id)return;
     const x=e.clientX-drag.x,y=e.clientY-drag.y;
     const moved=drag.from>=99?-Math.hypot(x,y):x*drag.ux+y*drag.uy;
     align=clamp(Math.round(drag.from+100*moved/drag.travel),0,100);
     layout();
   };
   disc.onpointerup=disc.onpointercancel=disc.onlostpointercapture=e=>{
     if(!drag||e.pointerId!==drag.id)return;
     drag=null;sync();
     if(align>94)slide(100);else if(align<6)slide(0);
   };
 }
 $('align').oninput=e=>{cancelAnimationFrame(animation);align=e.target.valueAsNumber;layout()};
 $('align').onchange=()=>sync();
 $('apart').onclick=()=>slide(0);$('together').onclick=()=>slide(100);
 const sheet=$('about');
 $('info').onclick=()=>{sheet.showModal();sheet.scrollTop=0};
 sheet.onclose=()=>{sync();$('info').focus({preventScroll:true})};
 $('maps').onclick=e=>{
   const link=e.target.closest('a');
   if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
   sync({atlasReturn:link.hash.slice(1)});
 };
 $('share').onclick=async()=>{
   const href=url().href,title='VOID · '+pair.map(w=>w.name).join(' & ');
   if(navigator.share){try{await navigator.share({title,url:href});return}catch(e){if(e.name==='AbortError')return}}
   try{
     await navigator.clipboard.writeText(href);
     clearTimeout(notice);$('notice').textContent='Comparison link copied';$('notice').hidden=false;
     notice=setTimeout(()=>$('notice').hidden=true,2800);
   }catch{const input=$('link').querySelector('input');input.value=href;$('link').showModal();input.select()}
 };
 window.addEventListener('popstate',read);
 window.addEventListener('pageshow',e=>{if(e.persisted)read(e)});
 $('viewer').hidden=false;$('share').hidden=false;$('static').hidden=true;
 read();
 if(window.ResizeObserver)new ResizeObserver(layout).observe(plane);else window.addEventListener('resize',layout);
 document.fonts.ready.then(layout);
})();
