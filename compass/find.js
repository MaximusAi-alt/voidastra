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
 script.src='parallax/words.js?v=bootes1';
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
const stop=new Set('a an the in at by do did does how what when who where which why can could would should may is are was were has have had if to still there here that this it these but and or for of as than so on with just we they i you he she its s t our us my me from about know tell mean barely really before after into get make then see'.split(' '));
function meaning(s){
 return norm(s).replace(/\bnorth star\b/g,'polaris').replace(/\bblackhole\b/g,'black hole')
 .replace(/\bmilkyway\b/g,'milky way').replace(/\b(photographs?|photos?|pictures?|images?)\b/g,'image')
 .replace(/\b(gases surrounding|gases surround|gas around|air around)\b/g,'atmosphere').replace(/\b(atmospheres|atmospheric)\b/g,'atmosphere')
 .replace(/\b(bigger|growing|expanding|expand)\b/g,'expansion').replace(/\b(faster|accelerating|acceleration)\b/g,'speeding')
 .replace(/\b(landing|landed)\b/g,'land').replace(/\b(stargaze|stargazing)\b/g,'observing').replace(/\bturning\b/g,'turn')
 .replace(/\b(beneath|below|underneath)\b/g,'under').replace(/\b(rays|neutrinos|spots|detectors|phases|rings)\b/g,w=>w.slice(0,-1));
}
function rankMatches(query,rows){
 const phrase=meaning(query),clean=[...new Set(phrase.split(' ').filter(w=>w&&!stop.has(w)))];
 const words=clean.length?clean:query.split(' ');
 const phrases=words.slice(1).map((w,i)=>words[i]+' '+w);
 const hits=[],frequency=words.map(()=>0);
 for(const r of rows){
  if(!r.fields||r.loaded!==!!r.body){
   r.fields=[r.name,r.title,r.chapter,r.body.slice(0,110),r.body].map(t=>' '+meaning(t)+' ');
   r.loaded=!!r.body;r.beginner=r.el.closest('.category').id==='group-0';
  }
  const scores=words.map((w,j)=>{
   const field=r.fields.findIndex(s=>s.includes(' '+w+' ')||(w==='planet'&&s.includes(' exoplanet ')));
   const at=field>=0?field:w.length>=2&&w===words.at(-1)?r.fields.findIndex(s=>s.includes(' '+w)):-1;
   if(at<0)return 0;
   frequency[j]++;return (field>=0?1:0.65)*[9,8,2.1,4.8,1.8][at];
  });
  const coverage=scores.filter(Boolean).length;
  if(coverage<Math.max(1,Math.ceil(words.length*.38)))continue;
  const name=r.fields[0].trim();
  const starter=words.length<=2&&r.beginner?5:0;
  const bonus=starter+(name===phrase||r.name===query?180:name.startsWith(phrase+' ')?70:r.title.includes(query)?40:0)
    +phrases.reduce((score,p)=>score+(r.fields.slice(0,2).some(s=>s.includes(' '+p+' '))?15:r.fields[3].includes(' '+p+' ')?11:r.fields[4].includes(' '+p+' ')?5:0),0);
  hits.push({r,scores,bonus,coverage});
 }
 const best=hits.reduce((top,h)=>Math.max(top,h.coverage),0);
 const weights=frequency.map(n=>1+Math.log((rows.length+1)/(1+n))*.37);
 return hits.filter(h=>h.coverage>=best-(words.length>=4?1:0)).map(({r,scores,bonus,coverage})=>{
  r.rank=bonus+scores.reduce((a,v,j)=>a+v*weights[j],0)+coverage*5;return r;
 }).sort((a,b)=>b.rank-a.rank);
}
const presets=[
 ['daylight,70,23.4','Midnight Sun',/^(?:(?:what is|why is there|what causes) )?(?:the )?midnight sun(?: puzzle)?$|\b(?:sun (?:never sets|stays up all night)|sun stay up all night|sun (?:does not|doesn t) set)\b/],
 ['eclipse,103,0','Totality',/^(?:what is )?(?:totality|totality puzzle|eclipse totality)$|\b(?:moon (?:slips?|moves?) off cent(?:re|er)|when (?:solar )?eclipse totality ends|what happens (?:during|at) (?:solar eclipse )?totality)\b/],
 ['brightness,4,16','Equally bright stars',/\b(?:equally bright star|star (?:look|appear|seem) (?:equally|as) bright|star (?:look|appear|seem) (?:the same brightness|to be equally bright)|(?:two )?star (?:at|from) different distances (?:look|appear|seem) equally bright|star (?:of|have) the same (?:apparent )?brightness)\b/],
 ['resonance,50','Trace the rhythm of Jupiter’s moons',/^(?:(?:jupiter(?: s)?|galilean moon) (?:orbital )?resonance|laplace resonance|resonance of (?:the )?(?:galilean moon|jupiter s moon)|conduct jupiter s moon)$|\b(?:jupiter s moon|galilean moon)\b.*\b(?:resonance|orbit in (?:a )?(?:lockstep|rhythm|sync)|orbit (?:in )?step|stay in (?:sync|step))\b|\b(?:rhythm|resonance) of jupiter s moon\b|\bio\b.*\beuropa\b.*\bganymede\b.*\b(?:resonance|sync|4 2 1)\b/]
];
function asksMarsSignalTiming(words){
 const target=/\b(?:mars|martian rover)\b/.test(words);
 const communication=/\b(?:radio (?:delay|latency|lag)|signals?|messages?|communications?|commands?|uplink|downlink|repl(?:y|ies)|transmissions?)\b/.test(words);
 const timing=/\b(?:delay|latency|lag|how (?:long|many (?:seconds|minutes))|light (?:travel )?time|(?:travel|take|transit) time|one way|round trip)\b/.test(words);
 const current=/\b(?:today|right now|currently|real time|current|live)\b/.test(words);
 return target&&communication&&timing&&!current;
}
function asksTwoHalfMoons(words){
 const current=/\b(?:today|tonight|right now|currently|real time|current|live|now)\b/.test(words);
 const twoHalves=/\b(?:two|2) half moon\b/.test(words);
 const repeatedHalf=/\bhalf moon\b.*\b(?:twice|two times|2 times)\b|\b(?:twice|two times|2 times)\b.*\bhalf moon\b/.test(words);
 const quarters=/\bfirst (?:quarter )?(?:and|or) (?:the )?(?:last|third) quarter\b|\b(?:last|third) (?:quarter )?(?:and|or) (?:the )?first quarter\b/.test(words);
 return !current&&(twoHalves||repeatedHalf||quarters);
}
function asksMoonClock(words){
 const title=/^(?:jupiter s|jupiter) moon clock$/.test(words);
 const ratio=/\b4 2 1\b/.test(words);
 const moons=['io','europa','ganymede'].every(name=>new RegExp('\\b'+name+'\\b').test(words));
 return title||(ratio&&moons);
}
function asksHiddenPlanet(words){
 const title=/^(?:catch a hidden planet|catch a planet in silhouette)$/.test(words);
 const planet=/\b(?:planet|exoplanet)\b/.test(words);
 const light=/\b(?:light|starlight|brightness)\b/.test(words);
 const blocking=/\b(?:block|blocks|blocked|blocking|obscure|obscures|dim|dims|dimming)\b/.test(words);
 const amount=/\b(?:how much|how little|what (?:fraction|percentage|percent|amount))\b/.test(words);
 return title||(planet&&light&&blocking&&amount);
}
function asksEightYearOrbit(words){
 const title=/^(?:the )?(?:eight|8)(?: year| yearly) orbit$/.test(words);
 const period=/\b(?:how long|orbital period|orbit period|length of (?:a |the )?year)\b/.test(words);
 const distance=/\b(?:4|four) (?:au|astronomical units?)\b/.test(words);
 const orbit=/\b(?:year|orbit|orbital|planet)\b/.test(words);
 return title||(period&&distance&&orbit);
}
function presetFor(query,words){
 const preset=presets.find(([,label,re])=>re.test(words));
 if(rows.some(row=>row.title===query||row.name===query))return null;
 if(/^(?:follow the missing light|how does redshift stretch light|500 nm to 1500 nm)$/.test(words))return ['Space Lab','Follow the missing light','lab.html?run=spectrum,0#spectrum'];
 if(/^(?:balance two suns|where do two star balance|how do binary star orbit)$/.test(words))return ['Space Lab','Balance two suns','lab.html?run=binary,3,27#binary'];
 if(/^(?:time a pulsar|how fast does a pulsar pulse|measure a pulsar period)$/.test(words))return ['Space Lab','Time a pulsar','lab.html?run=pulsar,1#pulsar'];
 if(/^(?:catch a light echo|how does a light echo work|why does starlight arrive late)$/.test(words))return ['Space Lab','Catch a light echo','lab.html?run=echo,1#echo'];
 if(asksEightYearOrbit(words))return ['Space Lab','The eight-year orbit','lab.html?run=orbit,2,4#orbit'];
 if(/^spot the moving point$/.test(words))return ['VOID Cinema','Spot the moving point','planet-x.html#blink'];
 if(/^why is planet (?:nine|9|x) hard to see$/.test(words))return ['VOID Cinema','Why is Planet Nine hard to see?','planet-x.html#distance'];
 if(/^(?:(?:is|where is|what is|does) )?planet (?:x|nine|9)(?: real| exist| film| documentary)?$/.test(words))return ['VOID Cinema','Planet X · The search for Planet Nine','planet-x.html'];
 if(asksHiddenPlanet(words))return ['Space Lab','Catch a hidden planet','lab.html?run=transit,10,0#transit'];
 if(asksMoonClock(words))return ['Space Lab','Try Jupiter’s Moon Clock','lab.html?run=resonance,0#resonance'];
 if(!preset&&asksTwoHalfMoons(words)){
  return ['Space Lab','Explore the two half Moons','lab.html?run=phases,25#phases'];
 }
 if(!preset&&asksMarsSignalTiming(words)){
  return ['Space Lab','Try a Mars signal delay at 225 million km','lab.html?run=signal,225,0#signal'];
 }
 if(!preset)return null;
 const [run,label]=preset;
 return ['Space Lab',label,'lab.html?run='+run+'#'+run.split(',')[0]];
}
const experiments=[
 ['phases','Turn the Moon',/\b(lunar phase|phase of (the )?moon|moon phase|crescent|gibbous|moon change(s)? shape|full moon)\b/],
 ['signal','Send a signal to Mars',/\b(light delay|mars relay|signal to mars|radio delay|mars signal|mars communication)\b/],
 ['eclipse','Turn a ring into darkness',/\b(solar eclipse|annular|totality|eclipse)\b/],
 ['daylight','Chase the midnight Sun',/\b(midnight sun|daylight|season|seasons|solstice)\b/],
 ['resonance','Conduct Jupiter’s moons',/\b(resonance|jupiter s moon|galilean moon)\b/],
 ['transit','Catch a planet in silhouette',/\b(transits?|transiting|light curve)\b/],
 ['binary','Where do two stars balance?',/\b(binary|barycentre|barycenter|double star)\b/],
 ['doppler','Read a moving star',/\b(doppler|radial velocity|blueshift)\b/],
 ['parallax','One star, two views',/\b(parallax|stellar distance|distance to (a |the )?star|how far away are (the )?star)\b/],
 ['brightness','Match the light',/\b(inverse square|brightness|luminosity|apparent magnitude)\b/],
 ['spectrum','Stretch the light',/\b(redshift|spectrum|expansion of (the )?universe)\b/],
 ['orbit','Build a longer year',/\b(orbital period|orbit|kepler s third law)\b/]
];
const worlds='Mercury Venus Earth Mars Jupiter Saturn Uranus Neptune Moon Phobos Deimos Io Europa Ganymede Callisto Titan Enceladus Mimas Miranda Ariel Triton'.split(' ');
const screenings=[["eventide", "VOID Cinema", "Watch Eventide", "eventide.html", "cinema/frames/earth-480.jpg"], ["dark star", "VOID Cinema", "Watch Dark Star", "dark-star.html", "cinema/frames/arc-480.jpg"], ["first light", "VOID Cinema", "Watch First Light", "first-light.html", "cinema/thumbs/dawn.jpg"], ["the long light", "VOID Cinema", "Watch The Long Light", "solar.html", "cinema/solar-small.jpg"], ["ringfall", "VOID Cinema", "Watch Ringfall", "ringfall/", "ringfall/scene-rings.jpg"], ["cinema", "VOID Cinema", "Explore all five films", "discover.html#cinema", "cinema/frames/earth-480.jpg"], ["films", "VOID Cinema", "Explore all five films", "discover.html#cinema", "cinema/frames/earth-480.jpg"], ["movies", "VOID Cinema", "Explore all five films", "discover.html#cinema", "cinema/frames/earth-480.jpg"], ["space films", "VOID Cinema", "Explore all five films", "discover.html#cinema", "cinema/frames/earth-480.jpg"], ["space movies", "VOID Cinema", "Explore all five films", "discover.html#cinema", "cinema/frames/earth-480.jpg"]];
function filmFor(query){
 const key=query.replace(/^(?:show me |play |watch )?(?:the film )?(?:void (?:astra )?)?(?:cinema )?/,'').replace(/ (?:movie|video|film|in 4k|4k)$/,'');
 return screenings.find(f=>f[0]===key);
}
// Only well-identified objects can offer a Webb view. Keep article search independent.
function webbView(query){
 const words=query.replace(/\bstephan s\b/g,'stephans').replace(/\bl 1527\b/g,'l1527').replace(/\bmid infrared\b/g,'miri').replace(/\bnear infrared\b/g,'nircam');
 const has=re=>re.test(words);
 const ids=[
  /\b(?:l1527|hourglass protostar|webb hourglass|hourglass miri|hourglass nircam)\b/,
  /\b(?:southern ring|ngc3132)\b/,
  /\b(?:stephans? quintet|hcg ?92|ngc7320)\b/
 ].map(has);
 if(ids.filter(Boolean).length!==1||has(/\b(?:not|except|hubble|chandra|spitzer|radio|visible|optical|x ray|simulation|artwork|model)\b/))return null;
 const near=has(/\bnircam\b/),mid=has(/\bmiri\b/),both=has(/\bcomposite\b/)||(near&&mid);
 const at=(title,code)=>['Webb · Inspect image',title,'index.html#webb='+code];
 if(ids[0]){
  if(both)return null;
  const disc=has(/\b(?:disc|disk|lane)\b/);
  if(mid||disc&&!near)return at('L1527 · The dust disc',disc?'hourglass-miri,3.3,0.519,0.494':'hourglass-miri');
  return at('L1527 · The Hourglass',has(/\bwaist\b/)?'hourglass,3,0.51,0.52':'hourglass');
 }
 if(ids[1]){
  if(both)return null;
  const stars=has(/\b(?:pair|white dwarf|two star|central star)\b/);
  if(mid||stars&&!near)return at('Southern Ring · MIRI',stars?'southern-ring-miri,3.1,0.502,0.49':'southern-ring-miri');
  return at('Southern Ring · NIRCam',has(/\b(?:rays?|spokes?)\b/)?'southern-ring,3,0.42,0.65':'southern-ring');
 }
 const shock=has(/\bshock(?:s|waves?)?\b/);
 if(near&&!both)return null;
 if(both||shock&&!mid)return at('Stephan’s Quintet · Composite',shock?'quintet-composite,2.65,0.609,0.475':'quintet-composite');
 return at('Stephan’s Quintet · MIRI',has(/\b(?:foreground|ngc7320)\b/)?'quintet,2.5,0.33,0.49':'quintet');
}

