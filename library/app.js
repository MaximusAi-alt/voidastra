(()=>{
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const param=k=>new URLSearchParams(location.search).get(k)||'';
if($('#q')){
 const q=$('#q'),data=JSON.parse($('#index').textContent);
 const normal=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/₂/g,'2').replace(/\bco2\b/g,'carbon dioxide').replace(/\bh2o\b/g,'water').replace(/\bjwst\b/g,'webb').replace(/\bsgr a/g,'sagittarius a').replace(/\b(holes|oceans|stars|planets|moons|asteroids|pulsars|volcanoes|exoplanets)\b/g,w=>w==='volcanoes'?'volcano':w.slice(0,-1)).replace(/[-‑–—]/g,' ').trim();
 const rows=all('.row').map(el=>{
   const id=el.getAttribute('href').slice(5,-5);
   return [el,normal(el.textContent+' '+el.closest('.chapter').querySelector('h3').textContent+' '+data[id])];
 });
 function filter(){
  const words=normal(q.value).split(/\s+/).filter(Boolean);
  let n=0;
  for(const [el,text] of rows){
   el.hidden=!words.every(w=>text.includes(w));
   if(!el.hidden){n++;el.href=el.pathname.split('/').pop()+(words.length?'?q='+encodeURIComponent(q.value):'')}
  }
  all('.chapter').forEach((c,j)=>{
   c.hidden=!c.querySelector('.row:not([hidden])');
   all('#filters a')[j].hidden=c.hidden;
  });
  $('#paths').hidden=!!words.length;
  $('#filters button').hidden=!words.length;
  $('#empty').hidden=!!n;
  $('#count').textContent=words.length?n+' question'+(n===1?'':'s'):'All questions';
 }
 function update(){
   history.replaceState(null,'',location.pathname+(q.value?'?q='+encodeURIComponent(q.value):''));filter();
 }
 function restore(){q.value=param('q').slice(0,100);filter()}
 $('form').hidden=false;
 q.addEventListener('input',update);
 $('form').onsubmit=e=>{e.preventDefault();update();$('#count').focus();$('#count').scrollIntoView()};
 $('#filters button').onclick=()=>{q.value='';update();q.focus()};
 window.addEventListener('pageshow',restore);restore();
}else{
 const disc=$('.disc');
 if(disc&&window.renderDisc)window.renderDisc(disc,JSON.parse(disc.dataset.world));
 all('[data-path]').forEach(p=>p.hidden=true);const path=all('[data-path]').find(p=>p.dataset.path===param('trail'));
 if(path){
   path.hidden=false;
   const badge=path.querySelector('small').cloneNode(true);
   badge.className='badge';$('.intro').prepend(badge);
   all('#related a').filter(a=>a.pathname===path.querySelector('a').pathname).forEach(a=>a.hidden=true);
 }
 if(param('q'))$('#back').href='library.html?q='+encodeURIComponent(param('q').slice(0,100))+'#chapters';
 const chirp=$('#chirp');
 if(chirp&&window.AudioContext){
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
