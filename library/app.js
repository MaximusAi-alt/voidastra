(()=>{
// Preserve complete Unicode characters within the input's 100 UTF-16-unit limit.
const queryLimit=s=>{const t=s.slice(0,100);return /[\uD800-\uDBFF]$/.test(t)?t.slice(0,-1):t};
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const param=k=>new URLSearchParams(location.search).get(k)||'';
if($('#q')){
 const q=$('#q'),data=JSON.parse($('#index').textContent),results=$('#results');
 const normal=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/₂/g,'2').replace(/\bco2\b/g,'carbon dioxide').replace(/\bh2o\b/g,'water').replace(/\bjwst\b/g,'webb').replace(/\bsgr a/g,'sagittarius a').replace(/\b(holes|oceans|stars|planets|moons|asteroids|pulsars|volcanoes|exoplanets|galaxies|comets|telescopes|orbits)\b/g,w=>w==='volcanoes'?'volcano':w==='galaxies'?'galaxy':w.slice(0,-1)).replace(/[^a-z0-9]+/g,' ').trim();
 const rows=all('.chapter .row').map(el=>{
   const id=el.getAttribute('href').slice(5,-5);
   const name=normal(el.querySelector('small').textContent),title=normal(el.querySelector('span').textContent);
   return {el,name,title,body:normal(data[id])};
 });
 function filter(){
   const query=normal(q.value),terms=query.split(/ +/).filter(Boolean),active=!!q.value.trim();
   const matches=[];
   if(active&&terms.length)for(const row of rows){
    const {name,title,body}=row;
    let rank=name===query?200:name.startsWith(query)?80:title.includes(query)?35:0;
    let valid=true;
    for(const term of terms){
      const has=t=>(' '+t).includes(' '+term);
      if(has(name))rank+=12;
      else if(has(title))rank+=6;
      else if(has(body))rank+=1;
      else{valid=false;break}
    }
    if(valid)matches.push({row,rank});
   }
   matches.sort((a,b)=>b.rank-a.rank);
   const elements=matches.map(({row})=>{
     const item=row.el.cloneNode(true);
     item.href=item.getAttribute('href')+'?q='+encodeURIComponent(q.value);
     return item;
   });
   results.replaceChildren(...elements);results.hidden=!active;
   $('#shelves').hidden=$('#picks').hidden=active;
   $('#filters button').hidden=!active;
   $('#empty').hidden=!active||!!matches.length;
   $('#count').textContent=active?matches.length+' question'+(matches.length===1?'':'s'):'Browse the Library';
 }
 function reveal(){
  const target=document.getElementById(location.hash.slice(1));
  if(target?.tagName==='DETAILS'){target.open=true;target.scrollIntoView()}
 }
 function update(){
  try{history.replaceState(null,'',location.pathname+(q.value?'?q='+encodeURIComponent(q.value):''))}catch{}
  filter();
 }
 function restore(){q.value=queryLimit(param('q'));filter();reveal()}
 $('form').hidden=false;
 q.addEventListener('input',update);
 $('form').onsubmit=e=>{e.preventDefault();update();$('#count').focus();$('#count').scrollIntoView()};
 $('#filters button').onclick=()=>{q.value='';update();q.focus()};
 window.addEventListener('pageshow',restore);window.addEventListener('hashchange',reveal);restore();
}else{
 // Only the nine companion pages declare a scene. A URL can never set the destination.
 const cue=document.currentScript?.dataset.film;
 if(cue){
   // Some interactive articles overlay the art with a single-line header.
   // Let a wrapped header take up its own space when type is enlarged.
   const header=$('body > header');
   if(header&&getComputedStyle(header).position==='absolute'){
     const fit=()=>header.style.position=header.offsetHeight>80?'relative':'';
     fit();
     if('ResizeObserver' in window)new ResizeObserver(fit).observe(header);
   }
   const fields=new URLSearchParams(location.search);
   const saved=history.state?.filmVisit;
   const visit=!location.search?saved:
     fields.getAll('film').length===1&&fields.getAll('study').length<=1&&
     [...fields.keys()].every(k=>k==='film'||k==='study')
       ? {scene:fields.get('film'),study:fields.get('study')} : null;
   if(visit?.scene===cue){
     const args=new URLSearchParams({tour:'1'});
     const m=/^(mercury|venus|earth|mars|jupiter|saturn|uranus|neptune)\.(\d{1,3})(?:\.(-?\d{1,2})\.(-?\d{1,2}))?$/.exec(visit.study||'');
     if(m&&+m[2]<=145&&(m[3]===undefined||Math.hypot(+m[3],+m[4])<=85))args.set('study',m[0]);
     const back=$('#back');
     const library=back.cloneNode(false);
     library.removeAttribute('id');
     library.textContent='Library';
     back.after(library);
     back.href='solar.html?'+args+'#'+cue;
     back.textContent='← Film';
     back.setAttribute('aria-label','Film, return to The Long Light at '+document.currentScript.dataset.clock);
     // Keep the return in this tab's entry. Sharing the article shares only its address.
     if(fields.has('film'))try{
       const filmVisit={scene:cue,study:args.get('study')};
       history.replaceState({...history.state,filmVisit},'',location.pathname+location.hash);
     }catch{}
   }
 }
 const disc=$('.disc');
 if(disc&&window.renderDisc)window.renderDisc(disc,JSON.parse(disc.dataset.world));
 all('[data-path]').forEach(p=>p.hidden=true);const path=all('[data-path]').find(p=>p.dataset.path===param('trail'));
 if(path){
   path.hidden=false;
   const badge=path.querySelector('small').cloneNode(true);
   badge.className='badge';$('.intro').prepend(badge);
   all('#related a').filter(a=>a.pathname===path.querySelector('a').pathname).forEach(a=>a.hidden=true);
 }
 if(param('q'))$('#back').href='library.html?q='+encodeURIComponent(queryLimit(param('q')))+'#chapters';
 const chirp=$('#chirp');
 if(chirp&&window.AudioContext&&$('.listen')){
   $('.listen').hidden=false;
   let ctx,osc;
   chirp.onclick=async()=>{
     if(osc){osc.stop();return}
     ctx=ctx||new AudioContext();
     try{await ctx.resume()}catch{chirp.textContent='Audio unavailable';return}
     if(osc)return;
     const start=ctx.currentTime,gain=ctx.createGain();
     osc=ctx.createOscillator();osc.connect(gain).connect(ctx.destination);
     osc.frequency.setValueAtTime(118,start);
     osc.frequency.exponentialRampToValueAtTime(200,start+1.4);
     osc.frequency.exponentialRampToValueAtTime(720,start+1.95);
     gain.gain.setValueAtTime(0,start);
     gain.gain.linearRampToValueAtTime(.09,start+1.9);
     gain.gain.linearRampToValueAtTime(0,start+2);
     osc.onended=()=>{osc=null;chirp.textContent='▷ Hear again';ctx.suspend()};
     osc.start();osc.stop(start+2);
     chirp.textContent='□ Stop sound';
   };
   document.addEventListener('visibilitychange',()=>{if(document.hidden&&osc)osc.stop()});
 }
}
})();