function jump(query){
 const slot=$('#jump'),words=meaning(query),ex=experiments.find(([,title,re])=>re.test(words));
 const targets=worlds.filter(n=>(' '+words+' ').includes(' '+n.toLowerCase()+' '));
 const world=targets.find(n=>n!=='Moon'&&worlds.indexOf(n)>8)||targets[0];
 const lunar=/\b(lunar eclipse|eclipse of the moon|moon eclipse|eclipse of moon)\b/.test(words);
 const voidStory=/\b(voids?|bootes|great nothing|cosmic web)\b/.test(words);
 const film=filmFor(query);
 const preset=lunar?null:presetFor(query,words);
 const webb=webbView(query);
 const match=webb|| (film?film.slice(1):voidStory?['Space Lab','What is a void in space?','cosmic-void.html']:lunar?null:preset?preset:ex?['Space Lab',ex[1],'lab.html#'+ex[0]]:world?['Planet flight','Fly around '+(world==='Moon'?'the ':'')+world,'planets.html#'+world.toLowerCase()]:null);
 if(match&&slot.firstChild?.getAttribute('href')===match[2])return;
 slot.hidden=!match;if(!match){slot.replaceChildren();return}
 const link=document.createElement('a'),tag=document.createElement('small'),label=document.createElement('span');
 if(webb)link.className='webb-view';
 else if(film){link.className='screening';link.style.setProperty('--preview','url("'+film[4]+'")')}
 tag.textContent=match[0];label.textContent=match[1];link.href=match[2];link.append(tag,label);slot.replaceChildren(link);
}
function search(){
 const query=norm(q.value),terms=query.split(/ +/).filter(Boolean),active=!!q.value.trim();
 const screening=filmFor(query);
 matched=active&&terms.length&&(!screening||screening[0]===query&&screening[3]!=='discover.html#cinema')?rankMatches(query,rows):[];
 jump(query);
 draw();
 results.hidden=!active;$('#shelves').hidden=$('#picks').hidden=active;
 $('#filters button').hidden=!active;
 const hasJump=!$('#jump').hidden;
 $('#empty').hidden=!active||hasJump||!!matched.length||status==='pending';
 count.textContent=active&&hasJump&&!matched.length?screening?(screening[3]==='discover.html#cinema'?'Five films':'One film'):'One experience':active?matched.length+' question'+(matched.length===1?'':'s'):'Browse the Library';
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
