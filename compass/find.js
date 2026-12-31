// The chapter anchors and names work immediately. Full text is only requested on search.
(()=>{
// Preserve complete Unicode characters within the input's 100 UTF-16-unit limit.
const queryLimit=s=>{const t=s.slice(0,100);return /[\uD800-\uDBFF]$/.test(t)?t.slice(0,-1):t};
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const q=$('#q'),results=$('#results'),count=$('#count'),more=$('#moreResults'),hint=$('#searchNote');
if(!q||!results)return;
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\b(\d{1,3}),?(\d{3})\s+galax(?:ies|y)\b/g,'$1$2gal galaxy').replace(/\p{M}/gu,'').replace(/₂/g,'2').replace(/α/g,' alpha ').replace(/β/g,' beta ').replace(/δ\s*cep(hei)?\b/g,' delta cep$1 ').replace(/\bco2\b/g,'carbon dioxide').replace(/\bh2o\b/g,'water').replace(/\bjwst\b/g,'webb').replace(/\bsgr a/g,'sagittarius a').replace(/\b(m|ngc|ic)\s+(?=\d)/g,'$1').replace(/\b(holes|oceans|stars|planets|moons|asteroids|pulsars|volcanoes|exoplanets|galaxies|comets|telescopes|orbits|supernovae|lenses|meteorites|missions)\b/g,w=>w==='volcanoes'?'volcano':w==='galaxies'?'galaxy':w==='lenses'?'lens':w.slice(0,-1)).replace(/[^a-z0-9]+/g,' ').trim();
const rows=all('.chapter .row').map(el=>({
 id:el.getAttribute('href').slice(5,-5),el,name:norm(el.querySelector('small').textContent),
 title:norm(el.querySelector('span').textContent),chapter:norm(el.closest('details').querySelector('h3').textContent),body:''
}));
const interactive=rows.filter(row=>row.el.querySelector('.model-note')).map(row=>{
 const {terms,pick,experiment,guide}=row.el.querySelector('.model-note').dataset;
 return {row,experiment,guide,gravity:guide==='gravity',terms:terms.split('|').map(norm),pick:Number(pick)};
}).sort((a,b)=>a.pick-b.pick);
const gravity=interactive.filter(item=>item.gravity);
const experimentsByArticle=interactive.filter(item=>item.experiment);
const guideFor=s=>/^(?:small worlds|small world)(?: path| trail| journey)?$/.test(s)?"smallworlds":/^tonight(?: s|s)? sky(?: path| trail| journey)?$/.test(s)?'stargaze':/^beneath the ice(?: path| trail| journey)?$/.test(s)?'ice':/^counting light(?: path| trail| journey)?$/.test(s)?'light':null;
const onShelf=s=>readingSets.has(s)||interactiveQuery(s)||!!guideFor(s)||experimentsByArticle.some(item=>item.terms.includes(s));
const interactiveQuery=s=>/^(?:interactive (?:article|read|reading|model)s?|hands on (?:article|read|reading)s?)$/.test(s);
const moonVoyageQueries=new Set([
 'moon voyage','moon tour','guided moon voyage','guided moon tour',
 'tour the moons','tour moons','voyage to the moons'
].map(norm));
const starPatternSubjects=[
 ['polaris','plough'],['north star','plough'],['plough','plough'],
 ['big dipper','plough'],['summer triangle','triangle']
];
const starPatternQueries=new Map(starPatternSubjects.flatMap(([subject,pattern])=>
 ['find ','find the ','locate ','locate the '].map(action=>[action+subject,pattern])
));
// Only explicit viewing-angle questions belong to the projection study.
const turnDisc=new Set(['tilt a galaxy','tilt galaxy','tilt the galaxy','turn a galaxy','turn galaxy','turn the galaxy','rotate a galaxy','rotate the galaxy','rotate galaxy','turn the disc','tilt a spiral galaxy','turn a spiral galaxy','rotate a spiral galaxy','where do the arms go']);
const discViews=new Set(['face on galaxy','face on spiral galaxy','face on spiral','edge on spiral','edge on spiral galaxy','compare galaxy views','galaxy inclination','inclination of a galaxy','inclination of a spiral galaxy','galaxy viewing angle','face on vs edge on','edge on vs face on','face on and edge on galaxy','face on vs edge on galaxy','edge on vs face on galaxy',norm('same stars different shape')]);
const swordGuide=new Set([
 'm42','messier 42','orion sword','orions sword','orion s sword','orion belt','orions belt','orion s belt',
 'find m42','find messier 42','find the orion nebula','how to find the orion nebula','the mist in the sword','orion finder'
]);
const journalQueries=new Set([
 'journal','void journal','journal 01','void journal 01','journal issue 01','void journal issue 01',
 'journal issue 1','void journal issue 1','a pulse in the dark','pulse in the dark'
]);
const pictureQuizQueries=new Set([
 'dust or gravity','picture quiz dust or gravity','void journal dust or gravity','dust or gravity quiz'
]);
const ringJournalQueries=new Set([
 'why do Saturn’s rings disappear','why do Saturn rings disappear','why do Saturns rings disappear',
 'Saturn’s rings edge-on','Saturn rings edge-on','Saturn’s rings seen edge-on',
 'edge-on Saturn’s rings','edge-on Saturn rings','edge-on view of Saturn’s rings',
 'Saturn ring edge-on model','Saturn rings edge-on model'
].map(norm));
const pairJournalQueries=new Set([
 'two lights at the bend','mizar','alcor','mizar and alcor','alcor and mizar',
 'mizar & alcor','alcor & mizar'
].map(norm));
const binocularFieldQueries=new Set([
 'will both stars fit','binocular field of view','merak and dubhe','dubhe and merak',
 'merak & dubhe','dubhe & merak','fit two stars','binocular true field'
].map(norm));
const meteorTraceQueries=new Set([
 'which trail doesn’t belong','which trail doesnt belong','which trail does not belong',
 'trace the trails','trace meteor trails','meteor radiant puzzle','perseid simulation','perseids simulation'
].map(norm));
// Match the two printable Journal resources by name. Keep general sky searches broad.
const printGuides=new Map();
for(const name of ['Orion','Orion’s Sword','Orion Sword','M42','M 42','Messier 42','Orion Nebula']){
 for(const kind of ['sheet','observing sheet','field sheet','finder chart','sketch sheet','printable chart','printable sheet']){
  printGuides.set(norm(name+' '+kind),'orion');
  printGuides.set(norm('print '+name+' '+kind),'orion');
 }
 for(const kind of ['chart','sheet','observing sheet','field sheet'])printGuides.set(norm('printable '+name+' '+kind),'orion');
}
for(const name of ['mizar','alcor','mizar and alcor','alcor and mizar','mizar & alcor','alcor & mizar','plough','big dipper']){
 for(const item of ['chart','charts','star chart','star charts']){
  for(const words of ['print '+name+' '+item,'printable '+name+' '+item,name+' printable '+item,name+' '+item+' printable'])
   printGuides.set(norm(words),'pair');
 }
}
printGuides.set('two printable star charts','pair');
for(const item of ['field sheet','observing sheet','observation sheet','observing log','worksheet','ring diagram','rings diagram']){
 for(const words of ['saturn '+item,'print saturn '+item,'printable saturn '+item,'saturn printable '+item,'saturn '+item+' printable'])
  printGuides.set(words,'rings');
}
const spotTemplate=$('#red-spot-result');
function spotQuery(term){
 if(!spotTemplate)return false;
 if(/^(?:jupiter grs|grs on jupiter|how deep do the roots of jupiter s great red spot reach)$/.test(term))return true;
 const target=term.replace(/^(?:show me|show|zoom in on|zoom into|how deep is|(?:the )?depth of|map of) /,'').replace(/^the /,'').replace(/ (?:depth|map)$/,'');
 return /^(?:great red spot|(?:jupiter(?: s|s)?|jovian) (?:great )?red spot|(?:great )?red spot (?:on|of) jupiter)$/.test(target);
}
function showSpot(slot){
 slot.classList.remove('world-choice');
 slot.hidden=false;
 if(!slot.querySelector('.spot-result'))slot.replaceChildren(spotTemplate.content.firstElementChild.cloneNode(true));
 const story=slot.querySelector('.spot-story');
 story.setAttribute('href','read-sol-red-spot-depth.html?q='+encodeURIComponent(queryLimit(q.value))+'#soundings');
}
// Generated from the atlas credit lines and the 21 existing Library destinations.
// Only a whole request for one portrait should displace a flight or a reading.
const atlasItems=new Map([["mercury",["Mercury","Illustrated map","sol-mercury-day"]],["venus",["Venus","Illustrated map","world-venus-superrotation"]],["earth",["Earth","Illustrated map","world-earthshine-crescent"]],["mars",["Mars","Illustrated map","sol-marsquake-path"]],["jupiter",["Jupiter","Illustrated map","world-jupiter-xray-pulse"]],["saturn",["Saturn","Illustrated map","sol-saturn-hexagon"]],["uranus",["Uranus","Artist’s model","world-uranus-starlight-rings"]],["neptune",["Neptune","Artist’s model","near-neptune-cloud-cycle"]],["moon",["The Moon","Illustrated map","moon"]],["phobos",["Phobos","Spacecraft mosaic","phobos"]],["deimos",["Deimos","Artist’s model","deimos"]],["io",["Io","Spacecraft mosaic","io"]],["europa",["Europa","Spacecraft mosaic","europa"]],["ganymede",["Ganymede","Spacecraft mosaic","ganymede"]],["callisto",["Callisto","Spacecraft mosaic","callisto"]],["titan",["Titan","Artist’s model","titan"]],["enceladus",["Enceladus","Cassini mosaic","enceladus"]],["mimas",["Mimas","Cassini mosaic","mimas"]],["miranda",["Miranda","Artist’s model","miranda"]],["ariel",["Ariel","Artist’s model","ariel"]],["triton",["Triton","Voyager 2 mosaic","triton"]]]);
// Match whole collection requests only. A single Moon atlas stays on Earth's Moon.
const collectionQuery=/^(?:4k (?:portraits|worlds|atlas|planets and moons)|(?:flight|worlds?|planet(?:ary)?|solar system|planets and moons) atlas|atlas of (?:worlds|planets|planets and moons)|(?:all )?(?:21 )?worlds (?:in )?4k|(?:all )?21 worlds|(?:all )?21 (?:4k )?portraits|(?:world|planet|planetary) portraits|planets and moons in 4k)$/;
function galleryPreview(link){
 link.className='atlas-gallery';
 const strip=document.createElement('i'),action=document.createElement('b');
 strip.setAttribute('aria-hidden','true');
 action.textContent='Choose a world';
 for(const id of ['jupiter','io','neptune']){
  const frame=document.createElement('i');
  if(!navigator.connection?.saveData){
   const img=document.createElement('img');
   img.alt='';img.width=256;img.height=256;img.decoding='async';
   img.onerror=()=>img.remove();
   img.onload=()=>frame.classList.add('ready');
   img.src='compass/discs/'+id+'.webp';
   frame.append(img);
  }
  strip.append(frame);
 }
 link.append(strip,action);
}
function atlasIntent(){
 const raw=queryLimit(q.value).toLowerCase().trim().replace(/[’']/g,"'").replace(/[?.!]$/,'')
  .replace(/\b4[\s-]*k\b/g,'4k').replace(/\s+/g,' ')
  .replace(/^(?:(?:please )?(?:open|find|view|see|show(?: me)?|go to) )?(?:the )?/,'')
  .replace(/\b(?:the |earth's )?moon\b/,'moon');
 if(collectionQuery.test(raw.replace(/^(?:browse|explore) (?:the )?/,'')))
  return ['8 planets · 13 moons','Worlds in 4K','worlds.html#choose-world',null,'gallery'];
 if(!/\b(?:4k|portrait|atlas|credits)\b/.test(raw))return;
 const label='(?:(?:4k )?(?:portrait(?: and (?:map )?credits)?|atlas(?: portrait)?|map credits|map and credits|portrait credits)|4k(?: (?:map|view|image))?)';
 const suffix=new RegExp("^([a-z]+)(?:'s)? (?:in )?("+label+")$").exec(raw);
 const prefix=!suffix&&new RegExp('^('+label+') (?:for |of )?(?:the )?([a-z]+)$').exec(raw);
 const id=suffix?.[1]||prefix?.[2],record=atlasItems.get(id);
 if(!record)return;
 const [name,kind,story]=record;
 return ['4K portrait',name,'worlds.html#'+id,story,'atlas',id,kind];
}
function atlasPreview(link,match){
 link.className='atlas-portrait';
 const disc=document.createElement('i'),kind=document.createElement('em'),action=document.createElement('b');
 disc.setAttribute('aria-hidden','true');
 kind.textContent=match[6];
 action.textContent='Open portrait & credits';
 if(!navigator.connection?.saveData){
  const photo=document.createElement('img');
  photo.alt='';photo.width=256;photo.height=256;photo.decoding='async';
  photo.onload=()=>disc.classList.add('ready');
  photo.onerror=()=>photo.remove();
  photo.src='compass/discs/'+match[5]+'.webp';
  disc.append(photo);
 }
 link.append(kind,action,disc);
}

const arcSubject=words=>/^(?:(?:the )?(?:meerkat )?radio arc|meerkat|(?:galactic cent(?:re|er) )?radio filaments?|meerkat (?:radio )?filaments?|(?:follow|trace|explore) (?:the )?radio arc)$/.test(words);
// Resolve complete designations before splitting the number into unrelated words.
const whirlNames=['m51','messier 51','messier51','whirlpool','whirlpool galaxy','the whirlpool galaxy'];
const whirlAliases=whirlNames.flatMap(name=>[name,...['nircam','miri','webb','compare'].flatMap(view=>[view+' '+name,name+' '+view])]);
function spiralBand(query){
 return query.split(' ').find(x=>x==='miri'||x==='nircam')||'mix';
}
function spiralEntry(slot){
 const band=spiralBand(resultQuery),address='read-far-m51-streaming.html?q='+encodeURIComponent(queryLimit(q.value))+'#'+(band==='mix'?'mix-50':band);
 const old=slot.querySelector('.whirl-intro');
 if(old?.dataset.whirl===band){old.querySelector('.whirl-link').href=address;return}
 const box=$('#portrait-51').content.firstElementChild.cloneNode(true);
 const link=box.querySelector('.whirl-link'),img=document.createElement('img'),mid=band!=='nircam';
 box.dataset.whirl=band;
 link.href=address;
 link.querySelector('small').textContent='M51 · Webb · '+(mid?'MIRI':'NIRCam')+' crop';
 link.querySelector('strong').textContent=band==='mix'?'Compare the spiral arms':mid?'See the dust in MIRI':'See the stars in NIRCam';
 img.alt='';
 img.width=1280;img.height=481;
 img.onerror=()=>img.remove();
 img.src=mid?'plates/potm2308d.jpg':'plates/potm2308b.jpg';
 link.prepend(img);
 slot.replaceChildren(box);
}
const m82Fields=['sky-m82-wind','sky-m82-magnetar-flare','beyond-sn2014j-cobalt'];
const m82Names=['m82','messier 82','messier82','ngc3034','cigar galaxy','the cigar galaxy'];
const m82Routes=new Map(m82Names.map(key=>[key,m82Fields]));
for(const [terms,ids] of [
 [['wind','outflow','galactic wind','starburst','webb','nircam','xrism'],[0]],
 [['flare','pulse','giant flare','magnetar','magnetar flare','gamma ray burst'],[1]],
 [['supernova','sn 2014j','sn2014j','cobalt'],[2]],
 [['gamma ray','gamma rays','integral'],[1,2]]
]){
 const selected=ids.map(i=>m82Fields[i]);
 for(const name of m82Names)for(const term of terms){
  m82Routes.set(name+' '+term,selected);
  m82Routes.set(term+' '+name,selected);
 }
}
for(const key of ['sn 2014j','sn2014j'])m82Routes.set(key,[m82Fields[2]]);
function offerM82(slot,query){
 const selection=m82Routes.get(query);
 if(!selection)return;
 const key=selection.join('.');
 let card=slot.querySelector('.m82-route');
 if(card?.dataset.route!==key){
  card=$('#portrait-82').content.firstElementChild.cloneNode(true);
  card.dataset.route=key;
  for(const a of card.querySelectorAll('[data-story]'))if(!selection.includes(a.dataset.story))a.remove();
  const image=card.querySelector('img');
  if(image){
   image.onerror=()=>image.remove();
   image.src='plates/potm2506a.jpg';
  }else card.querySelector('footer').remove();
  slot.replaceChildren(card);
 }
 const tail='?q='+encodeURIComponent(queryLimit(q.value));
 for(const a of card.querySelectorAll('[data-story]'))a.href='read-'+a.dataset.story+'.html'+tail;
}
// Only exact subjects bypass the large article index. Reuse the established Webb viewer routes.
const irisStops=[{"id":"sky-l1527-hourglass","name":"L1527","terms":["l1527","l 1527","hourglass protostar","webb hourglass","protostar l1527"],"key":"weic2219a","instrument":"NIRCam","credit":"NASA, ESA, CSA, and STScI, J. DePasquale (STScI)","img":"plates/weic2219a.jpg","width":1280,"height":1306},{"id":"sky-ic348-low-mass","name":"IC 348","terms":["ic 348","ic348","ic 348 cluster","ic348 cluster","star cluster ic 348"],"key":"weic2331a","instrument":"NIRCam","credit":"NASA, ESA, CSA, STScI, and K. Luhman (Penn State University) and C. Alves de Oliveira (European Space Agency)","img":"plates/weic2331a.jpg","width":1280,"height":1716},{"id":"sky-southern-ring-shapers","name":"Southern Ring Nebula","terms":["southern ring","southern ring nebula","ngc3132"],"key":"weic2207b","instrument":"NIRCam","credit":"NASA, ESA, CSA, STScI, and the Webb ERO Production Team","img":"plates/weic2207b.jpg","width":1280,"height":1192},{"id":"sky-m82-wind","name":"M82","terms":["m82","messier 82","messier82","cigar galaxy","the cigar galaxy","ngc3034"],"key":"potm2506a","instrument":"NIRCam","credit":"ESA/Webb, NASA & CSA, A. Bolatto","img":"plates/potm2506a.jpg","width":1280,"height":541},{"id":"sky-stephan-quintet-shock","name":"Stephan’s Quintet","terms":["stephan s quintet","stephan quintet","stephans quintet","hcg 92","hcg92"],"key":"weic2208b","instrument":"MIRI","credit":"NASA, ESA, CSA, and STScI","img":"plates/weic2208b.jpg","width":1280,"height":1073}];
const irisVariants={"hourglass-miri":{"key":"L1527-1","instrument":"MIRI","credit":"NASA, ESA, CSA, STScI","img":"plates/L1527-1.jpg","width":1280,"height":1019},"southern-ring-miri":{"key":"weic2207c","instrument":"MIRI","credit":"NASA, ESA, CSA, STScI, and the Webb ERO Production Team","img":"library/weic2207c.jpg","width":1306,"height":1133},"quintet-composite":{"key":"weic2208a","instrument":"NIRCam + MIRI","credit":"NASA, ESA, CSA, and STScI","img":"plates/weic2208a.jpg","width":1280,"height":1227}};
const irisTours=new Set(["through webb","through webb tour","through webb path","webb tour","jwst tour","webb trail","webb photo tour","webb images tour","webb path"]);
const irisTerms=new Map();
const irisIds=irisStops.map(s=>s.id);
const irisTemplate=$('#portrait-iris');
const irisIndex=term=>irisTerms.get(term);
const irisStep=value=>/^[1-5]$/.test(value)?Number(value)-1:0;
let irisPosition=0;
if(irisTemplate){
 const preview=$('.iris-preview');
 if(preview)preview.hidden=false;
 for(const term of irisTours)irisTerms.set(norm(term),['iris',irisIds,-1]);
 const modifiers=[
  ['nircam','near infrared','miri','mid infrared','disc','disk','waist','dust disc'],
  ['nircam','near infrared'],
  ['nircam','near infrared','miri','mid infrared','pair','central stars','white dwarf','rays','spokes'],
  [],
  ['miri','mid infrared','shock','shockwave','composite','foreground','nircam miri','miri nircam']
 ];
 for(const [i,stop] of irisStops.entries()){
  const record=['iris',[stop.id],i];
  for(const key of stop.terms){
   irisTerms.set(norm('through webb '+key),record);
   if(i===3)continue;
   irisTerms.set(norm(key),record);
   for(const mod of ['webb',...modifiers[i]]){
    irisTerms.set(norm(mod+' '+key),record);
    irisTerms.set(norm(key+' '+mod),record);
   }
  }
  if(i===0)for(const mod of ['nircam','miri'])irisTerms.set('hourglass '+mod,record);
 }
}
function irisHref(id){
 return 'read-'+id+'.html?q='+encodeURIComponent(queryLimit(q.value))+'&trail=webb';
}
function irisOffer(slot,record){
 const tour=record[2]===-1;
 const index=tour?irisPosition:record[2],stop=irisStops[index];
 const inspect=tour?null:webbView(resultQuery);
 const scene=inspect?.[2].split('#webb=')[1]?.split(',')[0];
 const variant=irisVariants[scene];
 const photo=variant||stop;
 let card=slot.querySelector('.iris-card');
 if(!card){
  card=irisTemplate.content.firstElementChild.cloneNode(true);
  const buttons=card.querySelectorAll('button');
  const move=amount=>{
   if(!card.isConnected||!irisTours.has(resultQuery))return;
   irisPosition=(irisPosition+amount+irisStops.length)%irisStops.length;
   irisOffer(slot,irisIndex(resultQuery));
   searchCopy?.reset();
   const href=searchPath(location.hash==='#chapters');
   try{history.replaceState({...history.state,irisPosition},'',href)}
   catch{try{history.replaceState({...history.state,irisPosition},'')}catch{}}
  };
  buttons[0].onclick=()=>move(-1);
  buttons[1].onclick=()=>move(1);
  card.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey||!irisTours.has(resultQuery))return;
   e.preventDefault();move(e.key==='ArrowLeft'?-1:1);
  };
  const art=card.querySelector('.iris-art');
  let start;
  art.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  art.addEventListener('touchcancel',()=>{start=null});
  art.addEventListener('touchend',e=>{
   if(!start||e.touches.length||!irisTours.has(resultQuery))return;
   const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
   start=null;
   if(Math.abs(dx)>=46&&Math.abs(dx)>2*Math.abs(dy)){
    if(e.cancelable)e.preventDefault();
    move(dx<0?1:-1);
   }
  },{passive:false});
  slot.replaceChildren(card);
 }
 const art=card.querySelector('.iris-art'),link=card.querySelector('.iris-read'),credit=card.querySelector('.iris-credit'),steps=card.querySelector('.iris-steps');
 const story='read-'+stop.id+'.html?q='+encodeURIComponent(queryLimit(q.value));
 const target=tour?irisHref(stop.id):story+(variant?'#rp-title':'');
 art.href=inspect?inspect[2]:target;
 art.querySelector('small').textContent=(inspect?'Inspect':tour?'Explore':'Read')+' · '+photo.instrument+' crop';
 art.querySelector('strong').textContent=stop.name;
 art.setAttribute('aria-label',inspect?'Inspect '+stop.name+' with Webb · '+inspect[1]:stop.name+' · Open the '+photo.instrument+' story');
 link.hidden=tour;
 link.href=variant?target:irisHref(stop.id);
 link.textContent=variant?'Read about this view':'Join the tour · '+(index+1)+' of 5';
 steps.hidden=!tour;
 steps.querySelector('span').textContent='Through Webb · '+(index+1)+' / 5';
 credit.href='https://esawebb.org/images/'+photo.key+'/';
 credit.textContent=photo.credit;
 if(card.dataset.key!==photo.key){
  card.dataset.key=photo.key;
  const missing=art.querySelector('.iris-missing');
  missing.hidden=true;
  art.querySelector('img')?.remove();
  const img=document.createElement('img');
  img.alt='';img.width=photo.width;img.height=photo.height;
  img.onerror=()=>{if(img.parentNode===art){img.remove();missing.hidden=false}};
  img.src=photo.img;
  art.prepend(img);
 }
}
const catalogueFields=[
 ['82',m82Fields,[...m82Routes.keys()]],
 ['51',['far-m51-streaming','path-herschel-petals'],whirlAliases],
 ['87',['sky-m87-polarisation'],['m87 s black hole','m87 black hole','black hole in m87','messier 87 black hole']],
 ['101',['far-m101-plume','deep-sn2023ixf-flash'],['pinwheel','pinwheel galaxy','the pinwheel galaxy']],
 ['104',['far-sombrero-clumps'],['sombrero','sombrero galaxy','the sombrero galaxy']]
];
const catalogueIndex=new Map();
for(const entry of catalogueFields){
 const [number,,aliases]=entry;
 for(const name of ['m'+number,'messier '+number,'messier'+number,...aliases])catalogueIndex.set(name,entry);
}
// Exact routes have their own reading list. Broader searches keep the other
// matches from the full text index, with a route into the observation first.
// The thumbnail is the existing five-band sky. Only the telescope opens a full band.
const skyViews={
 oldest:['Explore the oldest light','Full sky'],
 'signal-23':['Open K band (23 GHz)','23 GHz'],
 'signal-94':['Open W band (94 GHz)','94 GHz'],
 'signal-combined':['See the combined map','Combined']
};
function addSkyTerms(terms){
 for(const [letter,freq] of [['k','23'],['w','94']]){
  const units=[freq+' ghz',freq+'ghz',freq+' gigahertz'];
  const names=[...units,letter+' band',letter+' band map',letter+' map',letter];
  terms('signal-'+freq,[...units,...names.flatMap(n=>['wmap '+n,n+' wmap']),...units.flatMap(n=>['wmap '+n+' map','wmap '+letter+' band '+n,'microwave sky '+n])]);
 }
 terms('signal-23',['galactic foreground','galactic foregrounds','microwave foreground','microwave foregrounds','milky way microwaves','behind the milky way','milky way microwave emission','wmap foreground','wmap foregrounds','wmap frequencies','wmap bands','compare wmap bands','wmap comparison','wmap frequency comparison','wmap 23 vs 94 ghz','23 ghz vs 94 ghz']);
 terms('signal-combined',['wmap ilc','wmap ilc map','wmap combined','wmap combined map','wmap five bands combined','wmap internal linear combination']);
}
function tuneSky(row,key,send){
 const choices=['signal-23','signal-94','oldest'].filter(k=>k!==key).slice(0,2);
 if(row.dataset.main!==key){
  row.dataset.main=key;
  const label=document.createElement('span');
  label.textContent=key==='oldest'?'Compare':'Explore';
  row.replaceChildren(label,...choices.map(k=>{
   const link=document.createElement('a');
   link.textContent=skyViews[k][1];
   link.setAttribute('aria-label',skyViews[k][1]+(k==='oldest'?' · Explore the oldest light':' · Open the WMAP frequency comparison'));
   return link;
  }));
 }
 row.querySelectorAll('a').forEach((link,i)=>send(link,choices[i]));
}
const reachTemplate=$('#reach-template'),reachTerms=new Map();
const wideReach=new Set(['23 ghz','23ghz','23 gigahertz','94 ghz','94ghz','94 gigahertz','galactic foreground','galactic foregrounds','microwave foreground','microwave foregrounds','milky way microwaves','behind the milky way','milky way microwave emission','deep field','deep fields','cosmic microwave background','cosmic microwave background radiation','cmb']);
const earlyGalaxy='beyond-momz14-bright';
const reachViews={
 evidence:['NIRCam · F150W / F200W crops','Compare seven views of MoM-z14',[earlyGalaxy]],
 spectrum:['Webb · NIRSpec prism','Read the spectrum of MoM-z14',[earlyGalaxy]],
 field:['Webb · NIRCam crop','Open the Deep Field Telescope',[earlyGalaxy,'cosmos','field-moon-ruler']],
 galaxy:['Webb · NIRCam crop','Find MoM-z14',[earlyGalaxy,'cosmos']],
 closeup:['Webb · Inset crop','See MoM-z14 up close',[earlyGalaxy]],
 oldest:['WMAP · Microwave sky','Explore the oldest light',['cmb','deep-firas-temperature','deep-dasi-polarisation','sky-planck-ionised-fog']]
};
if(reachTemplate){
 for(const key of Object.keys(skyViews))reachViews[key]=['WMAP · Five bands combined',skyViews[key][0],reachViews.oldest[2]];
 const terms=(view,names)=>{for(const name of names)reachTerms.set(norm(name),view)};
 addSkyTerms(terms);
 terms('field',['deep field','deep fields','deepfield','deep field telescope','void telescope','web telescope','webb deep field','deep field telescope webb','webb deep field telescope','webb cosmos deep field','james webb deep field','james webb space telescope deep field','how far can we see','how far can webb see','edge of the universe','edge of the observable universe']);
 for(const name of ['mom z14','mom z 14','momz14','momz 14']){
  terms('galaxy',[name,'find '+name,'webb '+name,...['galaxy','image','locator','location'].map(word=>name+' '+word)]);
  const about=words=>words.flatMap(word=>[name+' '+word,word+' '+name,word+' of '+name,'webb '+name+' '+word]);
  terms('evidence',about(['filter','filters','seven filters','7 filters','nircam','nircam filters','photometry','evidence','filter comparison','F150W','F200W','F150W F200W']));
  terms('spectrum',about(['spectrum','spectra','prism spectrum','redshift','nirspec','nirspec spectrum','spectroscopy','lyman break']));
  terms('closeup',['close up of '+name,...['closeup','close up','inset','zoom'].map(word=>name+' '+word)]);
 }
 terms('oldest',['wmap','wmap map','wmap sky','wmap cmb','wilkinson microwave anisotropy probe','cmb','cmb map','cosmic microwave background','cosmic microwave background radiation','cosmic microwave background map','oldest light','the oldest light','oldest light in the universe','the oldest light in the universe','earliest light','microwave sky','how far back can we see']);
}
function reachOffer(slot,key){
 slot.hidden=false;
 slot.classList.remove('world-choice');
 const [instrument,title]=reachViews[key],map=Object.prototype.hasOwnProperty.call(skyViews,key),inset=key==='closeup';
 let card=slot.querySelector('.reach');
 const plate=map?'oldest':key;
 if(card?.dataset.view!==plate){
  card=reachTemplate.content.firstElementChild.cloneNode(true);
  card.dataset.view=plate;
  const art=card.querySelector('.reach-go'),[source,terms]=card.querySelectorAll('footer a');
  art.querySelector('small').textContent=instrument;
  art.querySelector('strong').textContent=title;
  source.href=map?'https://lambda.gsfc.nasa.gov/education/graphic_history/power_spectrum.html':inset?'https://esawebb.org/images/weic2603a/':'https://esawebb.org/images/weic2603c/';
  source.textContent=map?'NASA / WMAP Science Team':'NASA, ESA, CSA, STScI, R. Naidu (MIT), Image Processing: J. DePasquale (STScI)';
  if(map){
   terms.remove();
   const tools=document.createElement('div');
   tools.className='sky-tools';
   art.after(tools);
  }
  const print=key==='evidence'||key==='spectrum';
  if(print){
   source.href='https://arxiv.org/html/2505.11263v2#S1.F1';
   source.textContent='Rohan P. Naidu et al. (2026), Figure 1';
  }
  const photo=document.createElement('img');
  photo.alt='';photo.width=print?1177:map?720:1280;photo.height=print?820:map?360:533;
  photo.onerror=()=>{photo.remove();art.querySelector('.reach-failed').hidden=false};
  photo.src=print?'depth/mom-z14-figure1.png':'depth/'+(map?'map':inset?'guide':'field')+'-preview.jpg';
  art.querySelector('i').append(photo);
  slot.replaceChildren(card);
 }
 const base='deep-field.html?q='+encodeURIComponent(queryLimit(q.value))+'#';
 card.querySelector('.reach-go').href=base+key;
 if(map){
  card.querySelector('strong').textContent=title;
  tuneSky(card.querySelector('.sky-tools'),key,(link,target)=>link.href=base+target);
 }
}
function catalogueView(query){
 const record=irisIndex(query)||catalogueIndex.get(query);
 return record&&document.getElementById('portrait-'+record[0])?record:null;
}
function offerPortrait(slot,record){
 slot.classList.remove('world-choice');
 slot.hidden=false;
 if(record[0]==='iris'){irisOffer(slot,record);return}
 if(record[0]==='82'){offerM82(slot,resultQuery);return}
 if(record[0]==='51'){spiralEntry(slot);return}
 if(slot.firstElementChild?.dataset.messier===record[0])return;
 const frame=document.getElementById('portrait-'+record[0]).content.firstElementChild.cloneNode(true);
 slot.replaceChildren(frame);
}
const titleOnly=query=>(reachTerms.has(query)&&!wideReach.has(query))||!!catalogueView(query)||arcSubject(query)||filmOnly(query)||!!atlasIntent()||(airQuestion(query)&&!airTopic(query))||(eclipseLesson(query)&&!eclipseTopic(query))||spotQuery(query)||directSignals.has(query)||e21Names.has(query)||replayOnly.has(query)||turnDisc.has(query)||discViews.has(query)||swordGuide.has(query)||printGuides.has(query)||onShelf(query)||moonVoyageQueries.has(query)||starPatternQueries.has(query)||journalQueries.has(query)||pictureQuizQueries.has(query)||ringJournalQueries.has(query)||pairJournalQueries.has(query)||binocularFieldQueries.has(query)||meteorTraceQueries.has(query);
const pathQuery=s=>/^invisible gravity(?: path| trail)?$/.test(s);
let resultQuery='';
// The interactive catalogue and its search results open the same exercise.
const exerciseRoutes=new Map(all('#model-reads .g-index a[href]').map(a=>{
 const href=a.getAttribute('href');
 return [href.split(/[?#]/)[0],href];
}));
// Resolve only precise activity names. The visible shelf owns the order and deep links.
const readingSets=new Map(),readingNames=new Map();
{
 const index=new Map(interactive.map(({row})=>[row.el.getAttribute('href'),row]));
 const register=(selector,names)=>{
  const group=all(selector).map(a=>index.get(a.getAttribute('href').split(/[?#]/)[0]));
  if(!group.length||!group.every(Boolean))return;
  const label=names[0].replace('the inner','Inner').replace(/^./,c=>c.toUpperCase()).replace('solar system','Solar System');
  for(const name of names){
   readingSets.set(norm(name),group);
   readingNames.set(norm(name),label);
  }
 };
 register('#sky-practice a',['observing practice','observing exercises']);
 register('#signals a',['signals and motion','signals & motion']);
 // Keep the sky finder beside the double star, with the named article first.
 const albireo=['read-deep-albireo-pair.html','read-field-triangle-neighbours.html'].map(href=>index.get(href));
 if(albireo.every(Boolean)){
  readingSets.set('albireo',albireo);
  readingNames.set('albireo','Albireo');
 }
 register('#solar-readings a',['the inner solar system','inner solar system','sun & planets','sun and planets']);
 register('#sky-practice a:is([href$="#camera-roll"],[href$="#catch-jump"],[href$="#charge-trap"])',
  ['detector lab','detector experiments','detector exercises']);
}

// Resolve a printed exercise title to its own shelf link, including the trail and step.
// A future duplicate title must fall through to normal search.
const namedExercises=new Map();
{
const byPath=new Map(rows.map(row=>[row.el.getAttribute('href'),row]));
for(const a of all('#model-reads .g-index a[href]')){
 const title=a.querySelector(':scope > span')?.textContent.trim(),key=norm(title||'');
 const href=a.getAttribute('href'),base=href.split(/[?#]/)[0];
 const row=byPath.get(base);
 if(!key||!row)continue;
 namedExercises.set(key,namedExercises.has(key)?null:{title,row,href});
}
}
// Mission identifiers and prompts can open their diagrams without the full article index.
const ioPrompts=['test what s inside io','test whats inside io','test what is inside io','which io would flex more','test io s interior','test ios interior','io tidal response','io s tidal response','i57','i58','i 57','i 58','i57 i58','i57 and i58','juno i57','juno i58','io i57','io i58','i57 flyby','i58 flyby'];
const radarPrompts=['trace a pulse','trace cassini s radar pulse',...(experimentsByArticle.find(item=>item.experiment==='echo-path')?.terms||[]),'how did radar see through titan s haze','trace cassinis radar pulse','trace a radar echo','tilt the ground','titan s radar echo','titan radar pulse'];
// The photograph and the ice model answer different questions. Accept only
// these complete normalized phrases, even with the article index loaded.
const mirandaViews=new Map();
for(const phrase of ['pia01490','pia 01490','miranda pia01490','pia01490 miranda','voyager 2 miranda','miranda voyager 2','miranda mosaic','miranda voyager 2 mosaic','voyager 2 s mosaic of miranda','miranda photo','miranda chevron','miranda s chevron','chevron on miranda','find the chevron','miranda grooves'])
 mirandaViews.set(phrase,'chevron');
for(const phrase of ['miranda craters','miranda s craters','craters on miranda','miranda cratered plains'])
 mirandaViews.set(phrase,'craters');
for(const phrase of ['stretch the ice','can solid ice stretch','miranda ice model','miranda ice shell model','miranda ice flow','miranda s ice shell','miranda ice shell','miranda convection','ice convection on miranda'])
 mirandaViews.set(phrase,'ice');
function previewMiranda(link,view){
 const model=view==='ice';
 link.className='flyby-record miranda-preview '+(model?'ice-preview':'voyager-preview');
 const hint=document.createElement('em');
 if(model){
  // A schematic of warm solid ice rising between the two reference marks.
  const cross=document.createElementNS('http://www.w3.org/2000/svg','svg');
  cross.setAttribute('viewBox','0 0 340 112');
  cross.setAttribute('aria-hidden','true');
  cross.setAttribute('focusable','false');
  cross.innerHTML='<defs><linearGradient id="miranda-frost" x2="0" y2="1"><stop stop-color="#def3ff"/><stop offset=".14" stop-color="#568eb2"/><stop offset=".47" stop-color="#233958"/><stop offset="1" stop-color="#201a30"/></linearGradient><radialGradient id="miranda-rise" cy=".85" r=".85"><stop stop-color="#ffcd7d"/><stop offset=".55" stop-color="#de743d"/><stop offset="1" stop-color="#b34853" stop-opacity=".04"/></radialGradient></defs>'+
   '<path fill="url(#miranda-frost)" d="M0 39Q40 43 75 33T134 29L154 22L170 26L187 21L228 30Q279 32 340 41V112H0Z"/>'+
   '<path fill="url(#miranda-rise)" d="M10 112Q104 105 116 70C134 14 207 14 224 70Q236 105 330 112Z"/>'+
   '<path d="M0 39Q40 43 75 33T134 29L154 22L170 26L187 21L228 30Q279 32 340 41" fill="none" stroke="#e4faff" stroke-width="2"/>'+
   '<g fill="#ffcf7b" stroke="#1e1c31" stroke-width="2"><circle cx="118" cy="28" r="6"/><circle cx="222" cy="29" r="6"/></g>';
  link.append(cross);
  hint.textContent='Raise the warmer ice and watch the gold markers move apart.';
 }else{
  const strip=document.createElement('div');
  strip.className='miranda-pair '+view;
  strip.setAttribute('aria-hidden','true');
  for(let i=0;i<2;i++){
   const frame=document.createElement('div'),image=new Image(1581,1600);
   image.alt='';image.decoding='sync';
   image.src='meridian/PIA01490.jpg';
   frame.append(image);strip.append(frame);
  }
  link.append(strip);
  hint.textContent='NASA/JPL/USGS · PIA01490';
 }
 link.append(hint);
}
const directSignals=new Set([...mirandaViews.keys(),...ioPrompts,...radarPrompts]);
const insideIo=new Set([...ioPrompts,'inside io','juno at io','io gravity','io magma ocean','io s magma ocean','io juno','juno io','juno gravity at io','juno io gravity','io flyby','juno flyby of io','juno io flyby','io s interior','io interior']);
const titanRadar=new Set([...radarPrompts,'titan radar','titan s radar','cassini radar at titan','cassini titan radar','titan cassini radar','radar at titan','radar on titan','radar echo','cassini radar pulse','titan haze','titan s haze']);
function drawSignal(link,world){
 const io=world==='io';
 link.className='flyby-record signal signal-'+world;
 // The cutaways and ray paths are illustrations. No user text enters the SVG.
 const art=document.createElementNS('http://www.w3.org/2000/svg','svg');
 art.setAttribute('viewBox','0 0 300 92');
 art.setAttribute('aria-hidden','true');
 art.setAttribute('focusable','false');
 if(io){
  art.innerHTML='<defs><radialGradient id="s-shell" cx=".28" cy=".26" r=".78"><stop stop-color="#fff5bc"/><stop offset=".4" stop-color="#f3ae49"/><stop offset=".7" stop-color="#a84b1e"/><stop offset="1" stop-color="#381820"/></radialGradient><radialGradient id="s-mantle"><stop stop-color="#ffdf88"/><stop offset=".26" stop-color="#db5f2b"/><stop offset=".28" stop-color="#4a2629"/><stop offset=".84" stop-color="#903f26"/><stop offset="1" stop-color="#e1a067"/></radialGradient></defs>'+
   '<path d="M0 46H300" stroke="#ffc281" opacity=".32" stroke-dasharray="1 5"/>'+
   [83,217].map((x,i)=>'<g transform="translate('+x+' 46)"><circle r="39" fill="url(#s-shell)" stroke="#ffcb75"/>'+
   '<path d="M-27-22l8-7 11 4-3 6-11 1ZM-38 1l6-4 9 6-5 3ZM-18 16l7-2 8 7-5 11-10-6Z" fill="#913324" opacity=".67"/><circle cx="-17" cy="-7" r="3" fill="#56212a"/>'+
   '<path d="M0-39A39 39 0 0 1 0 39Z" fill="url(#s-mantle)"/>'+
   (i?'<path d="M0-33A33 33 0 0 1 0 33" stroke="#ff6023" stroke-width="6" fill="none"/><path d="M0-33A33 33 0 0 1 0 33" stroke="#fff18c" stroke-width="2" fill="none"/>':'')+
   '<path d="M0-39V39" stroke="#ffd38e"/></g>').join('');
 }else{
  art.innerHTML='<defs><linearGradient id="s-ice" x2="0" y2="1"><stop stop-color="#ffc883"/><stop offset=".19" stop-color="#ae5024"/><stop offset="1" stop-color="#281821" stop-opacity="0"/></linearGradient></defs>'+
   '<path d="M9 70Q150 32 291 70M2 66Q150 27 298 66" stroke="#e59749" fill="none" opacity=".34"/>'+
   '<path d="M0 87L20 77 39 79 55 68 62 73 92 63 118 72H181L203 64 211 67 235 58 264 77 273 74 300 88V92H0Z" fill="url(#s-ice)"/>'+
   '<g transform="translate(70 16) rotate(35)"><path d="M-24 0H24M0-11V5" stroke="#efbe6f" stroke-width="2"/><path d="M-15-6H15Q0 11-15-6" fill="#fff4cc"/><rect width="10" height="6" x="-5" y="2" fill="#ffba63"/></g>'+
   '<path d="M77 21L150 72" stroke="#ffdfad" stroke-width="2"/><path d="M150 72L228 18" stroke="#93f1fc" stroke-dasharray="5 4" stroke-width="2"/>'+
   '<path d="M115 42l1 8-9 1Z" fill="#ffdfad"/><path d="M219 17l10 0-4 9Z" fill="#93f1fc"/><circle cx="150" cy="72" r="4" fill="#fff8d6"/>';
 }
 const hint=document.createElement('em');
 hint.textContent=io?'Choose a model, then check Juno’s measurement.':'Tilt the ground to send the pulse back to Cassini.';
 link.append(art,hint);
}
const e21Names=new Set(['track a minute of flight','replay cassini s flyby','replay cassinis flyby',"a moon in a minute", "moon in a minute", "cassini e21", "e21", "e 21", "enceladus e21", "cassini at enceladus", "cassini enceladus", "cassini enceladus flyby", "cassini s enceladus flyby", "enceladus flyby", "enceladus flyby replay", "cassini flight data", "cassini plume flyby"]);
const replayOnly=new Set(['replay galileo s flyby','replay galileos flyby','18 seconds apart','eighteen seconds apart','replay the flyby','replay galileo','orb26 eur ephio','orb26 eur ephio tab','e26','e 26']);
const flybyNames=new Set([...replayOnly,
 'galileo at europa',
 'galileo flyby','galileo europa','galileo europa flyby','galileo s europa flyby','galileo flyby of europa',
 'europa flyby','europa flyby replay','galileo magnetometer','galileo flight data','galileo orbit 26',
 'galileo e26','europa e26'
]);
// A simplified trace of the measured signal. Its 37 vertices use the same times
// and field magnitude scale as the full 361-sample chart in the Europa story.
function drawFlyby(link,encounter){
 link.className='flyby-record';
 const ns='http://www.w3.org/2000/svg',plot=document.createElementNS(ns,'svg');
 plot.setAttribute('viewBox','0 0 300 64');plot.setAttribute('preserveAspectRatio','none');
 plot.setAttribute('aria-hidden','true');
 const path=document.createElementNS(ns,'path');
 // E21 preview shows centre range over five minutes.
 path.setAttribute('d',encounter==='E21'?'M0 4L10 8.19L20 12.37L30 16.54L40 20.68L50 24.79L60 28.87L70 32.91L80 36.9L90 40.8L100 44.6L110 48.25L120 51.69L130 54.78L140 57.37L150 59.2L160 59.99L162 60L170 59.57L180 58.05L190 55.67L200 52.72L210 49.38L220 45.79L230 42.03L240 38.15L250 34.19L260 30.17L270 26.1L280 21.99L290 17.86L300 13.7':'M0 11.1L24.2 10.2L40 10.7L55 10.2L74.2 8.2L98.3 6.9L105 4.1L105.8 4.2L107.5 6.1L110 11.6L110.8 15.8L111.7 25.7L112.5 36.9L113.3 54.9L114.2 60.7L115 52L116.7 27.1L117.5 17.3L118.3 12.4L119.2 10.7L120.8 11.3L124.2 7.2L125 7L130 9L132.5 7.6L134.2 9L136.7 9.2L150 6.7L167.5 6.1L190.8 12.2L218.3 17L232.5 20.6L242.5 22.1L248.3 21.6L257.5 22L276.7 24.6L300 24.3');path.setAttribute('vector-effect','non-scaling-stroke');
 plot.append(path);link.append(plot);
 const hint=document.createElement('em');
 hint.textContent=encounter==='E21'?'Distance to Enceladus’s centre · 5 min':'2 minutes of flight data · 361 readings';
 link.append(hint);
}
function resultHref(row){
 if(row.id==='ring-study')return row.el.getAttribute('href');
 const query=resultQuery;
 const context='?q='+encodeURIComponent(queryLimit(q.value));
 if(irisIndex(query)?.[2]===-1&&irisIds.includes(row.id))return irisHref(row.id);
 if(row.id==='far-m51-streaming'&&catalogueView(query)?.[0]==='51'){
  const band=spiralBand(query);
  return row.el.getAttribute('href')+context+(band==='mix'?'':'#'+band);
 }
 const exact=namedExercises.get(query);
 if(exact?.row===row)return exact.href.replace(/^[^?#]+/,base=>base+context).replace(/\?trail=/,'&trail=');
 if(interactiveQuery(query)||readingSets.has(query)){
  const route=exerciseRoutes.get(row.el.getAttribute('href'));
  if(route)return route.replace(/^[^?#]+/,base=>base+context).replace(/\?trail=/,'&trail=');
 }
 const visit=experimentsByArticle.find(item=>item.row===row&&(
  interactiveQuery(query)||item.terms.includes(query)||item.guide===guideFor(query)
 ));
 if(visit)return row.el.getAttribute('href')+context+(visit.guide?'&trail='+visit.guide:'')+'#'+visit.experiment;
 const guided=pathQuery(query)&&gravity.some(item=>item.row===row);
 const pitch=row.id==='waves'&&gravity.some(item=>item.row===row&&item.terms.includes(query));
 return row.el.getAttribute('href')+context+(guided?'&trail=gravity':'')+(pitch?'#pitch':'');
}
let status='idle',limit=24,matched=[];
const outerTitle=query=>/^beyond jupiter(?: path| trail| journey)?$/.test(query);
function getText(){
 const term=norm(q.value);
 if(flightTarget(term)||outerTitle(term)||titleOnly(term)||plutoMoons()||moonNames(term))return;
 if(status==='ready'||status==='pending')return;
 status='pending';
 const script=document.createElement('script');
 const fail=()=>{status='failed';script.remove();search()};
 script.src='parallax/words.js?v=tycho1';
 script.onerror=fail;
 script.onload=()=>{
  const index=window.voidWords;
  if(!index||rows.some(r=>typeof index[r.id]!=='string')){fail();return}
  for(const row of rows)row.body=norm(index[row.id]);
  delete window.voidWords;status='ready';script.remove();search();
 };
 document.head.append(script);
}
let returnHref=null;
function restoreResultFocus(){
 if(!returnHref)return;
 requestAnimationFrame(()=>{
  if(!returnHref)return;
  const found=[...document.querySelectorAll('#light-choice a,#jump[data-timing] a,#results a,#next-destination')].find(a=>a.offsetWidth&&a.getAttribute('href')===returnHref);
  // Full-text results can arrive after pageshow or replace the initial list.
  if(status==='pending'&&!found?.closest('#jump'))return;
  returnHref=null;
  if(found?.parentElement===results&&resumeTrail&&(document.activeElement===document.body||document.activeElement===found)){
   const href=found.getAttribute('href');
   if(resumeTrail(matched.find(row=>resultHref(row)===href)))return;
  }
  if(found?.offsetWidth&&document.activeElement===document.body){
   found.focus({preventScroll:true});
   const box=found.getBoundingClientRect();
   if(box.top>=innerHeight||box.bottom<=0)found.scrollIntoView({block:'nearest',behavior:'instant'});
  }
 });
}
// Full text can arrive between Tab and Enter. Keep the selected article in
// the list even when the best matches now cover more words from the query.
let earlier=null,promoted=0;
function keepReading(link){
 earlier=null;
 if(!link||!q.value.trim())return;
 const row=rows.find(r=>resultHref(r)===link);
 if(!row)return;
 const index=matched.indexOf(row);
 if(index<0){earlier=row;matched.splice(promoted,0,row)}
 else if(index>=limit)limit=Math.ceil((index+1)/24)*24;
}
// An article's Library link returns to the list. Use its name only to
// identify an existing search result, never as a navigation target.
function previousResult(here,ref){
 if(!ref||!/^https?:$/.test(here.protocol)||here.hash!=='#chapters')return null;
 const params=new URLSearchParams(here.search),term=params.get('q');
 if(!term?.trim()||term.length>100||[...params].length!==1)return null;
 let url;
 try{url=new URL(ref)}catch{return null}
 if(url.origin!==here.origin||url.username||url.password||url.hash||url.searchParams.get('q')!==term)return null;
 const file=url.pathname.split('/').pop();
 if(!/^read-[a-z0-9-]+\.html$/.test(file)||url.pathname!==new URL(file,here.href).pathname)return null;
 const row=rows.find(item=>item.el.getAttribute('href')===file);
 return row?{row,term,search:url.search}:null;
}
let place=previousResult(location,document.referrer);
function showReadingPlace(){
 if(!place)return;
 const {row,term,search}=place;
 let marker=$('#reading-place');
 const index=matched.indexOf(row);
 if(q.value!==term||index<promoted||row===earlier||status==='pending'||new URL(resultHref(row),location.href).search!==search){
  marker?.remove();
  if(q.value!==term)place=null;
  return;
 }
 if(!marker){
  const slot=$('#reader-marker');
  if(!slot)return;
  marker=slot.content.firstElementChild.cloneNode(true);
  marker.querySelector('strong').textContent=row.el.querySelector('small').textContent;
  marker.onclick=()=>{
   const i=matched.indexOf(row);
   if(i<promoted||q.value!==term)return;
   if(resumeTrail?.(row))return;
   if(i>=limit){limit=Math.ceil((i+1)/24)*24;draw()}
   const link=results.children[i-promoted];
   if(!link||link.getAttribute('href')!==resultHref(row))return;
   link.setAttribute('data-place','');
   link.focus({preventScroll:true});
   link.scrollIntoView({block:link.offsetHeight>innerHeight?'start':'center',behavior:'instant'});
  };
  slot.before(marker);
 }
 if(!marker.dataset.world) marker.querySelector('small').textContent='Jump to result '+(index-promoted+1);
}
// Keep the chosen world and the lunar example in the ordinary article list.
// Their original links, question counts and return positions stay together.
function boundaryReadings(world){
 if(!world){delete results.dataset.boundary;return}
 const id=world.toLowerCase();
 results.dataset.boundary=id;
 const lead=id==='moon'?['fly-lunar-x']:[id,'fly-lunar-x'];
 const readings=lead.map(key=>rows.find(row=>row.id===key)).filter(Boolean);
 matched=[...new Set([...readings,...matched])];
}
function boundaryPortrait(link,row,world){
 const example=row.id==='fly-lunar-x';
 if(!example&&row.id!==world)return;
 const id=example?'moon':world;
 link.dataset.daylight=id;
 const label=link.querySelector('small');
 if(!example)label.prepend('Explore ');
 else{
  if(world!=='moon')label.textContent='Moon · Day and night';
  const note=document.createElement('em');
  note.className='model-note rim-light';
  note.textContent='Interactive · Light a crater';
  link.append(note);
 }
 if(navigator.connection?.saveData)return;
 const image=document.createElement('img');
 image.width=image.height=96;image.alt='';image.decoding='async';
 image.onerror=()=>image.remove();
 image.src='compass/discs/'+id+'.webp';
 link.append(image);
}
// These portraits identify an article's world, not a feature on its surface.
// Keep just one portrait per subject in a list. The question stays the link.
const articleWorlds=new Map();
for(const [world,articles] of Object.entries({"mercury":"mercury sol-mercury-hollows terrain-mercury-ghost-rims terrain-mercury-magnesium-province terrain-nathair-facula terrain-pantheon-fossae world-caloris-antipode world-mercury-carbon world-mercury-scarps","venus":"venus near-venus-cold-collar near-venus-moving-edge sol-venus-vent terrain-maxwell-radar-line terrain-venus-pancake-domes world-venus-tessera world-venus-vortex","earth":"earth near-agulhas-rings world-pacific-tsunami world-plankton-colours near-fundy-resonance world-freeboard near-greenland-dark-ice world-columbia-front world-antarctic-meteorites near-antarctic-hidden-lakes","mars":"mars near-mars-seasonal-streaks near-martian-twilight-clouds sol-jezero-flood sol-mars-dust terrain-bagnold-large-ripples terrain-mars-north-spirals terrain-mars-south-dry-ice terrain-mawrth-clay-stack terrain-nili-carbonates terrain-noctis-mineral-pockets terrain-olympus-aureole world-martian-spiders world-valles-landslides world-medusae-echoes near-mars-basal-echo","jupiter":"jupiter sol-red-spot-depth sol-jupiter-dilute terrain-jupiter-fading-belt terrain-jupiter-great-blue-spot terrain-jupiter-great-cold-spot terrain-jupiter-upper-jet world-jupiter-equator-ammonia","saturn":"saturn near-saturn-string-pearls sol-saturn-hexagon sol-saturn-storm terrain-saturn-polar-heat","uranus":"uranus near-uranus-august-storms sol-uranus-polar-cap","neptune":"neptune near-neptune-cloud-cycle sol-neptune-shadows terrain-neptune-southern-warmth terrain-neptune-true-colour world-neptune-infrared-clouds","moon":"moon terrain-aristarchus-mantle terrain-compton-belkovich terrain-hadley-lava terrain-ina-young-or-old terrain-orientale-rings terrain-schrodinger-canyons terrain-tycho-melt world-farside-basalt world-lunar-scarps world-reiner-gamma world-tranquillitatis-pit","phobos":"phobos","deimos":"deimos","io":"io sol-io-hotspots terrain-io-lake-margins","europa":"europa near-europa-salt-colour terrain-europa-ridge-pairs near-europa-oxygen-flow sol-europa-carbon terrain-europa-peroxide","ganymede":"ganymede near-ganymede-salt-patches terrain-uruk-sulcus sol-ganymede-rocking","callisto":"callisto sol-callisto-craters","titan":"titan near-titan-detached-haze sol-titan-sand terrain-titan-cold-cloud terrain-titan-magic-island world-kraken-glint near-titan-tide-delay near-titan-receding-orbit","enceladus":"enceladus terrain-enceladus-shell-rock near-enceladus-ocean-phosphate near-enceladus-tidal-brightness","mimas":"mimas","miranda":"miranda","ariel":"ariel","triton":"triton terrain-triton-cantaloupe"})){
 for(const id of articles.split(' '))articleWorlds.set(id,world);
}
const portraitObserver=window.IntersectionObserver&&new IntersectionObserver(entries=>{
 for(const {target:link,isIntersecting} of entries){
  if(!isIntersecting||!link.isConnected)continue;
  portraitObserver.unobserve(link);
  const arrow=link.querySelector('b');
  if(!arrow||arrow.querySelector('img')||navigator.connection?.saveData)continue;
  const img=document.createElement('img');
  img.width=img.height=96;img.alt='';img.decoding='async';img.fetchPriority='low';
  img.onload=()=>{
   if(!link.isConnected)return;
   const tip=document.createElement('i');
   tip.textContent=arrow.textContent;
   arrow.replaceChildren(img,tip);
  };
  img.src='compass/discs/'+link.dataset.orb+'.webp';
 }
},{rootMargin:'90px 0px'});
let portraitTimer;
function pictureResults(){
 if(!portraitObserver)return;
 clearTimeout(portraitTimer);
 portraitObserver.disconnect();
 if(navigator.connection?.saveData||results.matches('[data-moons],[data-boundary],[data-collection]'))return;
 const seen=new Set(),pending=[];
 for(const link of results.children){
  if(!link.matches('.row:not(.exact-activity)'))continue;
  const id=/^read-([a-z0-9-]+)\.html(?:[?#]|$)/.exec(link.getAttribute('href'))?.[1];
  const world=articleWorlds.get(id);
  if(!world||seen.has(world))continue;
  seen.add(world);
  link.dataset.orb=world;
  if(!link.querySelector('b img'))pending.push(link);
 }
 // Typing can redraw the entire list several times before a query settles.
 if(pending.length)portraitTimer=setTimeout(()=>{
  for(const link of pending)if(link.isConnected)portraitObserver.observe(link);
 },120);
}
// Navigate the matching questions without filtering or reordering the Library.
const worldJump=$('#world-jump'),worldBar=document.createElement('div');
worldBar.id='world-trail';
const worldControl=(key,text)=>{
 const button=document.createElement('button');
 button.type='button';button.id='world-'+key;button.textContent=text;
 return button;
};
const worldBack=worldControl('return','↑ Worlds'),worldPrev=worldControl('prev','‹'),worldNext=worldControl('next','›');
worldBack.setAttribute('aria-label','Worlds · Return to Jump by world');
const worldPosition=document.createElement('span');
worldPosition.id='world-position';
const worldSteps=document.createElement('div');
worldSteps.append(worldPosition,worldPrev,worldNext);
function clearWorld(){
 const last=worldBar.nextElementSibling;
 if(last){
  last.removeAttribute('data-place');
  last.removeAttribute('aria-describedby');
 }
 worldBar.remove();
}
let resumeTrail;
function showWorldJump(){
 resumeTrail=null;
 if(!worldJump)return;
 worldJump.hidden=true;
 worldJump.open=false;
 worldJump.ontoggle=null;
 const grid=worldJump.querySelector('div');
 grid.replaceChildren();
 if(!q.value.trim()||status==='pending'||promoted||!$('#jump').hidden||
    results.matches('[data-moons],[data-boundary],[data-collection]'))return;
 const groups=new Map();
 matched.forEach((row,i)=>{
  const world=articleWorlds.get(row.id);
  if(!world||row===earlier)return;
  if(!groups.has(world))groups.set(world,[]);
  groups.get(world).push(i);
 });
 if([...groups.values()].filter(indices=>indices[0]<24).length<3)return;
 const marker=$('#reading-place');
 const label=world=>world==='moon'?'The Moon':world[0].toUpperCase()+world.slice(1);
 function visit(world,step){
  const indices=groups.get(world),i=indices?.[step],row=matched[i];
  if(!row||articleWorlds.get(row.id)!==world)return false;
  clearWorld();
  if(i>=limit){limit=Math.ceil((i+1)/24)*24;draw()}
  const link=results.children[i];
  if(!link||link.getAttribute('href')!==resultHref(row))return false;
  // Exchange the bookmark for the chooser only after a successful return.
  if(marker?.isConnected){marker.remove();place=null}
  worldJump.hidden=false;
  worldJump.open=false;
  link.setAttribute('data-place','');
  worldBack.onclick=()=>{
   clearWorld();
   worldJump.open=true;
   fill();
   const btn=grid.querySelector('[data-world="'+world+'"]');
   btn.focus({preventScroll:true});
   btn.scrollIntoView({block:'center',behavior:'instant'});
  };
  worldBar.replaceChildren(worldBack);
  if(indices.length>1){
   const name=label(world);
   worldPosition.textContent=name+' · '+(step+1)+' of '+indices.length;
   link.setAttribute('aria-describedby',worldPosition.id);
   for(const [button,direction,word] of [[worldPrev,-1,'Previous'],[worldNext,1,'Next']]){
    const next=step+direction;
    button.disabled=indices[next]===undefined;
    button.setAttribute('aria-label',word+' question about '+name);
    button.onclick=()=>visit(world,next);
   }
   worldBar.append(worldSteps);
  }
  link.before(worldBar);
  link.focus({preventScroll:true});
  if(link.offsetHeight+2*worldBar.offsetHeight+12>innerHeight)
   worldBar.scrollIntoView({block:'start',behavior:'instant'});
  else link.scrollIntoView({block:'center',behavior:'instant'});
  return true;
 }
 // Re-derive membership and position from the current result list, never the URL.
 resumeTrail=row=>{
  if(!row||row===earlier)return false;
  const world=articleWorlds.get(row.id);
  const step=groups.get(world)?.indexOf(matched.indexOf(row));
  return step>=0&&visit(world,step);
 };
 if(marker&&place){
  const world=articleWorlds.get(place.row.id),indices=groups.get(world);
  const i=matched.indexOf(place.row),step=indices?.indexOf(i);
  if(step>=0&&indices.length>1){
   const name=label(world),progress=(step+1)+' of '+indices.length;
   marker.dataset.world=world;
   marker.querySelector('small').textContent='Result '+(i+1)+' · '+name+' '+progress;
   marker.setAttribute('aria-label','Jump to result '+(i+1)+', '+name+' '+progress+', '+marker.querySelector('strong').textContent);
   if(!navigator.connection?.saveData&&!marker.querySelector('img')){
    const img=document.createElement('img');
    img.alt='';img.width=img.height=38;img.decoding='async';
    img.onload=()=>{
     if(marker.isConnected&&marker.dataset.world===world&&!marker.querySelector('img'))marker.prepend(img);
    };
    img.src='compass/discs/'+world+'.webp';
   }
  }
 }
 worldJump.hidden=!!marker;
 worldJump.querySelector('span').textContent=groups.size;
 worldJump.ontoggle=fill;
 function fill(){
  if(!worldJump.open||grid.childElementCount)return;
  for(const [world,indices] of groups){
   const btn=document.createElement('button'),rank=document.createElement('small');
   const total=indices.length;
   btn.type='button';
   btn.dataset.world=world;
   btn.dataset.result=indices[0]+1;
   rank.textContent=total+(total===1?' question':' questions');
   btn.title='Start at result '+btn.dataset.result;
   btn.append(label(world),rank);
   if(!navigator.connection?.saveData){
    const img=document.createElement('img');
    img.alt='';img.width=img.height=38;img.decoding='async';
    img.loading='lazy';
    img.onload=()=>img.classList.add('ready');
    btn.prepend(img);
    img.src='compass/discs/'+world+'.webp';
   }
   btn.onclick=()=>visit(world,0);
   grid.append(btn);
  }
 }
}
results.addEventListener('keydown',event=>{
 if(!worldBar.isConnected||event.target!==worldBar.nextElementSibling||
    event.altKey||event.metaKey||event.ctrlKey||event.shiftKey)return;
 const control=event.key==='Escape'?worldBack:event.key==='ArrowRight'?worldNext:event.key==='ArrowLeft'?worldPrev:null;
 if(control?.isConnected&&!control.disabled){event.preventDefault();control.click()}
});
function draw(){
 clearWorld();
 const current=document.activeElement;
 const anchors=matched.slice(promoted,limit).map(row=>{
  const el=row.el.cloneNode(true);
  if(row.id==='deep-ngc5907-stream'&&/\b(condor|lanzetta|eastern stream|western stream)\b/.test(resultQuery))
   el.querySelector('small').textContent='Condor · NGC 5907';
  if(row.id==='deep-ngc891-dust'&&/\b(wiyn|howk|savage)\b/.test(resultQuery))
   el.querySelector('small').textContent='WIYN · NGC 891';
  if(resultQuery.includes("tycho")&&row.id==="terrain-tycho-melt")el.querySelector("small").textContent="Moon · Tycho crater";
  if(resultQuery.includes("tycho")&&row.id==="sky-tycho-shock-stripes")el.querySelector("small").textContent="Tycho · Supernova remnant";
  if(row.id==='field-moon-ruler'&&/\b(?:xdf|fornax|hubble|galaxy|widths)\b/.test(norm(q.value)))
   el.querySelector('small').textContent='Hubble XDF · 5,500 galaxies';
  if(row.id==='expansion'&&/^(?:(?:sn ?|supernova )1994 ?d|ngc4526)$/.test(resultQuery))
   el.querySelector('small').textContent='SN 1994D · NGC 4526';
  if(row.id==='lens'&&/^(?:euclid|ngc6505)/.test(resultQuery))
   el.querySelector('small').textContent='Euclid · NGC 6505';
  if(row.id==='waves'&&/^(?:gw150914|ligo|trace |.*chirp)/.test(resultQuery))
   el.querySelector('small').textContent='GW150914 · Synthetic tone';
  const exact=namedExercises.get(resultQuery);
  if(exact?.row===row){
   el.classList.add('exact-activity');
   const note=el.querySelector('.model-note');
   if(note?.lastChild?.nodeType===3)note.lastChild.textContent='Interactive · '+exact.title;
   else el.querySelector('small').textContent=exact.title;
  }
  if(results.hasAttribute('data-destination')&&flightLabels[row.id])
   el.querySelector('small').textContent=flightLabels[row.id];
  if(results.dataset.boundary)boundaryPortrait(el,row,results.dataset.boundary);
  if(row===earlier)el.querySelector('small').prepend('Earlier match · ');
  if(results.hasAttribute('data-moons'))illustrateHost(el,row);
  el.href=resultHref(row);return el;
 });
 const at=current?.parentElement===results?anchors.findIndex(a=>a.href===current.href):-1;
 if(at<0)results.replaceChildren(...anchors);
 else{
  // Leave this node connected, including its focus ring and keyboard target.
  while(current.previousSibling)current.previousSibling.remove();
  while(current.nextSibling)current.nextSibling.remove();
  current.querySelector('small').textContent=anchors[at].querySelector('small').textContent;
  current.before(...anchors.slice(0,at));
  current.after(...anchors.slice(at+1));
 }
 pictureResults();
 showReadingPlace();
 restoreResultFocus();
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
const rankText=text=>meaning(text).replace(/\btails\b/g,'tail');
// These are two different moons. The illustrations show their parent planets.
function moonNames(term){
 const words=term.replace(/^(?:compare |(?:the )?difference between )/,'').replace(/ (?:or|and|versus|vs|compared (?:to|with)) /,' ');
 return words==='titan titania'||words==='titania titan';
}
function showMoonNames(query,pair){
 const intro=$('#name-pair'),sources=$('#name-sources'),invite=$('#name-invite');
 if(!intro||!sources||!invite)return;
 intro.hidden=sources.hidden=!pair;
 invite.hidden=query!=='titan'&&query!=='titania';
}
function illustrateHost(link,row){
 const titan=row.id==='titan',planet=titan?'Saturn':'Uranus',name=titan?'Titan':'Titania';
 link.querySelector('small').textContent=name;
 const figure=document.createElement('i'),art=document.createElement('i'),caption=document.createElement('em');
 figure.className='parent-world '+planet.toLowerCase();
 art.className='art';art.setAttribute('aria-hidden','true');
 caption.textContent=planet;
 const relation=document.createElement('span');
 relation.className='sr';relation.textContent='Orbits ';
 caption.prepend(relation);
 figure.append(art,caption);
 link.append(figure);
 if(!navigator.connection?.saveData){
  const img=document.createElement('img');
  img.alt='';img.width=256;img.height=256;img.decoding='async';
  img.onerror=()=>img.remove();
  art.append(img);img.src='compass/discs/'+planet.toLowerCase()+'.webp';
 }
}
function rankMatches(query,rows){
 const phrase=rankText(query),clean=[...new Set(phrase.split(' ').filter(w=>w&&!stop.has(w)))];
 const words=clean.length?clean:query.split(' ');
 // Keep whole moon names distinct from ion, Titania and titanium.
 const allowPrefix=!['io','titan'].includes(words.at(-1))&&!(words.at(-1)==='comet'&&words.includes('tail'));
 const phrases=words.slice(1).map((w,i)=>words[i]+' '+w);
 const hits=[],frequency=words.map(()=>0);
 for(const r of rows){
  if(!r.fields||r.loaded!==!!r.body){
   r.fields=[r.name,r.title,r.chapter,r.body.slice(0,110),r.body].map(t=>' '+rankText(t)+' ');
   r.loaded=!!r.body;r.beginner=r.el.closest('.category').id==='group-0';
  }
  const scores=words.map((w,j)=>{
   const field=r.fields.findIndex(s=>s.includes(' '+w+' ')||(w==='planet'&&s.includes(' exoplanet ')));
   const at=field>=0?field:allowPrefix&&w.length>=2&&w===words.at(-1)?r.fields.findIndex(s=>s.includes(' '+w)):-1;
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
// The radio lab uses a fixed separation. Never present that value as a live
// light time or route a request for another world into the Mars experiment.
function currentSignal(text){
 return /\b(?:today|now|currently|real time|realtime|current|live|actual|latest|tonight|at present|at the moment)\b/.test(text);
}
function marsLinkOnly(text){
 if(!/\b(?:mars|martian rover)\b/.test(text))return false;
 if(/\b(?:sun|solar|pluto|ceres|voyager|pulsar|alien|exoplanet|galaxy|star|satellite tv|andromeda|jovian|lunar|venusian|martian moon|deep space probe)\b/.test(text))return false;
 const tokens=text.split(' ');
 return !worlds.some(w=>w!=='Mars'&&w!=='Earth'&&tokens.includes(w.toLowerCase()));
}
// A single, completed outward journey. Keep mission, signal and flight
// searches distinct, particularly the reverse leg or a different rover.
// One historical flight per destination. The illustrated route only shares its endpoints.
const voyageRecords={
 moon:{
  mission:'Apollo 11',world:'Moon',qualifier:'About',value:'76',unit:'hours',
  dates:[['Launch','1969-07-16','16 Jul 1969'],['Orbit','1969-07-19','19 Jul 1969']],
  note:'Apollo 11 reached lunar orbit the day before Eagle landed. Other flights can take longer.',
  credit:'NASA · Apollo 11 overview',source:'https://www.nasa.gov/history/apollo-11-mission-overview/',
  related:['fly-eagle-alarm','path-capstone-detour','moon']
 },
 jupiter:{
  mission:'Juno',world:'Jupiter',qualifier:'Nearly',value:'5',unit:'years',
  dates:[['Launch','2011-08','Aug 2011'],['Orbit','2016-07','Jul 2016']],
  note:'Juno took the long way to Jupiter, swinging past Earth for a boost. Flight times vary.',
  credit:'NASA JPL · Juno mission',source:'https://www.jpl.nasa.gov/missions/juno/',
  related:['field-juno-long-orbit','field-juno-vault','sol-polar-pentagon']
 }
};
function voyageDuration(words){
 const text=words.replace(/\bthe moon\b/g,'moon').replace(/\bapollo11\b/g,'apollo 11');
 const target=/\b(moon|jupiter)\b/.exec(text)?.[1];
 if(!target)return null;
 const entry=voyageRecords[target];
 const phrase=text.replace(target,'@').replace(target==='moon'?'apollo 11':'juno','%');
 // Match the direction as well as the destination. Keep landing and return times separate.
 if(![
  /^(?:flight|travel|journey|transit|cruise) (?:time|duration) (?:from earth to @|to @(?: from earth)?)$/,
  /^(?:earth to )?@ (?:flight|travel|journey|transit|cruise) (?:time|duration)$/,
  /^how (?:long|many (?:hours|days|months|years))(?: (?:does|would|will) it take)?(?: to (?:fly|get|travel|go))? (?:from earth to @|to @(?: from earth)?)$/,
  /^how long (?:does it take |would it take )?to reach @(?: from earth)?$/,
  /^how long (?:is|does|would|will) (?:a|the) (?:flight|trip|journey) (?:from earth )?to @(?: take)?$/,
  /^how (?:long|many (?:hours|days|months|years)) did % take to (?:reach|get to|fly to|travel to) @(?: orbit)?$/,
  /^how long did it take % to (?:reach|get to|fly to|travel to) @(?: orbit)?$/,
  /^% (?:flight|travel|journey) time to @(?: orbit)?$/
 ].some(pattern=>pattern.test(phrase)))return null;
 return [entry.mission,'Start illustrated flight','planets.html?leg=earth.'+target+'#earth',null,'cruise',entry];
}
// Limit the timing illustration to explicit Earth–Moon questions.
function lunarTiming(words,context){
 if(!/\b(?:moon|moonlight|lunar)\b/.test(words))return null;
 const text=words.replace(/\bthe moon\b/g,'moon').replace(/\bthe earth\b/g,'earth');
 if(!/\b(?:light|moonlight|signal|message|radio|laser|distance)\b/.test(text))return null;
 const path=text
  .replace(/^how long (?:does|would) (?:it take (?:for |to send )?)?(?:a )?(?:light|radio signal|signal|message|laser pulse)(?: take)? (?:to (?:travel |get |go ))?/,'')
  .replace(/^(?:radio signal|radio|signal|light|laser) (?:travel )?(?:time|delay) /,'')
  .replace(/^to reach /,'to ');
 let mode;
 if(/^(?:laser round trip time to moon|how long does it take a laser to reach moon and back|lunar laser ranging|how do we measure the distance to moon|earth moon laser ranging|how long does it take (?:light|a laser pulse) to get to moon and back|how long does it take (?:light|a laser) to travel to moon and back)$/.test(text))mode='bounce';
 else if(/^(?:to moon(?: from earth)?|from earth to moon)$/.test(path)&&path!==text)mode='outbound';
 else if((/^(?:to earth from moon|from moon to earth)$/.test(path)&&path!==text)||/^(?:moonlight travel time to earth|how long ago did moonlight leave moon|how long does moonlight take to reach earth)$/.test(text))mode='inbound';
 else return null;
 const radio=/\b(?:radio|signal|message)\b/.test(text);
 return ['Lunar ranging','How lasers track the Moon','read-moon.html'+context,null,'beam',mode,radio];
}
function lunarBeam(slot,match){
 const [,title,href,,,mode,radio]=match;
 const returning=mode==='bounce',inbound=mode==='inbound';
 const key=mode+(radio?'-radio':'');
 slot.classList.remove('world-choice');slot.hidden=false;
 if(slot.firstChild?.dataset?.beam===key&&slot.querySelector('.beam-story')?.getAttribute('href')===href)return;
 const panel=document.createElement('section');
 panel.className='lunar-beam';
 panel.dataset.beam=key;
 const element=(parent,tag,cls,content)=>{
  const n=document.createElement(tag);n.className=cls;
  if(content)n.textContent=content;
  parent.append(n);return n;
 };
 const tag=returning?'Laser ranging':radio?'Radio signal':'Light travel time';
 element(panel,'small','beam-caption',tag+' · Illustration');
 const chart=element(panel,'div','radio-path');
 const world=(id,label)=>{
  const disc=element(chart,'div','beam-end');
  const face=element(disc,'i','radio-'+id);
  if(!navigator.connection?.saveData){
   const img=element(face,'img','');
   img.alt='';img.width=256;img.height=256;img.onerror=()=>img.remove();
   img.src='compass/discs/'+id+'.webp';
  }
  disc.append(label);
 };
 world('earth','Earth');
 const lane=element(chart,'div','beam-lane');
 lane.setAttribute('aria-hidden','true');
 const pulse=element(lane,'div','beam-pulse');
 world('moon','Moon');
 const direction=returning?'Earth to the Moon and back':inbound?'Moon to Earth':'Earth to the Moon';
 element(panel,'div','beam-time',returning?'About 2.5 seconds':'About 1.3 seconds');
 element(panel,'div','beam-direction',direction);
 const note=returning?'Astronomers time the pulse as it travels to a lunar reflector and back.':
  radio?'One way, before anyone replies. The delay changes as the Moon moves in its orbit.':
  inbound?'Moonlight shows you the Moon as it was just over a second ago.':
  'Light takes longer when the Moon is farther from Earth.';
 element(panel,'div','beam-note',note);
 const btn=element(panel,'button','beam-start');
 btn.type='button';
 const status=element(btn,'b','beam-status',returning?'Bounce a laser pulse':radio?'Send a radio signal':'Send a flash');
 status.setAttribute('aria-live','polite');
 const start=status.textContent;
 btn.addEventListener('click',()=>{
  if(btn.hasAttribute('aria-disabled'))return;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const done=()=>{
   btn.removeAttribute('aria-disabled');
   status.textContent=(returning?'Returned to Earth':inbound?'Reached Earth':'Reached the Moon')+(reduce||!pulse.animate?' · Reset':' · Replay');
  };
  btn.setAttribute('aria-disabled','true');
  if(reduce||!pulse.animate){
   const showing=panel.classList.toggle('beam-finished');
   if(showing)done();
   else{btn.removeAttribute('aria-disabled');status.textContent=start}
   return;
  }
  panel.classList.remove('beam-finished');
  const point=pos=>({left:pos+'%'});
  const frames=returning?[point(0),point(100),point(0)]:inbound?[point(100),point(0)]:[point(0),point(100)];
  status.textContent=returning?'Timing the round trip…':'In transit…';
  const trip=pulse.animate(frames,{duration:returning?2500:1300,easing:'linear'});
  trip.onfinish=()=>{panel.classList.add('beam-finished');done()};
  trip.oncancel=done;
 });
 const link=element(panel,'a','beam-story',title);
 link.href=href;
 const source=element(panel,'a','beam-source',returning?'NASA · Laser ranging':radio?'NASA · Radio delay (PDF)':'NASA · Light travel time');
 source.href=returning?'https://www.nasa.gov/missions/laser-beams-reflected-between-earth-and-moon-boost-science/':radio?'https://ntrs.nasa.gov/api/citations/20240007214/downloads/NDE%20Needs%20to%20Enable%20Deep%20Space%20Exploration.pdf#page=28':'https://science.nasa.gov/mission/webb/science-overview/science-explainers/how-does-webb-see-back-in-time/';
 slot.replaceChildren(panel);
}
// Time since sunlight left the visible surface. These are rounded examples.
function sunlightTime(words,context){
 if(!/\b(?:sunlight|sun)\b/.test(words))return null;
 const text=words.replace(/\bthe (sun|earth)\b/g,'$1');
 const target=/\bjupiter\b/.test(text)?'jupiter':'earth';
 const route=text.replace(target,'@');
 const direct=[
  /^how (?:long|many minutes) does (?:sunlight|light from sun) take to (?:reach|get to|travel to) @$/,
  /^how (?:long|many minutes) does (?:it take (?:for )?light|light take) to (?:get|travel|go) from sun to @$/,
  /^(?:sunlight (?:travel )?time to|light (?:travel )?time from sun to|speed of light from sun to|time for light from sun to reach) @$/,
  /^how long does light take (?:from sun to @|to reach @ from sun)$/,
  /^how long does it take (?:for )?sunlight to (?:reach|get to|travel to) @$/
 ].some(re=>re.test(route));
 if(!direct&&!/^(?:how old is (?:the )?sunlight we see|sunlight travel time|how far away is sun in light minutes|why do we see sun (?:eight|8) minutes ago|how long does sunlight take to reach us|how long does it take sunlight to reach us)$/.test(text))return null;
 return ['Sunlight','Inside the Sun','read-near-solar-photon-walk.html'+context,null,'sunray',target,text.startsWith('speed of light ')];
}
// Tenths of a minute. An unambiguous question and a single decimal travel together.
function linkedSunTime(question){
 const args=new URLSearchParams(location.search);
 const values=args.getAll('sunMin');
 if(args.getAll('q').length!==1||!question||question.length>100||args.get('q')!==question||values.length!==1)return null;
 const value=values[0];
 if(!/^(?:0|[1-9][0-9]?)\.[0-9]$/.test(value))return null;
 const ticks=Number(value.replace('.',''));
 return ticks<=432?ticks:null;
}
function solarDial(slot,match){
 const href=match[2],jupiter=match[5]==='jupiter';
 slot.classList.remove('world-choice');slot.hidden=false;
 if(slot.querySelector('.solar-dial')?.dataset.question===queryLimit(q.value))return;
 const panel=document.createElement('section');
 panel.className='solar-dial';
 panel.setAttribute('aria-label','Sunlight travel time');
 panel.innerHTML='<small>Sunlight · Time scale</small>'+
  '<div class="solar-sky">'+
   '<div class="solar-face" aria-hidden="true"></div>'+
   '<div class="solar-track">'+
    '<div aria-hidden="true" class="solar-stop solar-earth"></div>'+
    '<div aria-hidden="true" class="solar-stop solar-jupiter"></div>'+
    '<input type="range" min="0" max="432" step="1" aria-label="Minutes since light left the Sun’s surface">'+
   '</div>'+
  '</div>'+
  '<div class="solar-choices">'+
   '<button type="button" value="83">Earth<b>8.3 min</b></button>'+
   '<button type="button" value="432">Jupiter<b>43.2 min</b></button>'+
  '</div>'+
  '<div class="solar-now" aria-live="polite"></div>'+
  '<div class="solar-detail">Drag the light or tap a planet. Times are approximate. Sizes are illustrative.</div>'+
  '<a class="solar-story">Energy inside the Sun</a>'+
  '<a class="solar-ref" href="https://science.nasa.gov/universe/stories/quick-reads/how-big-is-our-galaxy-the-milky-way/">NASA · Travel times</a>';
 const range=panel.querySelector('input'),now=panel.querySelector('.solar-now');
 const stops=[...panel.querySelectorAll('.solar-stop')],buttons=[...panel.querySelectorAll('button')];
 panel.dataset.question=queryLimit(q.value);
 if(match[6])panel.querySelector('.solar-detail').textContent='Light travels about 300,000 km/s. Drag the light to compare travel times. Sizes are illustrative.';
 stops.forEach((stop,i)=>{
  if(!navigator.connection?.saveData){
   const img=document.createElement('img');
   img.alt='';img.width=256;img.height=256;img.decoding='async';
   img.onerror=()=>img.remove();
   img.src='compass/discs/'+(i?'jupiter':'earth')+'.webp';
   stop.append(img);
  }
  stop.addEventListener('click',()=>buttons[i].click());
 });
 const saved=history.state?.sunTime;
 const previous=saved?.href===href&&Number.isInteger(saved.at)&&saved.at>=0&&saved.at<=432?saved.at:null;
 const fromURL=linkedSunTime(panel.dataset.question);
 const at=location.protocol==='file:'?previous??fromURL:fromURL??previous;
 range.value=at??(jupiter?432:83);
 if(at!==null)panel.dataset.selected='true';
 function show(){
  const at=Number(range.value);
  const event=at===0?'Leaving the Sun':at<83?'On the way to Earth':at===83?'Reaches Earth':at<432?'Beyond Earth':'Reaches Jupiter';
  const elapsed=(at/10).toFixed(1);
  panel.querySelector('.solar-story').href=href+(panel.dataset.selected?'&sunMin='+elapsed:'');
  now.textContent=elapsed+' min · '+event;
  range.setAttribute('aria-valuetext',elapsed+' minutes, '+event);
  range.parentElement.style.setProperty('--elapsed',100*at/432+'%');
  buttons.forEach((btn,i)=>{
   btn.setAttribute('aria-pressed',String(btn.value===range.value));
   stops[i].classList.toggle('lit',Number(btn.value)<=at);
  });
 }
 let writeTimer=0,lastWrite=-Infinity;
 function remember(){
  clearTimeout(writeTimer);writeTimer=0;
  if(!panel.isConnected||panel.dataset.question!==queryLimit(q.value))return;
  lastWrite=performance.now();
  const state={...history.state,sunTime:{href,at:Number(range.value)}};
  try{history.replaceState(state,'',searchPath(true))}
  catch{
   try{history.replaceState({...state,libraryQuery:queryLimit(q.value)},'')}catch{}
  }
 }
 function change(){
  panel.dataset.selected='true';show();searchCopy?.reset();
 }
 function commit(){
  clearTimeout(writeTimer);
  const remaining=360-(performance.now()-lastWrite);
  if(remaining>0)writeTimer=setTimeout(remember,remaining);
  else remember();
 }
 panel.addEventListener('click',e=>{if(writeTimer&&e.target.closest('a'))remember()});
 range.addEventListener('input',change);
 range.addEventListener('change',commit);
 buttons.forEach(btn=>btn.addEventListener('click',()=>{range.value=btn.value;change();commit()}));
 show();
 slot.replaceChildren(panel);
}
function marsCruise(words){
 if(!marsLinkOnly(words)||currentSignal(words))return null;
 const trip=/^(?:flight|travel|journey|transit|cruise) (?:time|duration) (?:from earth )?to mars(?: from earth)?$/.test(words)
  ||/^(?:earth to mars|mars) (?:flight|travel|journey|transit|cruise) (?:time|duration)$/.test(words);
 const duration=/^how (?:long|many (?:days|months))(?: (?:does|would|will) it take)?(?: to (?:fly|travel|get|go))? (?:from earth )?to mars(?: from earth)?$/.test(words)
  ||/^how (?:long|many (?:days|months)) (?:is|does) (?:a|the) (?:flight|trip|journey) (?:from earth )?to mars(?: take)?$/.test(words)
  ||/^how long does it take to reach mars(?: from earth)?$/.test(words);
 const named=/^(?:how (?:long|many days) did (?:the )?(?:perseverance(?: rover)?|mars 2020) take to (?:reach|get to|fly to|travel to) mars|(?:how long was )?(?:the )?(?:perseverance|mars 2020) (?:cruise|flight time|journey to mars|travel time))$/.test(words);
 if(!trip&&!duration&&!named)return null;
 return ['Perseverance · Mars 2020','Start illustrated flight','planets.html?leg=earth.mars#earth',null,'cruise'];
}
function cruiseCard(slot,link,record){
 showFlight(link,['Earth',record?.world||'Mars']);
 link.classList.add('cruise');
 link.removeAttribute('aria-label');
 const path=link.querySelector('.flight-path');
 const gap=path.querySelector('i');
 gap.removeAttribute('aria-hidden');
 if(record){
  link.dataset.destination=record.world;
  const number=document.createElement('b');
  number.textContent=record.value;
  gap.replaceChildren(record.qualifier+' ',number,' '+record.unit);
 }else gap.innerHTML='<b>203</b> days';
 const endpoints=path.querySelectorAll(':scope > div');
 const dates=record?.dates||[['Launch','2020-07-30','30 Jul 2020'],['Landing','2021-02-18','18 Feb 2021']];
 dates.forEach(([event,iso,caption],i)=>{
  const date=document.createElement('time');
  date.dateTime=iso;
  date.textContent=caption;
  const detail=document.createElement('div');
  detail.className='cruise-event';
  detail.append(event+' ',date);
  endpoints[i].append(detail);
 });
 const note=document.createElement('div');
 note.className='cruise-note';
 note.textContent=record?.note||'Just under seven months for this rover. Travel times vary by mission.';
 link.insertBefore(note,link.lastChild);
 const source=document.createElement('a');
 source.className='cruise-source';
 source.href=record?.source||'https://www.jpl.nasa.gov/news/touchdown-nasas-mars-perseverance-rover-safely-lands-on-red-planet/';
 source.textContent=record?.credit||'NASA JPL · Landing report';
 slot.replaceChildren(link,source);
}
function marsRadio(text,context){
 if(!marsLinkOnly(text))return null;
 if(currentSignal(text)){
  if(/\b(?:radio|signals?|commands?|latency|communications?|messages?|light (?:travel )?time)\b/.test(text))
   return ['No live reading · Mars','How rover relays work','read-quest-mars-relay.html'+context,null,'relay'];
  return null;
 }
 const reply=/^(?:(?:send |follow |receive )?(?:a |the )?(?:radio )?(?:signal|message|transmission|reply) from mars to earth|mars to earth (?:radio )?(?:signal|message|reply)|reply from mars)$/.test(text);
 const command=/^(?:(?:(?:can i |how (?:do|can) i )?send )?(?:a |the )?(?:radio )?(?:message|signal|transmission|command) (?:from )?earth to mars|(?:(?:can i |how (?:do|can) i )?send )?(?:a |the )?(?:radio )?(?:message|transmission|command) to mars|earth to mars (?:radio )?(?:signal|message|command)|(?:talk|speak) to mars|communicat(?:e|ing|ions?) with mars|(?:mars|earth mars) (?:radio|latency)|light travel time (?:from earth )?to mars|earth to mars light time)$/.test(text);
 const lightTime=/^(?:(?:light|signal|radio|radio signal) (?:travel )?time (?:from earth )?to mars|how long (?:does|would) (?:light|a (?:radio )?signal) take to (?:reach|get to|travel to) mars(?: from earth)?|transit time to mars for radio)$/.test(text);
 if(!reply&&!command&&!lightTime)return null;
 return ['Space Lab · Simulation',reply?'Follow the reply to Earth':'Send a signal to Mars','lab.html?run=signal,150,'+(reply?150:0)+'#signal',null,'radio',reply,lightTime];
}
function drawRadio(link,reply){
 link.className='mars-radio';
 const chart=document.createElement('div');
 chart.className='radio-path';
 chart.setAttribute('aria-hidden','true');
 const disc=id=>{
  const end=document.createElement('div'),face=document.createElement('i');
  face.className='radio-'+id;
  if(!navigator.connection?.saveData){
   const img=document.createElement('img');
   img.alt='';img.width=256;img.height=256;img.decoding='async';
   img.onerror=()=>img.remove();
   img.src='compass/discs/'+id+'.webp';
   face.append(img);
  }
  end.append(face,id==='earth'?'Earth':'Mars');
  return end;
 };
 const beam=document.createElement('div');
 beam.className='radio-link'+(reply?' returning':'');
 beam.innerHTML='<svg viewBox="0 0 152 60" aria-hidden="true" focusable="false" fill="none">'+
  '<path d="M2 41Q76 0 150 41" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 4"/>'+
  '<path d="M139 28L150 41L133 42" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>'+
  '<circle cx="76" cy="20.5" r="10" fill="currentColor" opacity=".2"/><circle cx="76" cy="20.5" r="4" fill="currentColor"/></svg>';
 chart.append(disc('earth'),beam,disc('mars'));
 const reading=document.createElement('div');
 reading.className='radio-reading';
 reading.innerHTML='<strong>8 min 20 s</strong> one way at 150 million km';
 link.insertBefore(chart,link.lastChild);
 link.insertBefore(reading,link.lastChild);
}
function asksMarsSignalTiming(words){
 const target=marsLinkOnly(words);
 const communication=/\b(?:radio (?:delay|latency|lag)|signals?|messages?|communications?|commands?|uplink|downlink|repl(?:y|ies)|transmissions?)\b/.test(words);
 const timing=/\b(?:delay|latency|lag|how (?:long|many (?:seconds|minutes))|light (?:travel )?time|(?:travel|take|transit) time|one way|round trip)\b/.test(words);
 const current=currentSignal(words);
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
// Keep the lab shortcut narrowly about tail direction and composition.
// Generic comet, observing, mission and catalogue queries keep their article results.
function cometTailQuery(words){
 const s=words.replace(/\bcomet s\b/g,'comet').replace(/\btails\b/g,'tail');
 if(/^(?:which way does the tail point|comet tail|comet tail experiment|comet ion tail|ion and dust tail|dust and ion tail|comet dust tail|two comet tail|comet tail direction|tail of (?:a )?comet|why (?:do comet|does a comet) have (?:a )?tail|comet tail simulator)$/.test(s))return true;
 if(!/\bcomet\b/.test(s)||!/\btail\b/.test(s))return false;
 if(/\b(?:when|tonight|telescope|visible|near me|photo|image|movie|location|distance|where is|meteor|asteroid|planet|mercury|moon|eclipse|galaxy|webb|observation|long|length|colour|color|bright|brightness|earth|will hit|danger)\b/.test(s))return false;
 return /\b(?:which way|which direction|what direction|why|how|can|does|do|is|are)\b/.test(s)&&
  /\b(?:point\w*|face|forwards?|backwards?|ahead|behind|curve\w*|two|straight|bend\w*|away|tail made of|dust and ion|ion and dust)\b/.test(s);
}

function presetFor(query,words){
 if(/^(?:read the light|read (?:a |the )?light curves?|light curve (?:quiz|challenge|puzzles?)|transit or microlensing)$/.test(query))return ['Space Lab','Read the light','lab.html#read-light'];
 const preset=presets.find(([,label,re])=>re.test(words));
 if(rows.some(row=>row.title===query||row.name===query))return null;
 if(cometTailQuery(words))return ['Space Lab','Follow a comet’s two tails','lab.html?run=comet,50#comet'];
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
// Only exact names and orbit shorthand. General questions and lab tasks keep their routes.
const moonOrbits=new Map();
for(const moon of worlds.slice(worlds.indexOf('Moon'))){
 const names=moon==='Moon'?['Moon','the Moon']:[moon];
 for(const name of names){
  for(const term of [name+' orbit',name+'’s orbit','orbit '+name,'orbit of '+name]){
   moonOrbits.set(norm(term),moon);
  }
 }
}
const screenings=[["eventide", "VOID Cinema", "Watch Eventide", "eventide.html", "cinema/frames/earth-480.jpg"], ["dark star", "VOID Cinema", "Watch Dark Star", "dark-star.html", "cinema/frames/arc-480.jpg"], ["first light", "VOID Cinema", "Watch First Light", "first-light.html", "cinema/thumbs/dawn.jpg"], ["the long light", "VOID Cinema", "Watch The Long Light", "solar.html", "cinema/solar-small.jpg"], ["ringfall", "VOID Cinema", "Watch Ringfall", "ringfall/", "ringfall/scene-rings.jpg"], ["planet x", "VOID Cinema", "Watch Planet X", "planet-x.html", "planetx/thumb.jpg"], ["cinema", "VOID Cinema", "Explore all six films", "discover.html#cinema", "cinema/frames/earth-480.jpg"]];
// Five VideoObject durations plus Planet X’s published 01:40. Round only the displayed clock.
const filmSeconds={'eventide.html':20,'dark-star.html':8,'first-light.html':40,'solar.html':60,'ringfall/':15.75,'planet-x.html':100};
function planetGuide(){
 const guide=document.createElement('nav'),intro=document.createElement('p');
 guide.className='film-guide';
 guide.setAttribute('aria-label','Explore the Planet X hypothesis');
 intro.textContent='Could a ninth planet hide beyond Neptune?';
 guide.append(intro);
 for(const [id,label] of [['case','Weigh the evidence'],['blink','Spot a moving point'],['distance','Test the distance']]){
  const a=document.createElement('a');
  a.href='planet-x.html#'+id;
  a.textContent=label;
  guide.append(a);
 }
 return guide;
}
function cinemaResults(slot,film){
 const target=film[3],collection=target==='discover.html#cinema';
 slot.hidden=false;
 slot.classList.remove('world-choice');
 if(slot.firstElementChild?.dataset.programme===target)return;
 function poster(item){
  const [,brand,label,href,still]=item,seconds=filmSeconds[href];
  const link=document.createElement('a'),title=document.createElement('span'),clock=document.createElement('time');
  link.href=location.protocol==='file:'&&href==='ringfall/'?'ringfall/index.html':href;
  link.className='screening';
  const note=href==='planet-x.html'?'Artist’s impression · Unconfirmed world':'';
  link.setAttribute('aria-label',label+', '+seconds+' seconds'+(note?', '+note:''));
  if(!navigator.connection?.saveData){
   const art=document.createElement('img');
   art.alt='';
   art.addEventListener('error',()=>art.remove(),{once:true});
   art.src=still;
   link.append(art);
  }
  const rounded=Math.round(seconds);
  clock.dateTime='PT'+seconds+'S';
  clock.textContent=[Math.floor(rounded/60),rounded%60].map(n=>String(n).padStart(2,'0')).join(':');
  title.textContent=collection?label.slice(6):label;
  if(!collection||note){
   const tag=document.createElement('small');
   tag.textContent=note||brand;
   link.append(tag);
  }
  link.append(clock,title);
  return link;
 }
 if(!collection){
  const tile=poster(film);
  tile.dataset.programme=target;
  slot.replaceChildren(tile);
  if(target==='planet-x.html')slot.append(planetGuide());
  return;
 }
 const shelf=document.createElement('nav'),allFilms=document.createElement('a');
 shelf.className='film-list';
 shelf.dataset.programme=target;
 shelf.setAttribute('aria-label','VOID Cinema');
 for(const item of screenings)if(filmSeconds[item[3]])shelf.append(poster(item));
 allFilms.className='film-catalogue';
 allFilms.href=target;
 allFilms.textContent='Browse scenes in Discover';
 shelf.append(allFilms);
 slot.replaceChildren(shelf);
}
function filmFor(query){
 const stripped=query.replace(/^(?:show me |play |watch )?(?:the film )?(?:void (?:astra )?)?(?:cinema )?/,'').replace(/ (?:in )?4k$/,'');
 const key=stripped.replace(/ (?:movie|video|film|documentary)$/,'');
 const name=/^planet (?:nine|9|x)$/.test(key)?'planet x':
  /^(?:4k )?(?:space )?(?:films|movies|videos)$/.test(key)?'cinema':
  /^(?:a |the )?solar system (?:film|movie|video)$/.test(stripped)?'the long light':key;
 return screenings.find(f=>f[0]===name);
}
// Opening a programme or asking to watch a film needs no article download.
// Keep full-text matches for titles that double as reading queries.
function filmOnly(query){
 const item=filmFor(query);
 return !!item&&(item[0]!==query||item[3]==='planet-x.html'||item[3]==='discover.html#cinema');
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

// NEOWISE also names a spacecraft. Require evidence of comet intent.
function cometObservation(query){
 const encke=/\bencke\b/.test(query);
 const catalogue=/\bc ?2020 ?f3\b/.test(query);
 const neo=catalogue||(/\bneowise\b/.test(query)&&/\b(?:comet|wispr|parker|tails?)\b/.test(query));
 if(encke===neo)return null;
 const topic=query.replace(/\bc ?2020 ?f3\b/g,' ').replace(/\b(?:comet|the|s|a|of|on|in|at|with|me|from|by|tail|tails|ion|dust|see|show|view|images?|photos?|pictures?|observations?|nasa|how|why|did|its|what|happened|to)\b/g,' ');
 const other=encke?topic.replace(/\b(?:2p|encke|stereo|2007|20|april|cme|solar|eruption|coronal|mass|ejection|film|footage|video|watch|movie|encounter|detached|detach|break|broke|away|lose|lost|disconnection|disconnect|disconnected|cut|off|stripped|was)\b/g,' '):
  topic.replace(/\b(?:neowise|2020|5|july|wispr|parker|solar|probe|two|straight|curved)\b/g,' ');
 if(other.trim())return null;
 const id=encke?'near-encke-tail-detached':'sol-comet-tails';
 const href='read-'+id+'.html?q='+encodeURIComponent(queryLimit(q.value))+(encke?'#encke':'#wispr');
 return encke?['STEREO · 2007','Watch Encke’s tail break away',href,id]:['NEOWISE · 2020','Trace both tails in WISPR',href,id];
}
// Keep "radial velocity" and generic Doppler questions with the spectrum experiment.
function wobbleModel(query){
 const name=/^(?:when does the curve go flat|star wobble method|make the signal disappear|tilt the orbit|stellar reflex motion|stellar wobble|star(?: s)? wobble|planet wobble method|can a star s wobble reveal an unseen planet|how does orbital inclination affect radial velocity|how do we find planet with radial velocity)$/;
 const method=/^(?:(?:exoplanet|planet|stellar) radial velocity(?: method| curve| model)?|radial velocity (?:method|curve|model|planet|exoplanet|orbit|inclination|amplitude|planet detection))$/;
 if(!name.test(query)&&!method.test(query))return null;
 const id='quest-radial-velocity';
 return ['Orbit model','Tilt a star’s orbit and watch its signal change','read-'+id+'.html?q='+encodeURIComponent(queryLimit(q.value))+'#wobble',id];
}
// Only the simple point-lens model is available. More complex events retain article search.
function lensModel(query){
 const words=query.replace(/\bmicro lensing\b/g,'microlensing').replace(/\blight ?curves?\b/g,'light curve');
 const topic=/^(?:(?:gravitational |single lens |point lens )?microlensing(?: magnification| event| light curve)?|(?:point source )?point lens(?: light curve)?)(?: model| simulator)?$/;
 const named=/^(?:make starlight brighter|how does (?:gravitational )?microlensing work|what is (?:gravitational )?microlensing|light curve of (?:a )?microlensing event|how can a foreground system act as a cosmic magnifying glass)$/;
 if(!topic.test(words)&&!named.test(words))return null;
 const id='quest-microlensing';
 return ['One lens','See a star brighten as a lens passes','read-'+id+'.html?q='+encodeURIComponent(queryLimit(q.value))+'#lens',id];
}
// Only promise the measured NIRSpec view for a named target or a general
// request for a transmission spectrum. Mixed targets retain ordinary search.
const wasp39=/\bwasp ?39 ?b\b/;
function transmissionView(query){
 const example=/^(?:(?:what is|show me|see|how to read) )?(?:(?:a|the) )?(?:(?:webb|exoplanet|planet|nirspec) )?transmission (?:spectrum|spectra|spectroscopy)$/;
 const named=wasp39.test(query);
 if(!named&&!example.test(query))return null;
 if(named){
  const rest=query.replace(wasp39,' ').replace(/\bcarbon dioxide\b/g,' ').replace(/\b(?:a|an|the|and|on|at|in|with|of|for|by|from|s|is|what|how|did|does|was|see|show|me|detect|detected|detection|observed|observation|evidence|graph|data|webb|james|space|telescope|nirspec|prism|infrared|exoplanet|planet|atmosphere|atmospheric|transit|transmission|spectrum|spectra|spectroscopy)\b/g,' ');
  if(rest.trim())return null;
 }
 const feature=named&&/\bcarbon dioxide\b/.test(query);
 return ['Webb · NIRSpec',feature?'Trace CO₂ on WASP-39 b':'WASP-39 b · Transmission spectrum',feature?'atmosphere.html#co2':'atmosphere.html#spectrum','wasp'];
}
function experimentFor(words){
 if(/\b(?:micro ?lensing|binary lens|point lens|gravitational lensing)\b/.test(words))return null;
 const ex=experiments.find(([,title,re])=>re.test(words));
 if(ex?.[0]==='signal'&&(currentSignal(words)||(!marsLinkOnly(words)&&! /^(?:light|radio) delay$/.test(words))))return null;
 if(ex?.[0]==='transit'&&/\b(?:supernova|variable star|transit time to)\b/.test(words))return null;
 return ex;
}
// Keep Flight first for exact names, followed by study, planner and size.
// The small globe is the same illustration used by the reader.
const hosts={"moon":"Earth","phobos":"Mars","deimos":"Mars","io":"Jupiter","europa":"Jupiter","ganymede":"Jupiter","callisto":"Jupiter","titan":"Saturn","enceladus":"Saturn","mimas":"Saturn","miranda":"Uranus","ariel":"Uranus","triton":"Neptune"};
function diameterText(r){return (2*r).toLocaleString('en-GB',{maximumFractionDigits:r<50?1:0})+' km'}
function offerWorld(slot,world,url){
 const id=world.toLowerCase(),name=id==='moon'?'the Moon':world;
 const still=location.protocol==='file:'||navigator.connection?.saveData;
 const flight=document.createElement('a'),tag=document.createElement('small'),title=document.createElement('span');
 const art=document.createElement('img'),study=document.createElement('a');
 slot.classList.add('world-choice');
 flight.className='world-flight';flight.href=url;
 tag.textContent=hosts[id]?'Moon of '+hosts[id]:'Planet flight';
 title.textContent='Fly around '+name;
 art.width=256;art.height=256;art.alt='';art.decoding='async';
 const rings=id==='saturn'?document.createElement('i'):null;
 if(rings){
  flight.classList.add('saturn');
  rings.className='art';rings.setAttribute('aria-hidden','true');
  rings.append(art);
 }
 flight.append(tag,title,rings||art);
 // An untextured globe keeps the size and orbit cues without a network request.
 const outline=()=>{
  const frame=document.createElement('i');
  frame.className='world-outline';
  frame.setAttribute('aria-hidden','true');
  frame.innerHTML='<svg viewBox="0 0 100 100" fill="none" stroke="currentColor"><g transform="rotate(-18 50 50)"><circle cx="50" cy="50" r="43"/><g opacity=".55"><ellipse cx="50" cy="50" rx="22" ry="43"/><ellipse cx="50" cy="50" rx="43" ry="15"/><path d="M50 7V93M14 26Q50 43 86 26M14 74Q50 91 86 74"/></g><path stroke="#ffe1a6" stroke-width="1.6" d="M7 50H93M7 45V55M93 45V55"/></g></svg>';
  (rings||art).replaceWith(frame);
 };
 if(navigator.connection?.saveData)outline();
 else{art.onerror=outline;art.src='compass/discs/'+id+'.webp'}
 study.className='world-detail';
 study.href=(location.protocol==='file:'?'index.html':'./')+'?world='+id+(still?'':'&light=46&detail=2')+'#sky-orbits';
 study.textContent=still?'Fixed-light illustration':'2× light study';
 study.setAttribute('aria-label',still?'Fixed-light illustration of '+name:'2× light study · Look closer at '+name);
 if(!still)phaseIcon(study,46);
 const plan=document.createElement('a');
 plan.className='world-plan';
 plan.href='library.html?q='+encodeURIComponent('Fly from '+name)+'#chapters';
 plan.textContent='Plan a flight';
 plan.setAttribute('aria-label','Plan a flight from '+name);
 const size=document.createElement('a'),caption=document.createElement('small'),value=document.createElement('b');
 size.className='world-size';
 size.href='library.html?q='+encodeURIComponent('How big is '+name+'?')+'#chapters';
 caption.textContent='Mean diameter';
 value.textContent=diameterText(meanRadius[id]);
 size.setAttribute('aria-label','Mean diameter of '+name+', '+value.textContent+'. See the illustration and compare sizes');
 size.append(caption,value);
 const portrait=document.createElement('a'),badge=document.createElement('b');
 portrait.className='world-portrait';
 portrait.href='worlds.html#'+id;
 portrait.setAttribute('aria-label','4K portrait and source for '+name);
 badge.textContent='4K';
 portrait.append(badge,' portrait');
 slot.replaceChildren(flight,study,portrait,plan,size);
}
// The search index folds plural names. Use the original text here so that
// "the Moon" still flies to Earth’s Moon. The choices are our featured set.
const hostOrder=[...new Set(Object.values(hosts))];
const featuredMoons=host=>worlds.filter(name=>hosts[name.toLowerCase()]===host);
const moonRequest=()=>q.value.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').replace(/[?!.]+$/,'');
// Charon has two articles but no Flight destination.
function plutoMoons(){
 const raw=moonRequest();
 return /^(?:show me )?(?:the )?(?:moons? of pluto|pluto(?:[' ]?s)? moons?)$/.test(raw);
}
// Keep "moon" and "moons" distinct here, before the article index stems them.
function jovianFamily(text){
 return /^(?:(?:show me|explore|fly around) )?(?:the )?(?:moons of jupiter|jupiter(?:'s|s)? moons|(?:jupiter(?:'s|s)? )?(?:(?:four|4) )?galilean (?:moons|satellites)(?: of jupiter)?)$/.test(text);
}
// Resolve only a complete request and a real pairing from the Flight catalogue.
// An apostrophe alone is common after Mars and Uranus.
function moonHost(word){
 return hostOrder.find(host=>{
  const id=host.toLowerCase();
  return word===id||word===id+"'s"||word===id+"'"||(!id.endsWith('s')&&word===id+'s');
 });
}
function moonSubject(){
 return moonRequest().replace(/[, ]+/g,' ').replace(/^(?:show me|explore|fly around) /,'').replace(/^the /,'');
}
function namedSatellite(text){
 const front=/^([a-z']+)( galilean)? moon ([a-z]+)$/.exec(text);
 const tail=/^([a-z]+) (?:(?:a |the )?moon of ([a-z]+)|([a-z']+) moon)$/.exec(text);
 if(!front&&!tail)return;
 const word=front?front[1]:tail[2]||tail[3];
 const host=word==='galilean'&&front&&!front[2]?'Jupiter':moonHost(word);
 if(!host||host==='Earth'||(front?.[2]&&host!=='Jupiter'))return;
 const id=front?front[3]:tail[1];
 return featuredMoons(host).find(name=>name.toLowerCase()===id);
}
function moonClock(panel,host){
 panel.querySelector('.clock-entry')?.remove();
 if(host!=='Jupiter')return;
 const clock=document.createElement('a');
 clock.className='clock-entry';
 clock.href='lab.html?run=resonance,0#resonance';
 clock.innerHTML='<svg aria-hidden="true" viewBox="0 0 64 64" fill="none">'+
  '<g stroke="#eac396" stroke-width="1" opacity=".71"><circle cx="32" cy="32" r="14"/><circle cx="32" cy="32" r="21"/><circle cx="32" cy="32" r="28"/></g>'+
  '<circle cx="32" cy="32" r="7" fill="#ffca8c"/><circle cx="32" cy="18" r="3.4" fill="#fff4cb"/><circle cx="53" cy="32" r="3.7" fill="#bcecff"/><circle cx="12.2" cy="51.8" r="4" fill="#f2d3bc"/></svg>'+
  '<small>Space Lab · Model</small><span>Jupiter’s Moon Clock</span><em>Io, Europa &amp; Ganymede</em>';
 panel.append(clock);
}
function allMoons(text){
 return /^(?:(?:explore|fly around|show me) )?(?:(?:all (?:the )?|the )?(?:13 |thirteen |featured )?|solar system )moons(?: of the solar system)?$/.test(text);
}
function requestedFamily(subject){
 const pair=/^(?:moons of ([a-z]+)|([a-z']+) moons)$/.exec(subject);
 return pair&&moonHost(pair[1]||pair[2]);
}
function showFamily(slot,host){
 slot.classList.remove('world-choice');
 slot.hidden=false;
 let panel=slot.querySelector('.moon-family');
 if(!panel){
  panel=document.createElement('section');
  panel.className='moon-family';
  panel.setAttribute('aria-label','Fly to a featured moon');
  panel.innerHTML='<small>Fly to a moon · 13 featured</small>'+
   '<div class="moon-picker"><button type="button" aria-label="Previous planet">‹</button>'+
   '<label><select aria-label="Choose a planet"></select></label>'+
   '<button type="button" aria-label="Next planet">›</button></div>'+
   '<div class="moon-list" aria-live="polite" aria-atomic="true"></div>';
  const picker=panel.querySelector('select');
  for(const name of hostOrder)picker.add(new Option(name,name));
  const choose=name=>{
   q.value='Moons of '+name;
   update();
  };
  picker.onchange=()=>choose(picker.value);
  panel.querySelectorAll('button').forEach((button,i)=>{
   button.onclick=()=>choose(hostOrder[(picker.selectedIndex+(i?1:-1)+hostOrder.length)%hostOrder.length]);
  });
  slot.replaceChildren(panel);
 }
 const moons=featuredMoons(host);
 panel.querySelector('small').textContent=allMoons(moonRequest())?'Fly to a moon · 13 featured':
  'Flight · '+moons.length+' featured moon'+(moons.length===1?'':'s');
 if(panel.dataset.host===host)return;
 panel.dataset.host=host;
 moonClock(panel,host);
 panel.querySelector('select').value=host;
 const list=panel.querySelector('.moon-list');
 list.replaceChildren(...moons.map(name=>{
  const id=name.toLowerCase(),a=document.createElement('a');
  a.href='planets.html#'+id;
  a.setAttribute('aria-label','Fly to '+(id==='moon'?'the Moon':name)+' · '+host);
  if(!navigator.connection?.saveData){
   const img=document.createElement('img');
   img.alt='';img.width=256;img.height=256;img.decoding='async';
   img.onerror=()=>img.remove();
   img.src='compass/discs/'+id+'.webp';
   a.append(img);
  }
  a.append(name);
  return a;
 }));
}
// Mean radii in km from the comparison viewer. Match the whole request
// before search stemming turns "moons" into "moon" or changes "bigger".
const meanRadius={"mercury":2439.4,"venus":6051.8,"earth":6371.0084,"mars":3389.5,"jupiter":69911,"saturn":58232,"uranus":25362,"neptune":24622,"moon":1737.4,"phobos":11.08,"deimos":6.2,"io":1821.49,"europa":1560.8,"ganymede":2631.2,"callisto":2410.3,"titan":2574.76,"enceladus":252.1,"mimas":198.2,"miranda":235.8,"ariel":578.9,"triton":1352.6};
// Only complete flight commands. Distances, messages and multi-stop
// requests keep their own search results.
// Preserve the direction and both endpoints in the ordinary, shareable search.
// Complete "fly from A to B" requests still go straight to Flight.
function flightPlanner(raw){
 const text=queryLimit(raw).toLowerCase().trim().replace(/[?!.]$/,'').replace(/\s+/g,' ').replace(/\bthe moon\b/g,'moon');
 const plan=/^plan (?:a|my) flight(?: from ([a-z]+)(?: to ([a-z]+))?)?$/.exec(text)||
  /^(?:fly|flight) from ([a-z]+)$/.exec(text)||/^(?:flight planner|choose a destination)$/.exec(text);
 if(!plan)return null;
 const a=plan[1]||'earth',b=plan[2]||(a==='jupiter'?'europa':'jupiter');
 if(a===b)return null;
 const pair=[a,b].map(id=>worlds.find(w=>w.toLowerCase()===id));
 if(!pair.every(Boolean))return null;
 return ['Flight planner','Choose two worlds','planets.html?leg='+a+'.'+b+'#'+a,null,'planner',pair];
}
function showPlanner(slot,match){
 slot.classList.remove('world-choice');
 slot.hidden=false;
 const name=w=>w==='Moon'?'the Moon':w;
 let panel=slot.querySelector('.flight-planner');
 if(!panel){
  panel=document.createElement('section');
  panel.className='flight-planner';
  panel.setAttribute('aria-label','Plan a flight');
  const stop=title=>'<label><small>'+title+'</small><i></i><b></b><select aria-label="'+title+'"></select></label>';
  panel.innerHTML='<div class="plan-stops">'+stop('From')+
   '<button type="button" aria-label="Swap departure and destination" title="Swap worlds">⇄</button>'+
   stop('To')+'</div><div aria-live="polite" aria-atomic="true"><a class="plan-start"></a></div>';
  const [from,to]=panel.querySelectorAll('select');
  const choose=(a,b)=>{
   q.value='Plan a flight from '+name(a)+' to '+name(b);
   update({type:'plan'});
  };
  const swap=()=>choose(panel.dataset.to,panel.dataset.from);
  panel.querySelector('button').onclick=swap;
  for(const field of [from,to]){
   for(const host of ['',...hostOrder]){
    const group=document.createElement('optgroup');
    group.label=host?'Moons of '+host:'Planets';
    for(const world of worlds){
     if((hosts[world.toLowerCase()]||'')===host)group.append(new Option(world==='Moon'?'The Moon':world,world));
    }
    field.append(group);
   }
   field.onchange=()=>from.value===to.value?swap():choose(from.value,to.value);
  }
  slot.replaceChildren(panel);
 }
 const [a,b]=match[5];
 if(panel.dataset.from===a&&panel.dataset.to===b)return;
 panel.dataset.from=a;panel.dataset.to=b;
 panel.querySelectorAll('label').forEach((label,i)=>{
  const world=match[5][i],art=label.querySelector('i');
  label.querySelector('select').value=world;
  label.querySelector('b').textContent=world==='Moon'?'The Moon':world;
  if(art.dataset.world===world)return;
  art.dataset.world=world;
  art.replaceChildren();
  if(!navigator.connection?.saveData){
   const img=document.createElement('img');
   img.alt='';img.width=256;img.height=256;img.decoding='async';
   img.onerror=()=>img.remove();
   img.src='compass/discs/'+world.toLowerCase()+'.webp';
   art.append(img);
  }
 });
 const start=panel.querySelector('a');
 start.href=match[2];
 start.textContent='Start at '+name(a);
 start.setAttribute('aria-label',start.textContent+' and fly to '+name(b)+' · Illustrated flight');
}
function flightFromSearch(raw){
 const text=queryLimit(raw).trim().toLowerCase().replace(/[.!?]$/,'').replace(/\s+/g,' ').replace(/\bthe moon\b/g,'moon');
 // Preserve the arrow before the full-text normaliser removes punctuation.
 // Match the whole request so questions about a journey stay in search.
 const route=text.replace(/^(?:fly|travel|flight) /,'');
 const forward=/^(?:from )?([a-z]+)(?: to | *(?:→|->) *)([a-z]+)$/.exec(route);
 const back=!forward&&(/^to ([a-z]+) from ([a-z]+)$/.exec(route)||/^([a-z]+) *(?:←|<-) *([a-z]+)$/.exec(route));
 if(!forward&&!back)return null;
 const [a,b]=forward?forward.slice(1):back.slice(1).reverse();
 if(a===b)return null;
 const pair=[a,b].map(id=>worlds.find(w=>w.toLowerCase()===id));
 if(!pair[0]||!pair[1])return null;
 return ['Illustrated flight','Start at '+(a==='moon'?'the Moon':pair[0]),'planets.html?leg='+a+'.'+b+'#'+a,null,'leg',pair];
}
// Explicit routes keep both endpoints in the same order in Flight, Compare and the readers.
function flightTools(slot,pair){
 if(slot.querySelector('.leg-tools'))return;
 const [a,b]=pair.map(name=>name==='Moon'?'the Moon':name);
 const tools=document.createElement('div'),reverse=document.createElement('button'),compare=document.createElement('a');
 tools.className='leg-tools';
 reverse.type='button';reverse.textContent='Reverse';
 reverse.setAttribute('aria-label','Reverse route. Start at '+b+' and fly to '+a);
 reverse.onclick=()=>{
  q.value=b+' to '+a;
  update({type:'submit'});
  slot.querySelector('.leg-tools button')?.focus({preventScroll:true});
 };
 compare.href='compare.html?a='+pair[0].toLowerCase()+'&b='+pair[1].toLowerCase();
 compare.textContent='Compare sizes';
 compare.setAttribute('aria-label','Compare sizes of '+a+' and '+b);
 tools.append(reverse,compare);
 slot.append(tools);
}
function showFlight(link,pair){
 link.className='flight-pair';
 const route=document.createElement('div');
 route.className='flight-path';
 pair.forEach((name,i)=>{
  if(i){
   const arrow=document.createElement('i');
   arrow.textContent='→';arrow.setAttribute('aria-hidden','true');route.append(arrow);
  }
  const end=document.createElement('div'),disc=document.createElement('div'),label=document.createElement('strong');
  if(!navigator.connection?.saveData){
   const img=document.createElement('img');
   img.alt='';img.width=256;img.height=256;img.decoding='async';
   img.onerror=()=>img.remove();
   img.src='compass/discs/'+name.toLowerCase()+'.webp';
   disc.append(img);
  }
  label.textContent=name;
  end.append(disc,label);route.append(end);
 });
 const action=link.querySelector('span');
 link.insertBefore(route,action);
 link.setAttribute('aria-label',action.textContent+' and fly to '+(pair[1]==='Moon'?'the Moon':pair[1])+' · Illustrated flight');
}
// Whole questions only. Keep angular size, rings and comparisons on their own paths.
function singleDiameter(raw){
 const text=raw.trim().toLowerCase().replace(/[?!.]$/,'').replace(/\s+/g,' ').replace(/’/g,"'");
 const m=/^(?:how (?:big|wide|large) is (?:the )?([a-z]+)|(?:(?:what is|what's) )?(?:the )?(?:size|diameter|mean diameter) of (?:the )?([a-z]+)|(?:(?:what is|what's) )?(?:the )?([a-z]+)(?:'s)? (?:size|diameter|mean diameter))$/.exec(text);
 if(!m)return null;
 const id=m[1]||m[2]||m[3],body=worlds.find(w=>w.toLowerCase()===id);
 if(!body)return null;
 const peers={earth:'Moon',phobos:'Deimos',deimos:'Phobos',ganymede:'Mercury',titan:'Mercury',mercury:'Ganymede'};
 const other=peers[id]||(hosts[id]&&id!=='moon'?'Moon':'Earth');
 return ['Mean diameter','Compare with '+(other==='Moon'?'the Moon':other),'compare.html?a='+id+'&b='+other.toLowerCase(),id,'single-size',body];
}
function showSingleDiameter(link,body){
 const id=body.toLowerCase(),r=meanRadius[id],label=link.querySelector('span');
 const art=document.createElement('div'),disc=document.createElement('i');
 const name=document.createElement('strong'),value=document.createElement('b');
 link.className='single-size';
 art.className='size-art';art.setAttribute('aria-hidden','true');
 if(!navigator.connection?.saveData){
  const image=document.createElement('img');
  image.alt='';image.width=256;image.height=256;image.decoding='async';
  image.onerror=()=>image.remove();
  image.src='compass/discs/'+id+'.webp';
  disc.append(image);
 }
 art.append(disc);
 name.textContent=body==='Moon'?'The Moon':body;
 value.textContent=diameterText(r);
 link.prepend(name);
 link.append(value,art,label);
}
function worldComparison(raw){
 const pair=[];
 const text=queryLimit(raw).toLowerCase().trim().replace(/\bvs\.(?=\s)/g,'vs').replace(/[?.!]$/,'').replace(/[,:\s]+/g,' ').trim().replace(/\bthe moon\b/g,'moon');
 if(!/^[a-z ]+$/.test(text))return null;
 const shape=text.split(' ').map(word=>{
  const world=worlds.find(name=>name.toLowerCase()===word);
  if(!world)return word;
  pair.push(world);return '@';
 }).join(' ');
 if(pair.length!==2||pair[0]===pair[1])return null;
 if(![
  /^(?:(?:compare |(?:the )?(?:sizes?|diameters?) of )?@ (?:vs|versus) @)(?: (?:size|diameter)(?: comparison)?)?$/,
  /^compare (?:(?:the )?(?:sizes?|diameters?) of )?@ (?:with|and|to) @$/,
  /^(?:(?:sizes?|diameters?) of @ and @|@ and @ (?:sizes?|diameters?)(?: comparison)?)$/,
  /^(?:(?:size|diameter) of |how (?:big|large) is )?@ compared (?:to|with) @$/,
  /^(?:which is (?:bigger|larger|smaller) @ or @|is @ (?:bigger|larger|smaller) than @)$/
 ].some(re=>re.test(shape)))return null;
 const [a,b]=pair.map(w=>w.toLowerCase());
 return ['Mean diameter','Compare sizes','compare.html?a='+a+'&b='+b,null,'diameters',pair];
}
// Two field notes from the same 21-world list as the light study.
const pairNotes={"mercury":["read-sol-mercury-day.html","Why does Mercury orbit twice between noons?"],"venus":["read-world-venus-superrotation.html","How can clouds race around a slow-turning planet?"],"earth":["read-world-earthshine-crescent.html","What lights the dark part of a crescent Moon?"],"mars":["read-sol-marsquake-path.html","How can a distant marsquake probe the core?"],"jupiter":["read-world-jupiter-xray-pulse.html","What made Jupiter’s X-ray aurora pulse in 2017?"],"saturn":["read-sol-saturn-hexagon.html","Why is there a hexagon at Saturn’s north pole?"],"uranus":["read-world-uranus-starlight-rings.html","How did a flickering star reveal Uranus’s rings?"],"neptune":["read-near-neptune-cloud-cycle.html","Why did many of Neptune’s bright clouds fade?"],"moon":["read-moon.html","How did Apollo mirrors measure the Moon’s retreat?"],"phobos":["read-phobos.html","Could Mars’s tides help explain the grooves on Phobos?"],"deimos":["read-deimos.html","Could one collision have smoothed the surface of Deimos?"],"io":["read-io.html","How did Juno test for a shallow magma ocean?"],"europa":["read-europa.html","How did Galileo sense salty water beneath Europa’s ice?"],"ganymede":["read-ganymede.html","What might power Ganymede’s own magnetic field?"],"callisto":["read-callisto.html","How did one impact leave rings across Callisto?"],"titan":["read-titan.html","How did Cassini spot the aftermath of methane rain?"],"enceladus":["read-enceladus.html","What did Cassini find inside Enceladus’s icy plume?"],"mimas":["read-mimas.html","Why does Mimas’s shifting orbit hint at an ocean?"],"miranda":["read-miranda.html","Could slowly flowing ice explain Miranda’s ridges and grooves?"],"ariel":["read-ariel.html","How did Webb spot carbon dioxide ice on Ariel?"],"triton":["read-triton.html","Could faint sunlight help launch Triton’s icy plumes?"]};
function showPairNotes(slot,pair){
 const suffix='?q='+encodeURIComponent(queryLimit(q.value));
 let nav=slot.querySelector('.pair-notes');
 if(!nav){
  nav=document.createElement('nav');
  nav.className='pair-notes';
  nav.setAttribute('aria-label','Read about both worlds');
  for(const name of pair){
   const a=document.createElement('a'),tag=document.createElement('small'),question=document.createElement('span');
   tag.textContent=name;
   question.textContent=pairNotes[name.toLowerCase()][1];
   a.append(tag,question);
   nav.append(a);
  }
  slot.append(nav);
 }
 // The same pair can be requested in different words. Keep the exact search on return.
 pair.forEach((name,i)=>nav.children[i].href=pairNotes[name.toLowerCase()][0]+suffix);
}
function showDiameters(link,pair){
 link.className='diameter-pair';
 const radii=pair.map(w=>meanRadius[w.toLowerCase()]);
 const largest=Math.max(...radii);
 pair.forEach((world,i)=>{
  const r=radii[i],ratio=r/largest;
  const cell=document.createElement('div'),art=document.createElement('div'),disc=document.createElement('i');
  const name=document.createElement('strong'),measurement=document.createElement('div');
  cell.className='pair-world';art.className='pair-sky';
  disc.style.setProperty('--diameter',ratio);
  art.append(disc);
  if(ratio<.01){
   const note=document.createElement('em');
   note.textContent='Under 1 px';
   art.append(note);
  }else if(!navigator.connection?.saveData){
   const img=document.createElement('img');
   img.alt='';img.width=256;img.height=256;img.decoding='async';
   img.onerror=()=>img.remove();
   img.src='compass/discs/'+world.toLowerCase()+'.webp';
   disc.append(img);
  }
  name.textContent=world;
  measurement.textContent=diameterText(r);
  cell.append(art,name,measurement);
  link.append(cell);
 });
 const key=document.createElement('div');
 key.className='pair-key';key.textContent='Illustrated to scale';
 link.append(key,link.querySelector('span'));
}
// Match questions about the mechanism. A date, place, observing request or
// different astronomical target keeps the ordinary Library route.
// The same cycle positions and north-up projection as the Space Lab controls.
// The intermediate shapes are examples within each phase.
const phases=[
 [0,'New Moon'],[10,'Waxing crescent'],[25,'First quarter'],[40,'Waxing gibbous'],
 [50,'Full Moon'],[60,'Waning gibbous'],[75,'Third quarter'],[90,'Waning crescent']
];
function phaseChoice(query){
 const form=query.replace(/^(?:please )?(?:show me |explain |tell me about |what is |what s |what are )?/,'')
  .replace(/^(?:the |a |an )/,'').replace(/^last quarter\b/,'third quarter');
 if(/^(?:(?:lunar|moon) (?:phases?|cycle)|phases? of (?:the )?moon|eight moon phases|8 moon phases|why does (?:the )?moon change shape)$/.test(form))return 25;
 const found=phases.find(([,name])=>form===name.toLowerCase()||form===name.toLowerCase()+' moon'&&!name.endsWith('Moon'));
 return found?.[0];
}
function phaseChooser(slot,query,initial){
 slot.classList.remove('world-choice');
 slot.hidden=false;
 if(slot.querySelector('.phase-wheel')?.dataset.request===query)return;
 const card=document.createElement('section');
 card.className='phase-wheel';card.dataset.request=query;
 card.setAttribute('aria-label','Eight phases of the Moon');
 const node=(parent,tag,text)=>{
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  parent.append(el);return el;
 };
 const svg=(parent,tag,attrs)=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
  parent.append(el);return el;
 };
 function shape(k){
  if(!k)return 'M0 0';
  const c=Math.cos(k*Math.PI/50),r=Math.abs(c)*122,wax=k<=50;
  const edge=wax?1:0,bend=wax===(c<0)?1:0;
  return 'M200 24 A122 122 0 0 '+edge+' 200 268 '+(r<.01?'L200 24':'A'+r+' 122 0 0 '+bend+' 200 24')+'Z';
 }
 function disc(parent){
  const art=svg(parent,'svg',{viewBox:'74 20 252 252','aria-hidden':'true',focusable:'false'});
  svg(art,'circle',{cx:200,cy:146,r:122,fill:'#0b1121',stroke:'#7794bb','stroke-width':3});
  return art;
 }
 const lead=node(card,'div');lead.className='phase-lead';
 const art=disc(lead);
 const clip=svg(svg(art,'defs',{}),'clipPath',{id:'library-sunlit'});
 const path=svg(clip,'path',{});
 const face=svg(art,'g',{'clip-path':'url(#library-sunlit)'});
 svg(face,'circle',{cx:200,cy:146,r:122,fill:'#fff2d5'});
 svg(face,'image',{href:'compass/discs/moon.webp',x:78,y:4,width:283,height:283,opacity:.86});
 const info=node(lead,'div');
 node(info,'small','Moon phases · Model');
 const status=node(info,'div');status.setAttribute('role','status');status.setAttribute('aria-atomic','true');
 const title=node(status,'h3'),amount=node(status,'p');
 const launch=node(info,'a','Open in Space Lab');
 const strip=node(card,'div');strip.className='phase-options';
 strip.setAttribute('role','group');strip.setAttribute('aria-label','Choose a Moon phase');
 function show(k){
  const name=phases.find(row=>row[0]===k)[1];
  card.dataset.cycle=k;
  path.setAttribute('d',shape(k));
  title.textContent=name;
  const lit=Math.round(50*(1-Math.cos(k*Math.PI/50)));
  amount.textContent=lit+'% of the disc lit';
  launch.href='lab.html?run=phases,'+k+'#phases';
  launch.setAttribute('aria-label','Open in Space Lab · '+name);
  for(const button of strip.children)button.setAttribute('aria-pressed',String(+button.value===k));
 }
 for(const [k,name] of phases){
  const button=node(strip,'button');button.type='button';button.value=k;
  svg(disc(button),'path',{d:shape(k),fill:'#ffe6bb'});
  node(button,'span',name);
  button.onclick=()=>{
   show(k);searchCopy?.reset();saveSearch(true);
  };
 }
 node(card,'p','As the Moon orbits Earth, our view of its sunlit half changes. We see more as it waxes and less as it wanes. North is up in this model.');
 const links=node(card,'nav');links.setAttribute('aria-label','Moon phase sources');
 node(links,'a','NASA guide').href='https://science.nasa.gov/moon/moon-phases/';
 const credits=node(links,'a','Moon map credits');credits.href='worlds.html#moon';
 credits.setAttribute('aria-label','Moon map credits. Lighting adapted from Solar System Scope, CC BY 4.0.');
 const requested=new URLSearchParams(location.search).get('cycle');
 const preset=phases.find(([k])=>String(k)===requested);
 show(preset?preset[0]:initial);
 slot.replaceChildren(card);
}
// The ALMA result is a line signal across Io, not a visible-light map.
function ioEclipse(query){
 const form=query.replace(/^(?:please )?(?:show me |explain |tell me about |what is |what happens (?:to )?)?/,'')
  .replace(/^(?:the |a |an )/,'');
 return /^(?:io(?: s)?(?: atmosphere)? (?:(?:in|during|entering) (?:an |the )?)?(?:eclipses?|jupiter s shadow)|(?:solar )?eclipses? (?:of|on|at) io|io (?:passes|moves|goes) (?:into|through) jupiter s shadow|io s eclipse and the vanishing atmosphere|why does part of io s atmosphere freeze when jupiter hides the sun)$/.test(form);
}
function showIoEclipse(slot,query){
 slot.classList.remove('world-choice');
 slot.hidden=false;
 if(slot.querySelector('.io-key')?.dataset.request===query)return;
 const card=document.createElement('section');
 card.className='io-key';card.dataset.request=query;
 card.setAttribute('aria-label','Io in Jupiter’s shadow');
 const node=(parent,tag,text)=>{
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  parent.append(el);return el;
 };
 const scene=node(card,'header');
 const title=node(scene,'div');
 node(title,'small','Io · Illustration');
 node(title,'h3','In Jupiter’s shadow');
 const disc=node(scene,'i');
 disc.setAttribute('aria-hidden','true');
 if(!navigator.connection?.saveData){
  const map=node(disc,'img');
  map.alt='';map.width=256;map.height=256;
  map.onerror=()=>map.remove();
  map.src='compass/discs/io.webp';
 }
 const strip=node(card,'div');
 strip.setAttribute('role','group');
 strip.setAttribute('aria-label','Compare Io in sunlight and eclipse');
 const note=node(card,'p');
 note.setAttribute('aria-live','polite');note.setAttribute('aria-atomic','true');
 const links=node(card,'nav');
 links.setAttribute('aria-label','Io map and measurements');
 node(links,'a','ALMA study').href='https://arxiv.org/abs/2009.07729';
 node(links,'a','Io map credits').href='worlds.html#io';
 const states={
  sun:['Sunlight','Sunlight turns frost back into gas. ALMA’s sulphur dioxide signal was about two to three times as strong as in eclipse.'],
  dark:['Eclipse','Jupiter blocks the sunlight. As Io cools, some sulphur dioxide freezes onto the surface. ALMA still detected gas in the shadow.']
 };
 function select(key){
  card.dataset.light=key;
  for(const button of strip.children)button.setAttribute('aria-pressed',String(button.value===key));
  note.textContent=states[key][1];
 }
 for(const [key,[label]] of Object.entries(states)){
  const button=node(strip,'button',label);
  button.type='button';button.value=key;
  button.onclick=()=>{
   select(key);searchCopy?.reset();saveSearch(true);
  };
 }
 select(new URLSearchParams(location.search).get('ioLight')==='sun'?'sun':'dark');
 slot.replaceChildren(card);
}
// A shadow diagram for Earth's Moon. Keep dates, locations, observing requests
// and other moons on the ordinary search path.
function lunarView(query){
 const form=query.replace(/^(?:please )?(?:show me |explain |tell me about )?/,'')
  .replace(/^(?:what is|what s|what are|what causes|what makes|how do|how does|why do|why does|how is|how are|what happens (?:in|during)|types of) /,'')
  .replace(/^(?:the|a|an) /,'');
 const match=/^(?:(total|partial|penumbral) )?(?:lunar eclipses?|moon eclipses?|eclipses? of (?:the )?moon)(?: work| happen| occur| form| caused| formed| explained| types)?$/.exec(form);
 if(match)return match[1]||'total';
 if(/^(?:blood ?moon|why is (?:a |the )?blood moon red|why is (?:the )?moon red during (?:a )?(?:total )?lunar eclipse|moon (?:turn|go) red (?:during|in) (?:a )?(?:total )?(?:lunar )?eclipse)$/.test(form))return 'total';
}
function showLunarView(slot,query,initial){
 slot.classList.remove('world-choice');
 slot.hidden=false;
 // The full-text index may finish loading during an interaction.
 if(slot.querySelector('.lunar-key')?.dataset.request===query)return;
 const card=document.createElement('section');
 card.className='lunar-key';card.dataset.request=query;
 const node=(parent,tag,copy)=>{
  const el=document.createElement(tag);
  if(copy)el.textContent=copy;
  parent.append(el);return el;
 };
 node(card,'small','Shadow model · Choose a view');
 node(card,'h3','Lunar eclipses');
 node(card,'p','At full Moon, Earth can line up between the Sun and Moon, casting a shadow on the lunar surface.');
 const strip=node(card,'div');
 strip.setAttribute('role','group');strip.setAttribute('aria-label','Type of lunar eclipse');
 const readings={
  penumbral:'The Moon crosses only the faint outer shadow, the penumbra. The dimming can be so slight that you miss it.',
  partial:'Only part of the Moon enters the dark inner shadow, the umbra. Its curved edge traces the shape of Earth.',
  total:'The whole Moon enters Earth’s dark inner shadow, the umbra. Our air scatters more blue light than red. Sunlight filtered through it can give the Moon a copper glow.'
 };
 const note=node(card,'p');
 note.setAttribute('role','status');note.setAttribute('aria-atomic','true');
 const links=node(card,'nav');
 links.setAttribute('aria-label','Lunar eclipse sources');
 const source=node(links,'a','NASA guide');
 source.href='https://science.nasa.gov/moon/eclipses/';
 const credits=node(links,'a','Moon map credits');
 credits.href='worlds.html#moon';
 credits.setAttribute('aria-label','Moon map credits. Shading adapted from Solar System Scope, CC BY 4.0.');
 function select(name){
  card.dataset.shadow=name;
  for(const button of strip.children)button.setAttribute('aria-pressed',String(button.value===name));
  note.textContent=readings[name];
 }
 for(const name of Object.keys(readings)){
  const button=node(strip,'button');
  button.type='button';button.value=name;
  node(button,'i').setAttribute('aria-hidden','true');
  node(button,'span',name[0].toUpperCase()+name.slice(1));
  button.onclick=()=>{
   select(name);
   searchCopy?.reset();
   saveSearch(true);
  };
 }
 const requested=new URLSearchParams(location.search).get('shadow');
 select(Object.keys(readings).includes(requested)?requested:initial);
 slot.replaceChildren(card);
}
function eclipseTopic(query){return /^(?:solar )?eclipses?$/.test(query)}
function eclipseLesson(query){
 const form=query.replace(/^(?:please )?(?:show me |explain |tell me about )?/,'')
  .replace(/^(?:what is|what s|what are|what causes|what makes|how do|how does|why do|why does|how is|how are|what happens (?:in|during)) /,'')
  .replace(/^(?:the |a |an )/,'');
 return /^(?:solar )?eclipses?(?: work| happen| occur| form| caused| formed| explained)?$/.test(form)
  ||/^(?:eclipses? of the sun|how (?:the )?(?:solar )?eclipses? (?:work|happen|occur)|types of solar eclipses?|solar eclipse types)$/.test(form);
}
function showEclipseLesson(slot){
 slot.classList.remove('world-choice');
 slot.hidden=false;
 if(slot.firstElementChild?.classList.contains('eclipse-key'))return;
 const key=document.createElement('section'),title=document.createElement('h3'),text=document.createElement('p'),choices=document.createElement('div');
 key.className='eclipse-key';
 title.textContent='Solar eclipses';
 text.textContent='The Moon passes between Earth and the Sun. How much it hides depends on its apparent size and how closely the discs line up.';
 choices.setAttribute('role','group');choices.setAttribute('aria-label','Open a solar eclipse model in Space Lab');
 // Use the same two parameters as the Ring, Totality and Crescent controls.
 // The Sun has radius 32. Separation is in hundredths of that radius.
 for(const [name,ratio,offset] of [['Annular',94,0],['Total',103,0],['Partial',100,66]]){
  const link=document.createElement('a'),label=document.createElement('span');
  link.href='lab.html?run=eclipse,'+ratio+','+offset+'#eclipse';
  link.setAttribute('aria-label',name+' solar eclipse in Space Lab');
  label.textContent=name;
  const svg=(tag,attrs,parent)=>{
   const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
   for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
   parent.append(el);return el;
  };
  const art=svg('svg',{viewBox:'0 0 120 108','aria-hidden':'true',focusable:'false'},link);
  const id='eclipse-key-'+ratio;
  const total=ratio===103;
  function light(suffix,stops){
   const g=svg('radialGradient',{id:id+suffix},art);
   for(const [offset,c,a] of stops)svg('stop',{offset,'stop-color':c,'stop-opacity':a},g);
   return 'url(#'+id+suffix+')';
  }
  const halo=light('halo',[[0,'#fff9dc',1],[.49,'#fff3d1',1],[.57,total?'#e7ebff':'#ffb046',.88],[.69,total?'#a3baff':'#fa690b',.32],[1,'#8a4418',0]]);
  const face=light('sun',[[0,'#fff9d5',1],[.8,'#ffda73',1],[1,'#fffad8',1]]);
  svg('circle',{cx:60,cy:54,r:60,fill:halo},art);
  if(total){
   for(let i=0;i<38;i++){
    const extent=(12+8*Math.cos(i*2.1)+6*Math.sin(i*1.65)).toFixed(2);
    svg('path',{d:'M57 23Q61 9 60 '+(22-extent)+'Q64 11 63 23Z',fill:'#eff6ff',opacity:.09+.08*Math.cos(i*4),transform:'rotate('+(i*360/38)+' 60 54)'},art);
   }
  }
  svg('circle',{cx:60,cy:54,r:32,fill:face},art);
  svg('circle',{cx:60+32*offset/100,cy:54,r:32*ratio/100,fill:'#030611'},art);
  link.append(label);choices.append(link);
 }
 const tag=document.createElement('small');tag.textContent='Space Lab · Choose a model';
 key.append(tag,title,choices,text);slot.replaceChildren(key);
}
// Only a question about the method gets this example. Leave named worlds,
// specific instruments, gases other than CO2 and broader chemistry to search.
function airTopic(q){return /^(?:exoplanet atmospheres?|transit spectroscopy)$/.test(q)}
function airQuestion(q){
 if(airTopic(q))return true;
 const topic=q.replace(/^(?:please )?(?:(?:explain|show me|tell me about) |how (?:do|does|can|did) (?:we|you|scientists|astronomers|webb) )?/,'');
 return /^(?:(?:find|see|study|probe|measure|detect|analyse|analyze|observe|read) )?(?:(?:an|the) )?(?:exoplanet(?: s)? atmospheres?|atmospheres? (?:of|on|around) (?:an |the )?exoplanet)$/.test(topic)
  ||/^(?:(?:know|tell|find out) )?what (?:is|s|gases are|molecules are) in (?:an |the )?(?:exoplanet(?: s)? atmospheres?|atmospheres? of (?:an |the )?exoplanet)$/.test(topic)
  ||/^(?:(?:(?:know|tell) )?what gases are|(?:find|see|detect|identify|look for|measure) (?:gases|carbon dioxide)) (?:on|around|in) (?:an |the )?exoplanet(?: s)?(?: atmospheres?)?$/.test(topic)
  ||/^carbon dioxide (?:on|in) (?:an )?exoplanet(?: atmospheres?)?$/.test(topic)
  ||/^(?:(?:what is|how does) )?(?:exoplanet )?transit spectroscopy(?: work)?$/.test(topic)
  ||/^(?:how (?:does )?transmission spectroscopy works?|how (?:does )?a transmission spectrum works?|use (?:transmission|transit) spectroscopy)$/.test(topic);
}
function airExample(q){
 if(!airQuestion(q))return null;
 const feature=q.includes('carbon dioxide');
 return ['Webb · NIRSpec','WASP-39 b',feature?'atmosphere.html#co2':'atmosphere.html#spectrum','wasp','air-view'];
}
function showAir(slot,match){
 slot.classList.remove('world-choice');
 slot.hidden=false;
 if(slot.firstElementChild?.dataset.air===match[2])return;
 const el=(name,label)=>{
  const e=document.createElement(name);
  if(label)e.textContent=label;
  return e;
 };
 const card=el('section'),art=el('a'),tools=el('nav');
 card.className='air-view';card.dataset.air=match[2];
 art.href='atmosphere.html#transit';art.className='air-art';
 art.append(el('small',match[0]),el('h3',match[1]),el('span','Transit diagram'),el('i'));
 const line=el('p','As the planet crosses its star, some starlight filters through its atmosphere. Carbon dioxide absorbs more near 4.3 µm. That’s why the amount of light blocked peaks there.');
 tools.setAttribute('aria-label','Explore Webb’s observation of WASP-39 b');
 for(const [id,label] of [['spectrum','Spectrum'],['co2','Trace CO₂']]){
  const a=el('a',label);
  a.href='atmosphere.html#'+id;
  if(match[2]===a.getAttribute('href'))tools.prepend(a);
  else tools.append(a);
 }
 card.append(art,line,tools);slot.replaceChildren(card);
}
// A detail from the same five-degree illustration as the crater reader.
function firstLightCard(link){
 link.classList.add('first-light');
 const make=(tag,props)=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(props))el.setAttribute(k,v);
  return el;
 };
 const art=make('svg',{viewBox:'0 46 400 134','aria-hidden':'true',focusable:'false'});
 const path=(d,stroke,width,fill='none')=>make('path',{d,stroke,'stroke-width':width,fill,'stroke-linejoin':'round'});
 art.append(
  path('M0 130L80 104 128 156H292L348 104H400V180H0Z','none',0,'#182844'),
  path('M80 104L128 156H292L324.924 125.428Z','none',0,'#080d1b'),
  path('M80 104L128 156H292L348 104','#93abc9',3),
  path('M0 130L80 104M324.924 125.428L348 104H400','#ffda98',4),
  path('M22.221 98.945L80 104 324.924 125.428','#ffcf81',2),
  make('circle',{cx:22.221,cy:98.945,r:10,fill:'#fff2b9'})
 );
 link.append(art);
}
// Order matches the eight painted cells in universe/route.webp.
const stopDetails=['From lunar orbit','Rings of dust','Stellar nursery','Supernova remnant','A black hole’s shadow','Spiral galaxy','Einstein ring','A ring of light'];
const flightStops=[
 ['earthrise','Earthrise','Apollo 8 · visible light','earthrise'],
 ['tauri','HL Tauri','ALMA · millimetre','hl tauri|hl tau','tauri.html'],
 ['carina','Cosmic Cliffs','Webb · infrared','cosmic cliffs'],
 ['crab','Crab Nebula','Webb · infrared','crab nebula','crab.html#webb'],
 ['blackhole','Sagittarius A*','EHT · radio','sagittarius a|sagittarius a star','gravity.html#ring'],
 ['andromeda','Andromeda','WISE · infrared','andromeda|andromeda galaxy|m31|messier 31'],
 ['euclid','NGC 6505','Euclid · imaging','ngc6505','lens.html'],
 ['cosmos','COSMOS-Web Ring','Webb · infrared','cosmos web ring|gravity s ring']
];
// Exact destinations have a short reading list in the page. Keep the full
// index for open questions, including the wider Sagittarius A region.
const flightReadings={
 earthrise:['path-earthrise-window'],
 tauri:['tauri','fly-alma-spacing'],
 carina:['cliffs'],
 crab:['crab'],
 blackhole:['horizon','sky-s2-precession'],
 andromeda:['andromeda'],
 euclid:['lens'],
 cosmos:['cosmos','sky-cosmos-shear-map']
};
function forDestination(id){
 const list=flightReadings[id].map(key=>rows.find(row=>row.id===key)).filter(Boolean);
 // This ring has its own magnifier. Euclid's NGC 6505 is a different lens.
 const ring=id==='cosmos'&&$('#ring-question')?.content.firstElementChild;
 if(ring)list.unshift({id:'ring-study',el:ring});
 return list;
}
const flightLabels={
 andromeda:'Hubble · Andromeda',
 horizon:'EHT · Sagittarius A*',
 'sky-s2-precession':'S2 · Stellar orbit',
 lens:'Euclid · NGC 6505',
 cosmos:'COSMOS-Web · Deep field',
 'sky-cosmos-shear-map':'COSMOS · Weak lensing'
};
// Use the same circular order as the Flight controls. This is a Library
// link, so the visitor can read about the next stop before flying there.
function offerNext(destination){
 const next=$('#next-destination');
 if(!next)return;
 next.hidden=!destination;
 if(!destination){next.removeAttribute('href');return}
 const n=(destination.index+1)%flightStops.length;
 const name=flightStops[n][1];
 next.href='library.html?q='+encodeURIComponent(name)+'#chapters';
 next.style.setProperty('--place',n*100/(flightStops.length-1)+'%');
 next.querySelector('small').textContent='Next stop · '+(n+1)+'\u00a0of\u00a0'+flightStops.length;
 next.querySelector('span').textContent=name;
}
// Exact object names only. Leave the Crab pulsar lesson and open questions alone.
function crabView(subject){
 const clean=subject.replace(/^(?:compare|the) (?:the )?/,'');
 const target=clean.replace(/ (?:detail|close up)$/,'');
 const object=/^(?:crab(?: nebula)?|m1|messier ?1)$/;
 const prefix=/^(hubble|webb|visible(?: light)?|infrared) (?:the )?/;
 const suffix=/ (?:in |with )?(hubble|webb|visible(?: light)?|infrared)$/;
 const instrument=target.match(prefix)||target.match(suffix);
 const name=instrument?target.replace(instrument[0],''):target;
 if(!object.test(name))return;
 const first=instrument?(/^(hubble|visible)/.test(instrument[1])?'hubble':'webb'):'';
 return {first,detail:clean!==target,compare:subject.startsWith('compare ')};
}
function showCrab(slot,target){
 const frame=$('#crab-views')?.content.firstElementChild;
 if(!frame)return false;
 const {first,detail,compare}=target.crab;
 const key=(target.subject==='crab nebula'?'named-':'')+(first||'both')+(detail?'-detail':'')+(compare?'-compare':'');
 slot.classList.remove('world-choice');
 slot.hidden=false;
 if(slot.firstElementChild?.dataset.crab===key)return true;
 const card=frame.cloneNode(true);
 card.dataset.crab=key;
 const views=card.querySelector('.crab-fields');
 const intro=card.querySelector('.crab-name');
 if(target.subject==='crab nebula')intro.textContent='M1 · Supernova remnant';
 for(const link of views.children){
  if(detail){
   link.href=link.getAttribute('href')+'-detail';
   link.querySelector('em').append(' · 2.2×');
  }
 }
 if(first){
  const selected=views.querySelector('.'+first);
  selected.classList.add('matched-band');
  views.prepend(selected);
 }
 if(compare)card.querySelector('.compare-field').classList.add('matched-band');
 slot.replaceChildren(card);
 return true;
}
function flightTarget(query){
 const subject=query.replace(/^(?:fly to|inspect|explore|visit) (?:the )?/,'');
 const crab=crabView(subject);
 if(crab&&query.startsWith('inspect '))crab.detail=true;
 const index=crab?flightStops.findIndex(row=>row[0]==='crab'):flightStops.findIndex(row=>row[3].split('|').includes(subject));
 if(index<0)return false;
 // Sagittarius A names a wider region. Require the star for the compact source.
 if(subject==='sagittarius a'&&!/a\s*\*[?.!\s]*$/i.test(q.value))return false;
 return {index,subject,id:flightStops[index][0],crab};
}
function flightStop(slot,query,target){
 if(target.crab&&showCrab(slot,target))return true;
 const {index,subject}=target;
 const [id,name,source,,story]=flightStops[index];
 // The offline file viewer offers Inspect from the photograph itself.
 const inspect=!story&&location.protocol!=='file:'&&query.startsWith('inspect ');
 const image=story||'universe.html'+(inspect?'?lens='+id+'.detail':'')+'#'+id;
 slot.classList.remove('world-choice');
 slot.hidden=false;
 const title=subject===norm(name)?stopDetails[index]:name;
 if(slot.firstElementChild?.dataset.observation===image){
  slot.querySelector('strong').textContent=title;
  return true;
 }
 const card=document.createElement('div');
 card.className='flight-choice';
 card.dataset.observation=image;
 card.style.setProperty('--place',index*100/7+'%');
 const add=(tag,text)=>{
  const part=document.createElement(tag);
  part.textContent=text;card.append(part);return part;
 };
 add('small','Illustrated flight');
 const mark=add('i','');
 mark.setAttribute('aria-hidden','true');
 add('strong',title);
 add('p',source);
 const action=(text,href)=>{
  const link=add('a',text);
  link.href=href;link.setAttribute('aria-label',text+' · '+name);
 };
 action('Fly here','flight.html#'+id);
 action(inspect?'Inspect detail':story?'Observation':'View photo',image);
 slot.replaceChildren(card);
 return true;
}
function jump(query,observation,namedPlanet,satellite,family,destination){
 const slot=$('#jump'),words=meaning(query);
 const field=catalogueView(query);
 const view=reachTerms.get(query);
 if(view){reachOffer(slot,view);return}
 if(field){offerPortrait(slot,field);return}
 const previousWorld=slot.classList.contains('world-choice');
 // A named satellite in eclipse is not Earth's solar eclipse exercise.
 const eclipseQuery=!observation&&/\beclips(?:e|es|ed)\b/.test(words);
 let otherMoons=[];
 if(eclipseQuery){
  const tokens=words.split(' ');
  otherMoons=worlds.filter(n=>n!=='Moon'&&hosts[n.toLowerCase()]&&tokens.includes(n.toLowerCase()));
  if(otherMoons.length===1)satellite=otherMoons[0];
 }
 if(satellite&&!observation){
  const url='planets.html#'+satellite.toLowerCase();
  slot.hidden=false;
  if(!previousWorld||slot.firstElementChild?.getAttribute('href')!==url)offerWorld(slot,satellite,url);
  return;
 }
 const ex=otherMoons.length||gravity.some(item=>item.terms.includes(query))?null:experimentFor(words);
 if((namedPlanet&&!observation)||(onShelf(query)&&observation?.[4]!=='signal')){
  slot.classList.remove('world-choice');
  slot.hidden=true;slot.replaceChildren();return;
 }
 // Plural search terms also match articles about a moon. Only offer
 // Earth's Moon as a Flight destination when it is a singular target.
 const earthMoon=/^\s*(?:earth['’]s\s+moon|(?:the\s+)?moon\s+of\s+earth)[?!.]*\s*$/i.test(q.value);
 const pluralOnly=/\bmoons\b/i.test(q.value)&&!/\bmoon\b/i.test(q.value);
 const targets=earthMoon?["Moon"]:worlds.filter(n=>(n!=='Moon'||!pluralOnly)&&(' '+words+' ').includes(' '+n.toLowerCase()+' '));
 const world=/\btransit time to\b/.test(words)?null:targets.find(n=>n!=='Moon'&&worlds.indexOf(n)>8)||targets[0];
 const lunar=/\b(lunar eclipse|eclipse of the moon|moon eclipse|eclipse of moon)\b/.test(words);
 const voidStory=/\b(voids?|bootes|great nothing|cosmic web)\b/.test(words);
 const film=filmFor(query);
 const preset=lunar?null:presetFor(query,words);
 const webb=webbView(query);
 if(film&&!observation&&!webb){cinemaResults(slot,film);return}
 const match=observation||webb|| (voidStory?['Space Lab','What is a void in space?','cosmic-void.html']:lunar?null:preset?preset:ex?['Space Lab',ex[1],'lab.html#'+ex[0]]:world?[hosts[world.toLowerCase()]?'Moon flight':'Planet flight','Fly around '+(world==='Moon'?'the ':'')+world,'planets.html#'+world.toLowerCase()]:null);
 if(match?.[4]==='air-view'){showAir(slot,match);return}
 if(match?.[4]==='phase-wheel'){phaseChooser(slot,query,match[5]);return}
 if(match?.[4]==='io-key'){showIoEclipse(slot,query);return}
 if(match?.[4]==='lunar-key'){showLunarView(slot,query,match[5]);return}
 if(match?.[4]==='eclipse-key'){showEclipseLesson(slot);return}
 if(match?.[4]==='red-spot'){showSpot(slot);return}
 if(match?.[4]==='sunray'){solarDial(slot,match);return}
 if(match?.[4]==='beam'){lunarBeam(slot,match);return}
 if(match?.[4]==='planner'){showPlanner(slot,match);return}
 if(family&&!observation&&(!ex||ex[0]==='resonance')&&!preset&&!webb&&!film){
  showFamily(slot,family);return;
 }
 if(!match&&destination&&flightStop(slot,query,destination))return;
 const same=match&&!slot.firstElementChild?.dataset.programme&&slot.firstChild?.getAttribute('href')===match[2]&&slot.firstChild.classList.contains('single-size')===(match[4]==='single-size')&&slot.firstChild.classList.contains('cruise')===(match[4]==='cruise')&&slot.firstChild.classList.contains('lab-preview')===(match[4]==='plot');
 if(world&&!/\bmoons\b/i.test(q.value)&&match?.[2]==='planets.html#'+world.toLowerCase()&&(query===world.toLowerCase()||query==='the moon'||earthMoon)){
  slot.hidden=false;
  if(!previousWorld||!same)offerWorld(slot,world,match[2]);
  return;
 }
 slot.classList.remove('world-choice');
 if(same&&!previousWorld){
  // A new query can keep the destination while changing the invitation.
  if((match[2].startsWith('planets.html#')||match[2]==='journal-pair.html'||match[2]==='journal-rings.html')&&slot.firstChild.firstChild.textContent!==match[0]){
   slot.firstChild.firstChild.textContent=match[0];
   slot.firstChild.lastChild.textContent=match[1];
   slot.firstChild.classList.toggle('webb-view',!!observation);
  }
  return;
 }
 slot.hidden=!match;if(!match){slot.replaceChildren();return}
 const link=document.createElement('a'),tag=document.createElement('small'),label=document.createElement('span');
 if(webb||observation)link.className=match[3]==='sun'?'webb-view solar-link':'webb-view';
 tag.textContent=match[0];label.textContent=match[1];link.href=match[2];link.append(tag,label);
 if(match[4]==='arc-trace'){
  const photo=document.createElement('img'),credit=document.createElement('em');
  link.className='arc-observation';
  photo.alt='';
  photo.onerror=()=>{
   photo.onerror=()=>photo.remove();
   photo.src='plates-radio/apjac449af11_hr.jpg';
  };
  photo.src='plates-radio/figure11.webp';
  credit.textContent='I. Heywood et al. · Fig. 11 · crop · CC BY 4.0';
  link.prepend(photo);
  link.append(credit);
 }
 if(match[4]==='first-light')firstLightCard(link);
 if(match[4]==='departure')previewDeparture(link,match[5]);
 if(match[4]==='study')lightBadge(link,match[5]);
 if(match[4]==='study'&&match[5]===90){edgeViews(slot,link,match[6],match[7]);return}
 if(match[4]==='diameters')showDiameters(link,match[5]);
 if(match[4]==='gallery')galleryPreview(link);
 if(match[4]==='atlas')atlasPreview(link,match);
 if(match[4]==='single-size')showSingleDiameter(link,match[5]);
 if(match[4]==='cruise'){cruiseCard(slot,link,match[5]);return}
 if(match[4]==='leg'){
  showFlight(link,match[5]);
  link.classList.add('direct-leg');
 }
 if(match[4]==='radio')drawRadio(link,match[5]);
 if(match[4]==='plot')drawLabPlot(link,match[5]);
 if(match[4]==='signal')drawSignal(link,match[5]);
 if(match[4]==='miranda')previewMiranda(link,match[5]);
 if(match[4]==='flyby')drawFlyby(link,match[5]);
 if(outerTitle(query)){
  link.className='outer-entry';
  const worlds=document.querySelector('.outer-thread .outer-worlds');
  if(worlds)link.append(worlds.cloneNode(true));
 }
 if(match[3]==='quest-webb-timeseries'){
  link.classList.add('mode-view');
  link.insertAdjacentHTML('beforeend',"<div aria-hidden=\"true\" class=\"mode-strip\"><div><i style=\"left:0.000000%;width:14.571429%;background:#8bdfff\"></i></div><div><i style=\"left:0.714286%;width:57.321429%;background:#a4e5bc\"></i></div><div><i style=\"left:11.607143%;width:35.392857%;background:#ffb287\"></i><i style=\"left:51.035714%;width:47.964286%;background:#ffb287\"></i></div><div><i style=\"left:0.000000%;width:100.000000%;background:#d2b6ff\"></i></div></div>");
 }
 if(match[2]==='journal.html#orion'){
  link.className='sword-entry';
  const icon=document.getElementById('sword-icon');
  if(icon)link.append(icon.content.cloneNode(true));
 }
 slot.replaceChildren(link);
}
// Keep a host designation and its planet suffix together. Only expand a second
// suffix when the text explicitly says "b and c", as in the Kepler-36 label.
function designations(text){
 const keys=[];
 const pattern=/\b(wasp|trappist|kepler|toi|hd|gj|lhs|kelt|hat ?p|k2) ?(\d{1,6}) ?([b-h])\b(?: and ([b-h])\b)?/g;
 for(const [,prefix,number,letter,pair] of text.matchAll(pattern)){
  const host=prefix.replace(' ','')+'-'+number;
  keys.push(host+letter);
  if(pair)keys.push(host+pair);
 }
 return keys;
}
function planetReadings(keys){
 // The compact index is populated only when a full designation is searched.
 // When the optional article index arrives, update just the body matches.
 const hits=[];
 for(const r of rows){
  if(!r.catalogue)r.catalogue={label:designations(r.name),title:designations(r.title)};
  const c=r.catalogue;
  if(r.body&&!c.body)c.body=designations(r.body);
  const direct=keys.filter(k=>c.label.includes(k));
  const coverage=keys.filter(k=>direct.includes(k)||c.title.includes(k)||c.body?.includes(k)).length;
  if(coverage)hits.push({row:r,coverage,direct:direct.length,order:keys.indexOf(direct[0])});
 }
 return hits.sort((a,b)=>b.coverage-a.coverage||b.direct-a.direct||a.order-b.order).map(h=>h.row);
}
const emptyCopy=$('#empty').textContent;
function alternatives(keys){
 const el=$('#empty');
 if(el.hidden)return;
 el.textContent=emptyCopy;
 if(keys.length!==1)return;
 const host=keys[0].slice(0,-1);
 const related=rows.filter(r=>r.catalogue?.label.some(k=>k.slice(0,-1)===host));
 if(!related.length)return;
 el.textContent='No exact match. Try these readings from the same system.';
 for(const row of related){
  const a=document.createElement('a');
  a.href=row.el.getAttribute('href')+'?q='+encodeURIComponent(queryLimit(q.value));
  a.textContent=row.el.querySelector('small').textContent+' →';
  el.append(a);
 }
}
// Requests for multiple spectra and the detector break are different from
// the single spectrum, general-purpose redshift experiment and other planets.
function modeComparison(query){
 const title=/^(?:mind the gap|webb time series spectroscopy|why did webb plot four spectra of the same planet)$/;
 const detector=/^(?:webb )?(?:nirspec(?: g395h)?|g395h) (?:detector )?gap$/;
 const plural=/^(?:webb )?(?:4|four) (?:transmission spectra|spectra|observing modes|modes)$/;
 const named=wasp39.test(query);
 const subject=named?query.replace(wasp39,' ').replace(/\b(?:of|for|on)\b/g,' ').replace(/ +/g,' ').trim():query;
 const comparison=plural.test(subject)&&(named||subject.startsWith('webb '));
 const ranges=named&&/^(?:webb )?(?:detector gap|wavelength coverage|instrument overlap|compare wavelengths)$/.test(subject);
 if(!title.test(query)&&!detector.test(subject)&&!comparison&&!ranges)return null;
 const id='quest-webb-timeseries';
 return ['WASP-39 b · Webb','Compare four observing modes','read-'+id+'.html?q='+encodeURIComponent(queryLimit(q.value))+'#coverage',id];
}
// Map a complete day/night request to one sphere. Keep the original
// wording for articles and leave phase names, times and comparisons alone.
function terminatorWorld(words){
 if(!/\b(?:terminator|day|half|line|boundary)\b/.test(words)||/\bmoons\b/i.test(q.value))return;
 const text=words.replace(/^(?:show me|show|what is|what s) /,'').replace(/^the /,'')
  .replace(/\b(?:earth s moon|moon of earth|lunar)\b/g,'moon').replace(/\bthe moon\b/g,'moon');
 const names=worlds.filter(name=>(' '+text+' ').includes(' '+name.toLowerCase()+' '));
 if(names.length>1)return;
 const target=names[0]||'Moon';
 const phrase=names.length?text.replace(new RegExp('\\b'+target.toLowerCase()+'\\b(?: s\\b)?'),'@'):text;
 const boundary=phrase.replace(/^@ (?:the )?/,'').replace(/ (?:on |of |for )?@$/,'');
 if(/^(?:terminator|day (?:and )?night (?:line|boundary)|(?:line|boundary) between day and night|where (?:does day meet|day meets) night)$/.test(boundary))return target;
 if(/^(@ day and night|day (?:and )?night (?:on|for) @|@ half (?:lit|light)|half lit @|half light (?:on |for )?@)$/.test(phrase))return target;
}
// Accept an explicit lighting or detail request for one world. Do not
// reinterpret plain names, lunar phases or questions about observations.
function lightStudy(words){
 // Keep the multiplication sign local to the model shortcut. Article ranking uses the original query.
 if(q.value.includes('×'))words=norm(q.value.replace(/\b2\s*×/g,'2x '));
 const edge=terminatorWorld(words);
 const tokens=words.split(' ');
 const names=edge?[edge]:worlds.filter(name=>tokens.includes(name.toLowerCase()));
 const general=/^(?:(?:solar system )?light study|move the light|play (?:one )?light cycle)$/.test(words);
 if(general)names.push('Jupiter');
 if(names.length!==1||/\bmoons\b/i.test(q.value))return;
 const id=names[0].toLowerCase(),name=id==='moon'?'the Moon':names[0];
 const phrase=general?'light study':
  words.replace(/\bthe moon\b/,'moon').replace(new RegExp('\\b'+id+'\\b(?: s\\b)?'),'@');
 const still=location.protocol==='file:'||navigator.connection?.saveData;
 let phase=46,zoom=false,label='Move the light on '+name;
 if(/^(?:@ (?:in )?(?:thin )?crescent|(?:thin )?crescent (?:on |of )?@|@ as a crescent)$/.test(phrase)){
  if(id==='moon')return; // The lunar phases experiment explains the Moon's changing shape.
  phase=145;label='See '+name+' as a crescent';
 }else if(edge){
  phase=90;label='Trace the terminator on '+name;
 }else if(/^(?:@ (?:close up|closeup|detail|(?:at )?2x)|(?:close up|closeup|detail|2x) (?:of )?@|zoom (?:into |in on |in |on )?@|look closer at @|2x light study (?:of |on |for )?@|@ 2x light study|(?:see |show me )?@ up close)$/.test(phrase)
  || (!['venus','jupiter','saturn','uranus','neptune'].includes(id)&&/^(?:@ surface|surface (?:of )?@)$/.test(phrase))
  || (['mimas','moon','mercury','callisto'].includes(id)&&/^(?:@ craters?|craters? (?:on |of )?@)$/.test(phrase))
  || (id==='europa'&&/^(?:@ (?:cracks|ice)|(?:cracks|ice) on @)$/.test(phrase))){
  zoom=true;label='Look closer at '+name;
 }else if(!general&&!/^(?:@ (?:light|lighting|light study|sunlight|light cycle)|(?:light|lighting|sunlight|light study|move the light) (?:on |for )?@)$/.test(phrase))return;
 const base=location.protocol==='file:'?'index.html':'./';
 const href=base+'?world='+id+(still?'':'&light='+phase+(edge?'&lesson=terminator':zoom?'&detail=2':''))+'#sky-orbits';
 if(still)return ['Fixed light · Illustration','Explore '+name,href,null,'study',null];
 return ['Light model · '+(zoom?'2×':phase+'°'),label,href,null,'study',phase,id,name];
}
// The same projected terminator as the study, drawn without loading a surface map.
// Three views of the same simplified globe. No map or live renderer in search.
function edgeViews(slot,link,id,name){
 link.classList.add('sunline');
 const icon=link.querySelector('svg');
 icon.setAttribute('viewBox','0 0 100 100');
 icon.innerHTML='<defs>'+
  '<radialGradient id="night-wash" cx=".75" cy=".25" r=".8"><stop stop-color="#324969"/><stop offset="1" stop-color="#070f21"/></radialGradient>'+
  '<linearGradient id="day-wash"><stop stop-color="#fff5cb"/><stop offset=".75" stop-color="#f3bd79"/><stop offset="1" stop-color="#ca7551"/></linearGradient>'+
  '</defs><circle cx="50" cy="50" r="48" fill="none" stroke="#b3cee7" stroke-width=".7" stroke-dasharray="1 3"/>'+
  '<g transform="rotate(33 50 50)"><circle cx="50" cy="50" r="38" stroke="#90a1bb" fill="url(#night-wash)"/>'+
  '<path d="M50 12a38 38 0 0 0 0 76Z" fill="url(#day-wash)"/>'+
  '<path d="M12 50h76M24 23q26 16 52 0M24 77q26-16 52 0M50 12C18 28 18 72 50 88C82 72 82 28 50 12Z" fill="none" stroke="#a3969a" opacity=".6" stroke-width=".75"/>'+
  '<path d="M50 4v92" stroke="#fff5dd" stroke-width="1.6" stroke-dasharray="3 3"/><circle cx="50" cy="12" r="2.5" fill="#fff5dd"/></g>';
 const clue=document.createElement('p');
 clue.textContent='At 90°, the line between day and night cuts the disc in half.'+(['saturn','uranus'].includes(id)?' Rings can cast separate shadows.':'');
 link.append(clue);
 const ends=document.createElement('div');
 ends.className='sunline-ends';
 for(const [angle,view] of [[0,'Full'],[145,'Crescent']]){
  const a=document.createElement('a');
  a.href='./?world='+id+'&light='+angle+'#sky-orbits';
  a.setAttribute('aria-label',view+' · '+angle+'° on '+name);
  phaseIcon(a,angle);
  a.append(view+' · '+angle+'°');
  ends.append(a);
 }
 slot.replaceChildren(link,ends);
}
function lightBadge(link,phase){
 link.className='light-study';
 if(phase!==null)phaseIcon(link,phase);
}
function phaseIcon(link,phase){
 const r=Math.cos(phase*Math.PI/180);
 const edge=phase===90?'L12 22':'A'+(10*Math.abs(r)).toFixed(3)+' 10 0 0 '+(r>0?1:0)+' 12 22';
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','-4 -4 32 32');
 svg.innerHTML='<circle cx="12" cy="12" r="14" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width=".4" stroke-dasharray=".35 1.85"/><circle cx="12" cy="12" r="10" fill="#101928" stroke="#89bade" stroke-width=".25"/><path fill="currentColor"/>';
 svg.lastChild.setAttribute('d','M12 2'+edge+'A10 10 0 0 1 12 2Z');
 link.append(svg);
}
// Use the same phase geometry as search. Do not load a map or the article index here.
// Each illustration is a direct science reading when 3D flight is unavailable.
// Match a specific departure only. A bare moon name still opens ordinary flight.
const voyageStarts=new Map();
function previewDeparture(link,stops){
 link.classList.add('voyage-start');
 const trail=document.createElement('div');
 trail.className='route-moons';
 trail.setAttribute('aria-hidden','true');
 for(const stop of stops){
  const art=stop.querySelector('svg').cloneNode(true);
  // The original strip can reappear after clearing the search. Isolate paint IDs.
  for(const node of art.querySelectorAll('[id]'))node.id='result-'+node.id;
  for(const node of art.querySelectorAll('[clip-path],[stroke],[fill]')){
   for(const key of ['clip-path','stroke','fill']){
    const paint=node.getAttribute(key);
    if(paint?.startsWith('url(#'))node.setAttribute(key,paint.replace('url(#','url(#result-'));
   }
  }
  trail.append(art);
 }
 const names=stops.slice(1).map(stop=>stop.querySelector('span').textContent);
 const next=document.createElement('p');
 next.textContent='Then '+names[0]+', '+names[1]+' and '+names[2];
 link.append(trail,next);
}
// The static links lead to the same eight readers. Load portraits only near their shelf.
{
 const directory=$('.planet-ribbon .moon-directory');
 if(directory){
  const link=document.createElement('a');
  link.className='moon-gateway';
  link.href='library.html?q=Moons#chapters';
  link.append(...directory.querySelector('summary').childNodes);
  directory.replaceWith(link);
 }
 const paint=group=>{
  for(const link of group.querySelectorAll('[data-planet]')){
   const img=document.createElement('img');
   img.alt='';img.width=256;img.height=256;img.decoding='async';
   img.addEventListener('error',()=>img.remove(),{once:true});
   img.src='compass/discs/'+link.dataset.planet.toLowerCase()+'.webp';
   link.querySelector('i').append(img);
  }
 };
 const lazy=!navigator.connection?.saveData&&window.IntersectionObserver&&
  new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
    lazy.unobserve(entry.target);paint(entry.target);
   }
  },{rootMargin:'100px 0px'});
 for(const group of all('.planet-ribbon')){
  for(const link of group.querySelectorAll('[data-planet]')){
   link.href='library.html?q='+encodeURIComponent(link.dataset.planet)+'#chapters';
  }
  if(lazy)lazy.observe(group);
 }
}
const journeys=$('#time-journey');
if(journeys){
 for(const a of journeys.querySelectorAll('a[data-time-query]')){
  a.href='library.html?q='+encodeURIComponent(a.dataset.timeQuery)+'#chapters';
 }
 for(const pic of journeys.querySelectorAll('img')){
  if(!pic.complete)pic.addEventListener('error',()=>pic.remove(),{once:true});
  else if(!pic.naturalWidth)pic.remove();
 }
}
let restoreVoyage;
const departure=$('#moon-voyage');
if(departure){
 const ports=Array.from(departure.querySelectorAll('a[data-moon]'));
 const destination=link=>({href:link.getAttribute('href'),label:link.getAttribute('aria-label')});
 const readings=ports.map(destination);
 for(const [i,link] of ports.entries()){
  const name=link.querySelector('span').textContent;
  link.href='planets.html?voyage=moons&start='+link.dataset.moon+'#'+link.dataset.moon;
  link.setAttribute('aria-label','Start Moon Voyage at '+name);
  const stops=ports.slice(i).concat(ports.slice(0,i));
  for(const prefix of ['moon voyage ','moon voyage at ','moon voyage from ','start moon voyage at ','start moon voyage from ']){
   const term=norm(prefix+name);
   moonVoyageQueries.add(term);
   voyageStarts.set(term,['Moon Voyage · 4 stops','Start at '+name,link.getAttribute('href'),null,'departure',stops]);
  }
 }
 departure.querySelector('small').textContent='Flight · 4 stops';
 departure.querySelector('p').textContent='Choose your first moon';
 // Keep the four original articles in the static markup. Search always
 // points to the flight captured above, whichever mode the shelf shows.
 const picker=departure.querySelector('.mv-switch');
 if(picker){
  const choices=Array.from(picker.querySelectorAll('button'));
  const flights=ports.map(destination);
  const missions={io:'Juno',europa:'Galileo',enceladus:'Cassini',titan:'Cassini'};
  const notes=ports.map(a=>{
   const note=document.createElement('i');
   note.textContent=missions[a.dataset.moon];
   note.setAttribute('aria-hidden','true');
   note.hidden=true;
   a.append(note);
   return note;
  });
  const switchMode=mode=>{
   if(mode===departure.dataset.mode)return;
   departure.dataset.mode=mode;
   const read=mode==='read';
   choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
   departure.querySelector('small').textContent=read?'Four mission stories':'Flight · 4 stops';
   departure.querySelector('p').textContent=read?'Choose a moon to read about':'Choose your first moon';
   for(const [i,link] of ports.entries()){
    const {href,label}=(read?readings:flights)[i];
    link.setAttribute('href',href);
    link.setAttribute('aria-label',read&&!label.includes(notes[i].textContent)?label+' · '+notes[i].textContent:label);
    notes[i].hidden=!read;
   }
  };
  choices.forEach(button=>button.addEventListener('click',()=>switchMode(button.dataset.mode)));
  switchMode('fly');
  picker.hidden=false;
  restoreVoyage=href=>switchMode(readings.some(item=>item.href===href)?'read':'fly');
 }
}

const sampler=$('#light-choice');
if(sampler){
 if(location.protocol==='file:'||navigator.connection?.saveData){
  const link=sampler.querySelector('a');
  link.href=(location.protocol==='file:'?'index.html':'./')+'?world=europa#sky-orbits';
  link.textContent='See Europa ↗';
  link.removeAttribute('aria-label');
  sampler.setAttribute('aria-label','Europa illustration');
  sampler.querySelector('small').textContent='Illustration';
  sampler.querySelector('strong').textContent='Fixed light';
  sampler.querySelector('.light-stops').replaceChildren(link);
  sampler.classList.add('fixed');
 }else{
  for(const a of sampler.querySelectorAll('a'))phaseIcon(a,Number(new URL(a.href).searchParams.get('light')));
 }
 sampler.hidden=false;
}
// Match compact requests for the two models without claiming real systems.
function libraryModel(words){
 const transit=/^(?:catch a hidden planet|catch a planet in silhouette|(?:an? |the )?(?:exo)?planet (?:blocks?|blocking|dims?|dimming) (?:the )?(?:starlight|star s light|light from (?:a|its) star)|doubl(?:e|ing) (?:the |a )?(?:exo)?planet(?: s)? radius|(?:planet|exoplanet) transit (?:challenge|model|simulator)|transit (?:challenge|simulator))$/.test(words);
 const pulse=/^(?:time a pulsar|how fast does a pulsar pulse|(?:measure|find|calculate|time) (?:a |the )?pulsar(?: s)? (?:period|pulse rate|pulse period)|(?:align|match|line up) (?:the )?pulsar (?:peaks|pulses|markers)|(?:pulsar timing|pulse spacing|pulsar period) (?:challenge|model|simulator))$/.test(words);
 if(transit)return ['Space Lab · Simulation','Catch a hidden planet','lab.html?run=transit,10,0#transit',null,'plot','transit'];
 if(pulse)return ['Space Lab · Simulation','Time a pulsar','lab.html?run=pulsar,1#pulsar',null,'plot','pulsar'];
 if(/^(?:exoplanet transit|transit depth|transit light curve)$/.test(words))
  return ['Space Lab · Simulation','Catch a hidden planet','lab.html#transit',null,'plot','transit'];
}
function drawLabPlot(link,model){
 const isPulse=model==='pulsar';
 link.className='lab-preview '+model+'-preview';
 const art=document.createElement('div');
 art.className='lab-art';
 art.setAttribute('aria-hidden','true');
 // Static SVG excerpts from Space Lab. No search text enters the markup.
 art.innerHTML=isPulse?"<svg viewBox=\"10 35 200 133\" focusable=\"false\"><defs><linearGradient id=\"card-signal\" x2=\"0\" y2=\"1\"><stop stop-color=\"#a9caff\" stop-opacity=\".85\"/><stop offset=\"1\" stop-color=\"#778bff\" stop-opacity=\".02\"/></linearGradient></defs><path d=\"M30 45H203M30 69H203M30 93H203M30 117H203M30 141H203M30 45V145M70 45V145M110 45V145M150 45V145M190 45V145\" stroke=\"#afcfff\" opacity=\".22\" stroke-width=\".7\" fill=\"none\"/><path d=\"M30 62 C34 62 35 138 41 138 L49 135 55 139 61 137 C66 137 66 73 70 73 S76 139 83 139 L88 136 94 138 100 135 C106 135 106 54 110 54 S116 136 121 136 L127 137 133 134 140 139 C146 139 146 66 150 66 S156 138 163 138 L169 136 175 139 181 135 C186 135 186 74 190 74 S197 137 203 137 V145H30Z\" fill=\"url(#card-signal)\"/><path d=\"M30 62 C34 62 35 138 41 138 L49 135 55 139 61 137 C66 137 66 73 70 73 S76 139 83 139 L88 136 94 138 100 135 C106 135 106 54 110 54 S116 136 121 136 L127 137 133 134 140 139 C146 139 146 66 150 66 S156 138 163 138 L169 136 175 139 181 135 C186 135 186 74 190 74 S197 137 203 137\" fill=\"none\" stroke=\"#9dc2ff\" stroke-width=\"6\" opacity=\".15\"/><path d=\"M30 62 C34 62 35 138 41 138 L49 135 55 139 61 137 C66 137 66 73 70 73 S76 139 83 139 L88 136 94 138 100 135 C106 135 106 54 110 54 S116 136 121 136 L127 137 133 134 140 139 C146 139 146 66 150 66 S156 138 163 138 L169 136 175 139 181 135 C186 135 186 74 190 74 S197 137 203 137\" fill=\"none\" stroke=\"#dbeaff\" stroke-width=\"1.6\"/><circle cx=\"30\" cy=\"62\" r=\"3\" stroke=\"#46301f\" stroke-width=\".7\" fill=\"#ffda9b\"/><circle cx=\"70\" cy=\"73\" r=\"3\" stroke=\"#46301f\" stroke-width=\".7\" fill=\"#ffda9b\"/><circle cx=\"110\" cy=\"54\" r=\"3\" stroke=\"#46301f\" stroke-width=\".7\" fill=\"#ffda9b\"/><circle cx=\"150\" cy=\"66\" r=\"3\" stroke=\"#46301f\" stroke-width=\".7\" fill=\"#ffda9b\"/><circle cx=\"190\" cy=\"74\" r=\"3\" stroke=\"#46301f\" stroke-width=\".7\" fill=\"#ffda9b\"/><g font-size=\"11\" font-family=\"system-ui\" text-anchor=\"middle\" fill=\"#d7e5ff\"><text x=\"30\" y=\"158\">0 s</text><text x=\"110\" y=\"158\">1 s</text><text x=\"190\" y=\"158\">2 s</text></g></svg>":"<svg viewBox=\"0 0 400 307\" focusable=\"false\"><defs>\n<radialGradient id=\"card-halo\"><stop stop-color=\"#fff7a2\"/><stop offset=\".43\" stop-color=\"#ff9046\"/><stop offset=\".5\" stop-color=\"#f8661f\" stop-opacity=\".55\"/><stop offset=\".73\" stop-color=\"#c43c21\" stop-opacity=\".14\"/><stop offset=\"1\" stop-color=\"#d24500\" stop-opacity=\"0\"/></radialGradient>\n<radialGradient id=\"card-fire\"><stop stop-color=\"#ffffcc\"/><stop offset=\".78\" stop-color=\"#ffce70\"/><stop offset=\".97\" stop-color=\"#fa8028\"/><stop offset=\"1\" stop-color=\"#fff1ab\"/></radialGradient>\n<pattern id=\"card-surface\" width=\"200\" height=\"200\" patternUnits=\"userSpaceOnUse\"><rect width=\"200\" height=\"200\" filter=\"url(#card-texture)\"/></pattern>\n<filter id=\"card-texture\"><feTurbulence type=\"fractalNoise\" baseFrequency=\".18\" numOctaves=\"4\" seed=\"27\"/></filter>\n</defs>\n<circle cx=\"200\" cy=\"137\" r=\"207\" fill=\"url(#card-halo)\"/><circle cx=\"200\" cy=\"137\" r=\"98\" fill=\"url(#card-fire)\"/>\n<circle cx=\"200\" cy=\"137\" r=\"97\" fill=\"url(#card-surface)\" opacity=\".43\" style=\"mix-blend-mode:multiply\"/>\n<path d=\"M24 137H376\" stroke=\"#fff\" stroke-opacity=\".45\" stroke-dasharray=\"3 6\"/>\n<circle id=\"card-silhouette\" cx=\"200\" cy=\"137\" r=\"9.8\" fill=\"#070912\" stroke=\"#ffdb9c\" stroke-width=\".6\"/>\n\n<path d=\"M24 280H376 M24 340H376\" stroke=\"#fff3\" stroke-dasharray=\"3 4\"/>\n<path id=\"card-curve\" d=\"M24 280H79Q90 280 101 283.75H299Q310 280 321 280H376\" stroke=\"#ffcc85\" stroke-width=\"2\" fill=\"none\"/>\n<circle cx=\"200\" cy=\"283.75\" r=\"4.5\" id=\"card-dot\" fill=\"#ffedcc\"/>\n</svg>";
 const prompt=document.createElement('div');
 prompt.className='lab-question';
 prompt.textContent=isPulse?'Five peaks span two seconds. How long is each gap?':'Double the planet’s radius. How much starlight disappears?';
 link.insertBefore(art,link.lastChild);
 link.insertBefore(prompt,link.lastChild);
}
function contextualActivity(words,libraryQuery=''){
 if(arcSubject(words))return ['MeerKAT · 1,284 MHz','Trace the Radio Arc','radio.html#arc-50','radio','arc-trace'];
 // Keep the unqualified title and film searches in Cinema.
 const crater=/^(?:the )?(?:lunar x|(?:moon|lunar) crater (?:light|lighting|shadow|shadows))$/.test(words);
 const puzzle=/^(?:(?:play|try|start) (?:the )?)?(?:(?:moon |lunar )?first light|lunar x|(?:moon|lunar) crater(?: light| shadow)?|light (?:a|the) crater) (?:puzzle|game|challenge)$/.test(words)
  ||/^(?:(?:try|start) first light|light (?:a|the) crater|(?:moon|lunar) first light|first light on the moon)$/.test(words);
 if(crater||puzzle)return ['Moon · Shadow puzzle','Play First light','read-fly-lunar-x.html'+libraryQuery+'&puzzle=first-light#rim','fly-lunar-x','first-light',puzzle];
 const sun=sunlightTime(words,libraryQuery);
 if(sun)return sun;
 const timing=lunarTiming(words,libraryQuery);
 if(timing)return timing;
 const radio=marsRadio(words,libraryQuery);
 if(radio)return radio;
 const cruise=marsCruise(words)||voyageDuration(words);
 if(cruise)return cruise;
 if(mirandaViews.has(words)){
  const view=mirandaViews.get(words),path='read-miranda.html'+libraryQuery;
  if(view==='ice')return ['Miranda · Ice shell model','Stretch the ice',path+'#ice-flow',null,'miranda',view];
  return ['Miranda · Voyager 2',view==='craters'?'Inspect the cratered plain':'Find the chevron',path+'#voyager-view',null,'miranda',view];
 }
 if(insideIo.has(words))
  return ['Io · Juno gravity','Which Io would flex more?','read-io.html'+libraryQuery+'#juno',null,'signal','io'];
 if(titanRadar.has(words))
  return ['Titan · Cassini radar','Trace a radar echo','read-fly-titan-radar.html'+libraryQuery+'#echo-path',null,'signal','titan'];
 if(e21Names.has(words))
  return ['Cassini · 28 Oct 2015','A moon in a minute','read-enceladus.html'+libraryQuery+'#cassini',null,'flyby','E21'];
 if(flybyNames.has(words))
  return ['Galileo · 3 Jan 2000','Replay the Europa flyby','read-europa.html'+libraryQuery+'#galileo',null,'flyby'];
 if(/^(?:same orbit smaller shift|what if the star were farther away|compare parallax|compare two views six months apart|compare 4 and 10 parsecs)$/.test(words))
  return ['Space Lab · Parallax','Compare two stars at 4 and 10 parsecs','lab.html#parallax-scale','quest-parallax','model'];
 if(/^(?:move the detector|where did the light go|move the light detector|inverse square detector)$/.test(words))
  return ['Space Lab · Inverse square','Move the detector','lab.html#flux-walk',null,'model'];
 if(words==='match the light')return ['Space Lab','Match the light','lab.html#brightness',null,'model'];
 if(words==='read a moving star')return ['Space Lab','Read a moving star','lab.html#doppler','quest-radial-velocity','model'];
 if(words==='doppler imaging')return ['Luhman 16 B · Doppler imaging','Follow a cloud in the spectrum','read-beyond-luhman-doppler-clouds.html'+libraryQuery+'#cloudspin','beyond-luhman-doppler-clouds','model'];
 const moon=moonOrbits.get(words);
 if(moon)return ['Moon flight · Select Explore for orbit facts','Fly around '+(moon==='Moon'?'the ':'')+moon,'planets.html#'+moon.toLowerCase()];
 if(turnDisc.has(words))
  return ['Interactive model · Spiral galaxy','Turn a galaxy','galaxy.html','deep-ngc891-dust'];
 if(discViews.has(words)||words==='edge on galaxy')
  return ['Spiral model · 0° / 90°','See both angles','galaxy.html#profiles','deep-ngc891-dust'];
 if(swordGuide.has(words)||words==='orion nebula')
  return ['VOID Journal · Orion','Trace the Belt to M42','journal.html#orion','fly-orion-sword'];
 if(pictureQuizQueries.has(words))return ['VOID Journal · Picture quiz','Dust or gravity?','journal.html#two-rings'];
 if(meteorTraceQueries.has(words))
  return ['Perseids · Simulated trails','Which trail doesn’t belong?','read-fly-perseid-radiant.html#trace-sky'];
 if(binocularFieldQueries.has(words))
  return ['Binocular field · Interactive model','Will both stars fit?','read-field-binocular-label.html#two-pointers'];
 const resource=printGuides.get(words);
 if(resource==='orion')return ['VOID Journal · Printable sheet','Orion’s Sword','read-fly-orion-sword.html#orion-sheet'];
 if(resource==='pair')return ['VOID Journal · Printable charts','Mizar and Alcor in the Plough','journal-pair.html'];
 if(resource==='rings')return ['VOID Journal · Printable sheet','Sketch Saturn’s rings','journal-rings.html'];
 if(pairJournalQueries.has(words))
  return ['VOID Journal · Mizar and Alcor','Two lights at the bend','journal-pair.html'];
 if(ringJournalQueries.has(words))
  return ['VOID Journal · Interactive model','Why do Saturn’s rings disappear?','journal-rings.html'];
 if(journalQueries.has(words))
  return ['VOID Journal · Issue 01','A pulse in the dark','journal.html'];
 const pattern=starPatternQueries.get(words);
 if(pattern){
  const label=pattern==='plough'?'Find the Plough and Polaris':'Find the Summer Triangle';
  return ['Night sky · Star patterns',label,'read-field-planisphere-window.html?pattern='+pattern+'#night-window'];
 }
 if(voyageStarts.has(words))return voyageStarts.get(words);
 if(moonVoyageQueries.has(words))
  return ['Solar System flight · 4 stops','Start Moon Voyage','planets.html?voyage=moons'];
 if(outerTitle(words))
  return ['Beyond Jupiter · 5 stops','Try a gravity assist','read-assist.html'+libraryQuery+'&trail=voyager#experiment-start',null,'article'];
 // Keep general redshift, stellar wobble and Doppler imaging on their own routes.
 if(/^(?:(?:solar|sun) (?:doppler(?: shift)?|blue ?shift)|doppler shift (?:in sunlight|of the sun)|shift (?:the line|a line in sunlight))$/.test(words))
  return ['Sun · Illustration','See the Doppler shift','read-sun.html'+libraryQuery+'#doppler','sun'];
 if(/^(?:earth ?shine|earth ?light)(?: on (?:the )?moon)?$/.test(words))
  return ['Moon · Illustration','Reveal earthshine','read-world-earthshine-crescent.html'+libraryQuery,null,'article'];
 if(/^(?:(?:hubble )?(?:xdf|extreme deep field)|(?:full )?moon angular (?:size|diameter)|angular (?:size|diameter) of (?:the )?(?:full )?moon)$/.test(words))
  return ['Hubble XDF · Scale diagram','Compare the deep field with the Moon','read-field-moon-ruler.html'+libraryQuery,null,'article'];
 const crescent=words.match(/^(waxing|waning) crescent(?: moon)?$/);
 if(crescent){
  const waxing=crescent[1]==='waxing';
  return ['Space Lab · Phase model',waxing?'See the waxing crescent':'See the waning crescent','lab.html?run=phases,'+(waxing?'10':'90')+'#phases',null,'preset'];
 }
 if(/^(?:(?:nasa |nicer )?sextant(?: mission| experiment)?|(?:x ray )?pulsar navigation|navigation (?:by|with|using) pulsars?)$/.test(words))
  return ['SEXTANT · 2D model','Navigate with two pulsars','read-field-sextant-pulsars.html'+libraryQuery+'#pulse-map','field-sextant-pulsars'];
 if(/^(?:crab (?:nebula )?pulsar|(?:time |count )?five pulses)$/.test(words))
  return ['Crab story · Simulation','Time five pulses','crab.html#pulse-lesson','crab'];
 if(/^(?:pulse timing|pulsar timing|pulse spacing|pulsar period|pulse period|time a pulsar)$/.test(words))
  return ['Space Lab · Simulation','Align the timing markers','lab.html#pulsar',null,'plot','pulsar'];
}
function search(){
 const current=document.activeElement;
 const reading=current?.parentElement===results;
 const tracking=reading||current===more;
 const box=tracking?current.getBoundingClientRect():null;
 const query=norm(q.value),terms=query.split(/ +/).filter(Boolean),active=!!q.value.trim();
 resultQuery=query;
 const screening=filmFor(query);
 // The entire Pluto selection is in the page, including when the full index is offline.
 const plutoGroup=plutoMoons(),pair=moonNames(query);
 // Rank the subject, keeping the original wording in the input, link and history.
 const subject=moonSubject(),satellite=namedSatellite(subject),group=requestedFamily(subject);
 const family=group||((jovianFamily(subject)||allMoons(subject))?'Jupiter':null);
 const readingQuery=satellite?satellite.toLowerCase():group?'moon of '+group.toLowerCase():query;
 const keys=[...new Set(designations(query))];
 const destination=flightTarget(query);
 const field=catalogueView(query);
 matched=field?field[1].map(id=>rows.find(row=>row.id===id)).filter(Boolean):destination?forDestination(destination.id):plutoGroup||pair||titleOnly(query)?[]:keys.length?planetReadings(keys):active&&terms.length&&(!screening||screening[0]===query&&screening[3]!=='discover.html#cinema')?rankMatches(readingQuery==='solar eclipses'?'solar eclipse':readingQuery,rows):[];
 if(active&&(!keys.length||onShelf(query))){
  if(readingSets.has(query)){
   matched=readingSets.get(query);
  }else if(interactiveQuery(query)){
   matched=interactive.map(item=>item.row);
   limit=Math.max(limit,matched.length);
  }else if(guideFor(query)){
   matched=experimentsByArticle.filter(item=>item.guide===guideFor(query)).map(item=>item.row);
  }else if(pathQuery(query)){
   matched=gravity.map(item=>item.row);
  }else{
   const pin=interactive.find(item=>item.terms.includes(query));
   // A precise task or catalogue identifier can otherwise produce dozens of unrelated partial matches.
   if(pin?.gravity||pin?.experiment)matched=[pin.row];
   else if(pin)matched=[pin.row,...matched.filter(row=>row!==pin.row)];
  }
 }
 if(field?.[0]==='51'&&/(?:^| )(nircam|miri|webb|compare)(?: |$)/.test(query))matched=matched.filter(row=>row.id==='far-m51-streaming');
 if(field?.[0]==='82')matched=matched.filter(row=>m82Routes.get(query).includes(row.id));
 const comparison=modeComparison(query);
 const shadow=lunarView(query),cycle=phaseChoice(query);
 const activity=ioEclipse(query)?['Io','In Jupiter’s shadow',null,'terrain-io-eclipse-air','io-key']:cycle!==undefined?['Moon','Moon phases',null,null,'phase-wheel',cycle]:shadow?['Moon','Lunar eclipses',null,null,'lunar-key',shadow]:airExample(query)||(eclipseLesson(query)?['Space Lab','Solar eclipses','lab.html#eclipse','sol-annular-shadow','eclipse-key']:
  spotQuery(query)?['Jupiter','Great Red Spot','worlds.html?view=jupiter.4.38800.67200#jupiter',null,'red-spot']:flightFromSearch(q.value)||libraryModel(query)||contextualActivity(query,'?q='+encodeURIComponent(queryLimit(q.value)))||atlasIntent()||lightStudy(query)||worldComparison(q.value)||singleDiameter(q.value)||flightPlanner(q.value));
 const observation=activity||comparison||transmissionView(query)||(keys.length?null:cometObservation(query)||wobbleModel(query)||lensModel(query));
 // Rank the voyage or its communications separately from stellar transits.
 if(activity?.[4]==='cruise'||(activity?.[4]==='radio'&&activity[6])){
  const related=activity[4]==='cruise'
   ?activity[5]?.related||['path-quasar-navigation','fly-marco-flyby','field-moxie-output']
   :['quest-mars-relay','fly-mars-hover','field-mars-command-pause'];
  matched=related.map(id=>rows.find(row=>row.id===id)).filter(Boolean);
 }
 if(activity?.[4]==='first-light'&&activity[5])matched=[];
 if(activity?.[4]==='sunray'){
  matched=['sun','near-solar-limb-shade','world-earthshine-crescent'].map(id=>rows.find(row=>row.id===id)).filter(Boolean);
 }
 if(activity?.[4]==='beam'){
  const more=activity[6]?['field-lunar-crosslink','field-queqiao-high-route']:['world-earthshine-crescent','field-lunar-crosslink'];
  matched=more.map(id=>rows.find(row=>row.id===id)).filter(Boolean);
 }
 if(activity?.[4]==='single-size'){
  // Keep the result list about the named world, not every mention of size.
  const word=' '+activity[3]+' ';
  matched=matched.filter(row=>[row.name,row.title,row.body].some(field=>(' '+field+' ').includes(word)));
 }
 if(activity?.[4]==='signal'){
  const page=activity[2].split(/[?#]/)[0];
  const moon=' '+activity[5]+' ';
  // A name such as Io should not turn up an article about ions.
  matched=matched.filter(row=>row.el.getAttribute('href')!==page&&
    [row.name,row.title,row.body].some(field=>(' '+field+' ').includes(moon)));
 }
 if(activity?.[4]==='gallery'||activity?.[4]==='article'||activity?.[4]==='model'||(comparison&&!keys.length))matched=[];
 const route=reachTerms.get(query);
 if(route){
  const guides=reachViews[route][2].map(id=>rows.find(row=>row.id===id)).filter(Boolean);
  matched=wideReach.has(query)?[...new Set([...guides,...matched])]:guides;
 }
 const exact=namedExercises.get(query);
 if(exact&&!observation)matched=[exact.row,...matched.filter(r=>r!==exact.row)];
 jump(query,observation,pair||plutoGroup||keys.length>0||!!exact,satellite,family,destination);
 results.toggleAttribute('data-destination',!!destination);
 $('#jump').toggleAttribute('data-timing',!!activity||!!screening||!!$('#jump .moon-family,#jump .flight-choice,#jump .crab-duet,#jump .whirl-intro,#jump .m82-route,#jump .iris-card,#jump .reach')||$('#jump').classList.contains('world-choice'));
 if(observation||$('#jump a')?.getAttribute('href')==='lab.html?run=comet,50#comet'){
  const evidence=rows.find(row=>row.id===(activity?activity[3]:observation?.[3]||'sol-comet-tails'));
  if(evidence)matched=[evidence,...matched.filter(row=>row!==evidence)];
 }
 // Put the readers for the displayed moons in the same order as their Flight links.
 const host=$('#jump:not([hidden]) .moon-family')?.dataset.host;
 if(host||plutoGroup||satellite){
  const ids=satellite?[satellite.toLowerCase()]:host?featuredMoons(host).map(name=>name.toLowerCase()):['world-charon-winter-cap','terrain-charon-serenity','near-sputnik-pluto-orientation'];
  const guides=ids.map(id=>rows.find(row=>row.id===id)).filter(Boolean);
  matched=[...new Set([...guides,...matched])];
 }
 if(pair)matched=['titan','terrain-titania-messina-faults'].map(id=>rows.find(row=>row.id===id)).filter(Boolean);
 boundaryReadings(activity?.[4]==='study'&&terminatorWorld(query));
 showMoonNames(query,pair);
 results.toggleAttribute('data-moons',pair);
 results.toggleAttribute('data-collection',readingNames.has(query));
 const selected=reading?current.getAttribute('href'):returnHref;
 promoted=0;
 const direct=activity?.[4]==='leg'&&$('#jump .direct-leg');
 if(direct)flightTools($('#jump'),activity[5]);
 if(direct||(activity?.[4]==='diameters'&&$('#jump .diameter-pair'))){
  showPairNotes($('#jump'),activity[5]);
  // Count real matches once, in their featured positions. Companion links
  // outside the search results never inflate the question count on Back.
  const featured=new Set(all('#jump .pair-notes a').map(a=>a.getAttribute('href')));
  const pinned=matched.filter(row=>featured.has(resultHref(row)));
  promoted=pinned.length;
  if(promoted)matched=[...pinned,...matched.filter(row=>!pinned.includes(row))];
  keepReading(featured.has(selected)?null:selected);
 }else keepReading(selected);
 draw();
 showWorldJump();
 offerNext(destination);
 results.hidden=!active;$('#shelves').hidden=$('#picks').hidden=active;
 $('#filters button').hidden=!active;
 showSubject(active);
 searchCopy?.show(active);
 // The catalogue is hidden while filtering. Open it in a fresh history entry
 // so Back recovers the query, including in file viewers that block URL edits.
 for(const link of all('.folio-entry a')){
  const base=active?(location.search?'library.html':'library.html?browse=all'):'';
  link.setAttribute('href',base+link.hash);
 }
 const hasJump=!$('#jump').hidden;
 $('#empty').hidden=!active||hasJump||!!matched.length||!!lookupTimer||status==='pending';
 alternatives(keys);
 count.textContent=active&&hasJump&&!matched.length?screening?(screening[3]==='discover.html#cinema'?'Six films':'One film'):'One experience':active?matched.length+' question'+(matched.length===1?'':'s'):'Browse the Library';
 if(route)count.textContent='Telescope · '+count.textContent;
 if(screening&&matched.length&&$('#jump .screening'))count.textContent='1 film · '+count.textContent;
 if(activity?.[4]==='first-light')count.textContent='1 puzzle · '+count.textContent;
 if(activity?.[4]==='air-view')count.textContent='Webb · '+count.textContent;
 if(cycle!==undefined)count.textContent=matched.length?'1 model · '+matched.length+(matched.length===1?' match':' matches'):'Moon phase model';
 if(shadow)count.textContent=matched.length?'1 model · '+matched.length+(matched.length===1?' match':' matches'):'Lunar eclipse model';
 if(activity?.[4]==='io-key')count.textContent='1 illustration · '+count.textContent;
 if(activity?.[4]==='eclipse-key')count.textContent='1 activity · '+count.textContent;
 if(activity?.[4]==='red-spot')count.textContent=editSearch&&query==='great red spot'?'Jupiter · Storm study':'Great Red Spot';
 if(activity?.[4]==='gallery')count.textContent='21 portraits';
 if(activity?.[4]==='atlas')count.textContent=matched.length?'1 portrait · '+count.textContent:'1 portrait';
 const galilean=host==='Jupiter'&&jovianFamily(moonRequest());
 if(galilean||plutoGroup||readingNames.has(query)){
  const size=document.createElement('small');
  size.className='reading-size';
  size.textContent=matched.length+(plutoGroup||galilean?' questions':' exercises');
  const title=galilean?'Galilean moons':plutoGroup?'Pluto and Charon':readingNames.get(query);
  if(editSearch&&norm(title)===query)count.textContent=size.textContent;
  else count.replaceChildren(size,' '+title);
 }
 if((activity?.[4]==='sunray'||activity?.[4]==='beam'||activity?.[4]==='cruise'||activity?.[4]==='plot'||activity?.[4]==='radio'||activity?.[4]==='planner'||activity?.[4]==='leg'||activity?.[4]==='diameters'||activity?.[4]==='single-size'||activity?.[4]==='preset'||activity?.[4]==='study'||activity?.[4]==='flyby'||activity?.[4]==='signal')&&matched.length)count.textContent='1 activity · '+count.textContent;
 if(direct)count.textContent='1 flight · '+(matched.length-promoted+2)+' readings';
 hint.hidden=!active||!!destination||plutoGroup||pair||!!lookupTimer||status==='ready'||outerTitle(query)||titleOnly(query);hint.textContent=status==='pending'?'Searching inside articles…':'Searching titles and chapters only. Reconnect to search inside articles.';
 if(current===more&&more.hidden){
  count.focus({preventScroll:true});
  count.scrollIntoView({block:'start',behavior:'instant'});
 }else if(tracking&&current===document.activeElement&&box.bottom>0&&box.top<innerHeight){
  const change=current.getBoundingClientRect().top-box.top;
  if(Math.abs(change)>1)window.scrollBy({top:change,behavior:'instant'});
 }
}
function reveal(){
 const target=document.getElementById(location.hash.slice(1));
 if(target?.tagName==='DETAILS'){target.open=true;target.scrollIntoView()}
}
// Keep title matches immediate. Give a partially typed shortcut a moment
// to resolve before loading the full 800-article index.
const prefixes=new Set();
for(const name of [...reachTerms.keys(),...irisTerms.keys(),...catalogueIndex.keys(),'crab nebula','crab nebula hubble detail','crab nebula webb detail','hubble crab nebula detail','webb crab nebula detail','hubble crab detail','webb crab detail','jwst','inspect the crab nebula','crab in infrared','crab in visible light','crab nebula in visible light','crab nebula in infrared','compare the crab nebula','m1','messier 1','crab visible light','crab infrared','radio arc','meerkat','radio filaments','the radio arc','meerkat radio arc','trace the radio arc',...flybyNames,...e21Names,...insideIo,...titanRadar,...mirandaViews.keys(),...readingSets.keys(),...experimentsByArticle.flatMap(item=>item.terms),...moonVoyageQueries,...starPatternQueries.keys(),...journalQueries,...pictureQuizQueries,...turnDisc,...discViews,...swordGuide,...ringJournalQueries,...pairJournalQueries,...printGuides.keys(),...binocularFieldQueries,...meteorTraceQueries,
 'great red spot','jupiter s great red spot','jupiter great red spot','red spot on jupiter','how deep is the great red spot',
 'interactive articles','interactive reads','interactive models','hands on articles',
 'hands on reads','hands on readings','interactive readings','small worlds','small world','beneath the ice','counting light','tonight s sky','tonights sky','tonight sky']){
 for(let i=1;i<name.length;i++)prefixes.add(name.slice(0,i).trim());
}
// A submitted search opens at its results. Editing the query leaves scroll alone.
function searchPath(submitted){
 const value=queryLimit(q.value);
 const step=irisIndex(norm(value))?.[2]===-1&&irisPosition?'&webbStep='+(irisPosition+1):'';
 const dial=$('#jump:not([hidden]) .solar-dial[data-selected]');
 const model=$('#jump:not([hidden]) .lunar-key');
 const shadow=model?.dataset.request===norm(value)?'&shadow='+model.dataset.shadow:'';
 const wheel=$('#jump:not([hidden]) .phase-wheel');
 const phase=wheel?.dataset.request===norm(value)?'&cycle='+wheel.dataset.cycle:'';
 const io=$('#jump:not([hidden]) .io-key');
 const light=io?.dataset.request===norm(value)?'&ioLight='+io.dataset.light:'';
 const time=dial?.dataset.question===value?'&sunMin='+(Number(dial.querySelector('input').value)/10).toFixed(1):'';
 return location.pathname+(value?'?q='+encodeURIComponent(value)+time+shadow+phase+light+step:'')+(submitted&&value.trim()?'#chapters':'');
}
// One search field owns the value. Editing the result title must not clear
// a query, create a new history entry or change a shared model setting.
const editSearch=$('#edit-search');
if(editSearch)editSearch.onclick=()=>{
 q.focus({preventScroll:true});
 q.setSelectionRange(q.value.length,q.value.length);
 q.scrollIntoView({block:'center',behavior:'instant'});
};
function showSubject(active){
 if(!editSearch)return;
 const label=editSearch.querySelector('bdi'),value=active?queryLimit(q.value).trim():'';
 if(label.textContent!==value)label.textContent=value;
 editSearch.hidden=!active;
}
const searchCopy=prepareSearchCopy();
function prepareSearchCopy(){
 const button=$('#copy-search'),label=button?.querySelector('span');
 const manual=$('#search-manual'),address=$('#search-address');
 // An older cached Library or an offline file can still run the full search.
 if(!label||!manual||!address||!['http:','https:'].includes(location.protocol))return;
 let generation=0,timer;
 function reset(){
  generation++;
  clearTimeout(timer);
  manual.hidden=true;
  address.value='';
  if(label.textContent!=='Copy link')label.textContent='Copy link';
 }
 button.onclick=async()=>{
  if(button.hidden||!q.value.trim())return;
  reset();
  const request=generation,href=new URL(location.origin+searchPath(true)).href;
  try{
   await navigator.clipboard.writeText(href);
   if(request!==generation)return;
   label.textContent='Copied';
   timer=setTimeout(reset,2400);
  }catch{
   if(request!==generation)return;
   address.value=href;
   manual.hidden=false;
   address.focus();
   address.select();
  }
 };
 address.onclick=()=>address.select();
 address.onkeydown=e=>{
  if(e.key==='Escape'){reset();button.focus()}
 };
 return {reset,show(active){button.hidden=!active}};
}
let lookupTimer=0;
// Holding an arrow key in a select can exhaust WebKit's history quota.
// Update the visible trip immediately. Coalesce only rapid picker URL edits.
let lastPlanWrite=-Infinity,planTimer=0;
function saveSearch(submitted){
 try{history.replaceState(null,'',searchPath(submitted))}catch{
  if(location.protocol==='file:')try{history.replaceState({libraryQuery:queryLimit(q.value)},'')}catch{}
 }
}
function savePlan(){
 clearTimeout(planTimer);planTimer=0;
 lastPlanWrite=performance.now();
 saveSearch(false);
}
function update(event){
 if(event?.type==='input'||!q.value)irisPosition=0;
 searchCopy?.reset();
 clearTimeout(planTimer);planTimer=0;
 if(event?.type==='plan'){
  const wait=160-(performance.now()-lastPlanWrite);
  if(wait>0)planTimer=setTimeout(savePlan,wait);
  else savePlan();
 }else saveSearch(event?.type==='submit');
 limit=24;
 clearTimeout(lookupTimer);lookupTimer=0;
 if(q.value.trim()&&status!=='failed'){
  const term=norm(q.value);
  if(event?.type==='input'&&status==='idle'&&!titleOnly(term)&&prefixes.has(term)){
   lookupTimer=setTimeout(()=>{
    lookupTimer=0;
    if(status==='idle'&&q.value.trim()){getText();search()}
   },340);
  }else getText();
 }
 search();
}
// Restore only the originally chosen reading or journey link on traversal back.
const shelf=$('#model-reads');
if(shelf){
 function clearModelFrom(){
  try{const s={...history.state};delete s.modelFrom;history.replaceState(s,'')}catch{}
 }
 document.addEventListener('click',e=>{
  const a=e.target.closest?.('#model-reads .g-index a,.outer-thread a,#moon-voyage a,#time-journey a,.planet-ribbon a');
  if(e.defaultPrevented||e.button||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
  if(!a){
   if(history.state?.modelFrom?.[3]&&e.target.closest?.('a[href],.mv-switch button'))clearModelFrom();
   return;
  }
  const from=a.getAttribute('href');
  try{history.replaceState({...history.state,modelFrom:[from,!e.detail,!!a.closest('.outer-thread,#moon-voyage,#time-journey,.planet-ribbon'),!!a.closest('#moon-voyage')]},'')}catch{}
 });
 window.addEventListener('pageshow',e=>{
  const visit=history.state?.modelFrom;
  if(!Array.isArray(visit))return;
  if(!visit[3])clearModelFrom();
  if(!e.persisted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return;
  // Forward and Back may revisit this same history entry more than once.
  if(visit[3])restoreVoyage?.(visit[0]);
  const a=all(visit[3]?'#moon-voyage a':visit[2]?'.outer-thread a,#moon-voyage a,#time-journey a,.planet-ribbon a':'#model-reads .g-index a').find(a=>a.getAttribute('href')===visit[0]);
  if(!a||q.value.trim())return;
  if(visit[2]){
   // The browser can restore #paths after pageshow, moving the anchor off screen.
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!a.offsetWidth||q.value.trim())return;
    const active=document.activeElement,group=a.closest('.outer-thread,#moon-voyage,#time-journey,.planet-ribbon');
    if(active!==document.body&&active!==a&&active!==group&&
       !((group.id==='moon-voyage'||group.id==='time-journey'||group.classList.contains('planet-ribbon'))&&active.id&&location.hash==='#'+active.id))return;
    if(visit[1])a.focus({preventScroll:true});
    const slot=group.offsetHeight>innerHeight-8?a:group;
    const box=slot.getBoundingClientRect();
    if(box.top<4||box.bottom>innerHeight-4)slot.scrollIntoView({block:'center',behavior:'instant'});
   }));
   return;
  }
  shelf.open=true;
  // Fragment navigation can refocus the topic heading on Back.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(!shelf.open||!a.offsetWidth||q.value.trim())return;
   const active=document.activeElement;
   if(active!==document.body&&active!==a&&!(active?.matches('#model-reads .g-index h3, #choose-reading')&&location.hash==='#'+active.id))return;
   if(visit[1])a.focus({preventScroll:true});
   a.scrollIntoView({block:'nearest',behavior:'instant'});
  }));
 });
}
function restore(){
 searchCopy?.reset();
 clearTimeout(lookupTimer);lookupTimer=0;
 const saved=location.protocol==='file:'?history.state?.libraryQuery:null;
 q.value=queryLimit(typeof saved==='string'?saved:new URLSearchParams(location.search).get('q')||'');
 const activeTour=irisIndex(norm(q.value))?.[2]===-1;
 const cached=location.protocol==='file:'?history.state?.irisPosition:null;
 irisPosition=activeTour?(Number.isInteger(cached)&&cached>=0&&cached<5?cached:irisStep(new URLSearchParams(location.search).get('webbStep'))):0;
 if(q.value.trim())getText();search();reveal();
}
$('form').hidden=false;
q.addEventListener('input',update);
$('form').onsubmit=e=>{e.preventDefault();if(q.value.trim())getText();update(e);count.focus();count.scrollIntoView()};
$('#filters button').onclick=()=>{q.value='';update();q.focus()};
more.onclick=()=>{clearWorld();const i=results.children.length;limit+=24;draw();results.children[i]?.focus()};
window.addEventListener('online',()=>{if(q.value.trim())getText()});
window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
window.addEventListener('hashchange',reveal);restore();
document.addEventListener('click',e=>{
 if(planTimer&&e.target.closest?.('a[href]'))savePlan();
 const a=e.target.closest?.('#light-choice a,#jump[data-timing] a,#results a,#next-destination');
 if(!a||e.defaultPrevented||(e.detail&&!a.closest('#next-destination,#results[data-moons] a,#results[data-destination] a,#results [data-daylight],#results [data-place],.spot-result,.moon-family,.flight-choice,.crab-duet,.whirl-intro,.m82-route,.iris-card,.reach,#jump.world-choice,.atlas-portrait,.atlas-gallery,.sunline,.sunline-ends,.eclipse-key,.lunar-key,.phase-wheel,.io-key,.air-view,.pair-notes,.direct-leg,.leg-tools,.first-light,.screening,.film-catalogue,.film-guide a')&&!(a.parentElement===results&&$('#jump .eclipse-key,#jump .lunar-key,#jump .phase-wheel,#jump .io-key,#jump .air-view')))||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
 try{history.replaceState({...history.state,pulseLink:a.getAttribute('href')},'')}catch{}
});
window.addEventListener('pageshow',e=>{
 const link=history.state?.pulseLink;
 if(!link)return;
 try{const state={...history.state};delete state.pulseLink;history.replaceState(state,'')}catch{}
 if(!e.persisted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return;
 returnHref=link;
 if(status!=='pending'&&link.startsWith('read-'))search();
 else restoreResultFocus();
});

})();
