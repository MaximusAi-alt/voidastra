// The chapter anchors and names work immediately. Full text is only requested on search.
(()=>{
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const q=$('#q'),results=$('#results'),count=$('#count'),more=$('#moreResults'),hint=$('#searchNote');
if(!q||!results)return;
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/₂/g,'2').replace(/α/g,' alpha ').replace(/β/g,' beta ').replace(/\bco2\b/g,'carbon dioxide').replace(/\bh2o\b/g,'water').replace(/\bjwst\b/g,'webb').replace(/\bsgr a/g,'sagittarius a').replace(/\b(m|ngc|ic)\s+(?=\d)/g,'$1').replace(/\b(holes|oceans|stars|planets|moons|asteroids|pulsars|volcanoes|exoplanets|galaxies|comets|telescopes|orbits|supernovae|lenses|meteorites|missions)\b/g,w=>w==='volcanoes'?'volcano':w==='galaxies'?'galaxy':w==='lenses'?'lens':w.slice(0,-1)).replace(/[^a-z0-9]+/g,' ').trim();
const rows=all('.chapter .row').map(el=>({
 id:el.getAttribute('href').slice(5,-5),el,name:norm(el.querySelector('small').textContent),
 title:norm(el.querySelector('span').textContent),chapter:norm(el.closest('details').querySelector('h3').textContent),body:''
}));
let status='idle',limit=24,matched=[];
function getText(){
 if(status==='ready'||status==='pending')return;
 status='pending';
 const script=document.createElement('script');
 const fail=()=>{status='failed';script.remove();search()};
 script.src='parallax/words.js';
 script.onerror=fail;
 script.onload=()=>{
  const index=window.voidWords;
  if(!index||rows.some(r=>typeof index[r.id]!=='string')){fail();return}
  for(const row of rows)row.body=norm(index[row.id]);
  delete window.voidWords;status='ready';script.remove();search();
 };
 document.head.append(script);
}
function draw(){
 const anchors=matched.slice(0,limit).map(row=>{
  const el=row.el.cloneNode(true);
  el.href=el.getAttribute('href')+'?q='+encodeURIComponent(q.value.slice(0,100));return el;
 });
 results.replaceChildren(...anchors);
 more.hidden=matched.length<=limit;
 if(!more.hidden)more.textContent='Show '+Math.min(24,matched.length-limit)+' more';
}
function search(){
 const query=norm(q.value),terms=query.split(/ +/).filter(Boolean),active=!!q.value.trim();
 matched=[];
 if(active&&terms.length){
  for(const r of rows){
   let rank=r.name===query?180:r.name.startsWith(query)?70:r.title.includes(query)?40:0,valid=true;
   for(const word of terms){
    const has=s=>(' '+s).includes(' '+word);
    if(has(r.name))rank+=12;
    else if(has(r.title))rank+=8;
    else if(has(r.chapter))rank+=3;
    else if(has(r.body))rank++;
    else{valid=false;break}
   }
   if(valid){r.rank=rank;matched.push(r)}
  }
  matched.sort((a,b)=>b.rank-a.rank);
 }
 draw();
 results.hidden=!active;$('#shelves').hidden=$('#picks').hidden=active;
 $('#filters button').hidden=!active;
 $('#empty').hidden=!active||!!matched.length||status==='pending';
 count.textContent=active?matched.length+' question'+(matched.length===1?'':'s'):'Browse the Library';
 hint.hidden=!active||status==='ready';hint.textContent=status==='pending'?'Searching inside articles…':'Searching titles and chapters only. Reconnect to search inside articles.';
}
function reveal(){
 const target=document.getElementById(location.hash.slice(1));
 if(target?.tagName==='DETAILS'){target.open=true;target.scrollIntoView()}
}
function update(){
 try{history.replaceState(null,'',location.pathname+(q.value?'?q='+encodeURIComponent(q.value):''))}catch{}
 limit=24;if(q.value.trim()&&status!=='failed')getText();search();
}
function restore(){
 q.value=(new URLSearchParams(location.search).get('q')||'').slice(0,100);
 if(q.value.trim())getText();search();reveal();
}
$('form').hidden=false;
q.addEventListener('input',update);
$('form').onsubmit=e=>{e.preventDefault();if(q.value.trim())getText();update();count.focus();count.scrollIntoView()};
$('#filters button').onclick=()=>{q.value='';update();q.focus()};
more.onclick=()=>{const i=limit;limit+=24;draw();results.children[i]?.focus()};
window.addEventListener('online',()=>{if(q.value.trim())getText()});
window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
window.addEventListener('hashchange',reveal);restore();
})();
