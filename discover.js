'use strict';
(() => {
  const byId = id => document.getElementById(id);
  const query = byId('query'), band = byId('band'), kind = byId('kind');
  const fold = text => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[‐‑‒–—]/g, '-').replace(/[^a-z0-9]+/g, ' ').trim();
  const cards = Array.from(document.querySelectorAll('[data-kind]'), node => ({
    node, category: node.dataset.kind, bands: node.dataset.bands.split('|'),
    words: fold([node.dataset.search || node.textContent, node.dataset.bands, node.dataset.kind].join(' '))
  }));
  const cinema = byId('cinema');
  if(typeof HTMLDialogElement!=='undefined' && HTMLDialogElement.prototype.showModal){
    for(const a of cinema.querySelectorAll('[data-cue]'))a.href=navigator.connection?.saveData===true?a.dataset.cue.replace('.finished.0','.mobile.0'):a.dataset.cue;
  }
  const films = Array.from(cinema.querySelectorAll('.cut'),node => {
    const title = fold(node.dataset.title);
    const scenes = Array.from(node.querySelectorAll('[data-keys]'),a => ({a,words:fold(a.dataset.keys)}));
    return {node,title,scenes,words:[title,...scenes.map(x=>x.words)].join(' ')};
  });
  const gallery=byId('gallery');
  const entries = cards.filter(c => c.category !== 'Story');
  const chart = byId('comparison');
  const options = () => new URLSearchParams(location.hash.slice(1));
  const picks = Array.from(document.querySelectorAll('.picked'));
  for(const link of document.querySelectorAll('[data-start]')) if(link.dataset.start) link.hash=link.dataset.start;
  let picked=null;
  // Preserve each photograph, map or plot in shared and offline links. The alternate
  // instrument is a regular fragment, so Back still undoes a switch.
  let switching=null;
  for(const plate of document.querySelectorAll('.picked.plate')){
    plate.querySelector('.inspect').hidden=false;
    const img=plate.querySelector('img');
    const unavailable=()=>{
      const alternate=img.parentElement.querySelector('source[data-figure]');
      if(alternate){alternate.remove();return}
      const label=plate.querySelector('.mission');
      if(!img.hidden)label.append(' · Preview unavailable');
      img.hidden=true;
    };
    img.addEventListener('error',unavailable);
    if(img.complete&&!img.naturalWidth)unavailable();
    for(const tab of plate.querySelectorAll('.instruments nav a')){
      tab.addEventListener('click',event=>{
        if(event.defaultPrevented||event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        if(location.hash===tab.hash){event.preventDefault();return}
        switching={hash:tab.hash,keyboard:event.detail===0};
      });
    }
  }
  // A fragment traversal can hide the focused link before hashchange fires.
  // Remember only a keyboard switch within this pair, never a saved page visit.
  let instrumentOwner=null;
  const dropOwner=()=>{instrumentOwner=null;};
  document.addEventListener('pointerdown',dropOwner,true);
  document.addEventListener('focusin',event=>{
    if(instrumentOwner && event.target!==instrumentOwner && !event.target.matches('.picked:target'))dropOwner();
  });
  window.addEventListener('pagehide',dropOwner);
  function showPlate(previous){
    const owner=instrumentOwner;
    dropOwner();
    if(!picked?.classList.contains('plate'))return;
    const next=switching?.hash===location.hash?switching:null;
    const active=picked.querySelector('.instruments nav a[aria-current]');
    const linksTo=(plate,id)=>Array.from(plate.querySelectorAll('.instruments nav a')).some(a=>a.hash==='#'+id);
    const back=!switching && owner && previous?.contains(owner) && active &&
      linksTo(previous,picked.id) && linksTo(picked,previous.id);
    const bounds=picked.getBoundingClientRect();
    if(next||bounds.top>innerHeight-48||bounds.bottom<48)picked.scrollIntoView({block:'start'});
    if(active && (next?.keyboard || back)){
      instrumentOwner=active;
      active.focus({preventScroll:true});
      const r=active.getBoundingClientRect();
      if(r.top<6||r.bottom>innerHeight-6)active.scrollIntoView({block:'center'});
    }
  }

  // One guide, two separate observations. Never add a catalogue entry.
  const timeGuide=byId('deep-time'),timeSwitch=byId('dt-switch');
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
  const scopes=new Map();
  {
    // Exact Deep Field Telescope phrases from the Space Library.
    const terms=(view,names)=>{for(const name of names)scopes.set(fold(name),view)};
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
    terms('field',['telescope','deep time','how far back','cosmic dawn','how far into space can we see','how far into the past can we see']);
    terms('galaxy',['early galaxy','young galaxy','first galaxies','MoM-z14 infrared','MoM-z14 Webb']);
    terms('oldest',['microwaves','microwave','microwave background','background radiation','cmb radiation','cosmic background','WMAP microwave sky']);
  }
  const timeView=()=>byId('dt-wmap').checked?'wmap':'webb';
  const currentView=()=>timeGuide.querySelector('.dt-'+timeView()+' .dt-go');
  for(const img of timeGuide.querySelectorAll('img')){
    const failed=()=>{
      img.closest('picture').hidden=true;
      img.closest('.dt-frame').querySelector('small').hidden=false;
    };
    img.addEventListener('error',failed,{once:true});
    if(img.complete&&!img.naturalWidth)failed();
  }
  function deepTime(normal,view){
    const route=normal?scopes.get(normal.replace(/\bjwst\b/g,'webb')):'field';
    const tone=band.value==='Infrared'?'webb':band.value==='Microwave'?'wmap':'';
    const side=Object.prototype.hasOwnProperty.call(skyViews,route)?'wmap':'webb';
    timeGuide.hidden=!!(picked||!route||(kind.value&&kind.value!=='Guide')||
      (band.value&&(!tone||normal&&tone!==side)));
    if(timeGuide.hidden)return false;
    timeSwitch.hidden=!!tone;
    const active=tone||(view==='webb'||view==='wmap'?view:side);
    byId('dt-'+active).checked=true;
    const go=timeGuide.querySelector('.dt-webb .dt-go');
    const title={field:'Open the deep field',galaxy:'Find MoM-z14',closeup:'See Webb’s close-up',evidence:'Compare seven filters',spectrum:'Read the spectrum'};
    const main=side==='webb'?route:'galaxy';
    go.querySelector('span').textContent=title[main];
    const links=timeGuide.querySelectorAll('.dt-tools a');
    const others=['evidence','spectrum','galaxy'].filter(key=>key!==main);
    const brief={evidence:'Seven filters',spectrum:'Spectrum',galaxy:'Find MoM-z14'};
    const send=(link,scope,target)=>{
      const params=new URLSearchParams({from:'discover',sky:scope});
      if(query.value.trim()&&!/[\u0000-\u001f\u007f]/.test(query.value))params.set('q',query.value);
      if(band.value)params.set('band',band.value);
      if(kind.value)params.set('kind',kind.value);
      link.href='deep-field.html?'+params+'#'+target;
    };
    send(go,'webb',main);
    const skyMain=side==='wmap'?route:'oldest';
    const mapGo=timeGuide.querySelector('.dt-wmap .dt-go');
    mapGo.querySelector('span').textContent=skyViews[skyMain][0];
    send(mapGo,'wmap',skyMain);
    tuneSky(timeGuide.querySelector('.dt-wmap .sky-tools'),skyMain,(link,target)=>send(link,'wmap',target));
    links.forEach((link,i)=>{
      link.textContent=brief[others[i]];
      send(link,'webb',others[i]);
    });
    return true;
  }
  function revealTime(link){
    // At large text sizes the photo and the focused action can be a screen apart.
    const photo=currentView().closest('.dt-stage').querySelector('picture');
    photo.querySelector('img').loading='eager';
    photo.querySelector('source[media]')?.remove();
    timeGuide.scrollIntoView({block:'start'});
    if(link){
      link.focus({preventScroll:true});
      if(link.getBoundingClientRect().bottom>innerHeight-10)link.scrollIntoView({block:'end'});
    }
  }
  timeSwitch.addEventListener('change',()=>remember(true));
  function remember(choosing=false) {
    if (picked) return;
    const state = new URLSearchParams();
    if (query.value) state.set('q',query.value);
    if (band.value) state.set('band',band.value);
    if (kind.value) state.set('kind',kind.value);
    if(!timeGuide.hidden&&(choosing===true||options().has('sky')&&timeView()===options().get('sky')))state.set('sky',timeView());
    if (!chart.hidden && chart.open) state.set('chart','1');
    for (const {node} of entries) if (node.open && !node.hidden) state.append('record',node.dataset.key);
    const next = state.size ? '#' + state.toString() : '';
    if (next === location.hash) return;
    // Local file readers can disallow URL replacement. Filtering still works there.
    try { history.replaceState(null, '', location.href.split('#')[0] + next); } catch {}
  }
function contextualActivity(words,libraryQuery=''){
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
  return ['Space Lab · Simulation','Align the timing markers','lab.html#pulsar',null];
}
  function filter(open = [], showChart = false, view = null) {
    const selected=!!picked?.classList.contains('plate');
    const anchor=document.activeElement;
    const hold=!selected&&document.documentElement.classList.contains('on-plate')&&byId('filters').contains(anchor);
    const top=hold?anchor.getBoundingClientRect().top:0;
    document.documentElement.classList.toggle('on-plate',selected);
    if(hold)window.scrollBy(0,anchor.getBoundingClientRect().top-top);
    for(const item of picks) item.hidden = item !== picked;
    byId('stories-label').firstChild.nodeValue=picked?'Related story ':'Sky stories ';
    byId('collections-label').firstChild.nodeValue=picked?'Related collections ':'Collections ';
    // Normalise common catalogue spacing without merging unrelated terms.
    const normal=fold(query.value).replace(/\b(?:messier|m) +(\d+)\b/g,'m$1').replace(/\bngc(\d+)\b/g,'ngc $1');
    const guided=deepTime(normal,view);
    const terms = normal.split(' ');
    const activity=!picked&&!band.value&&!kind.value&&contextualActivity(normal);
    const match=byId('pulse-match');
    match.hidden=!activity;
    if(activity){
      match.querySelector('small').textContent=activity[0];
      match.querySelector('strong').textContent=activity[1];
      match.querySelector('a').href=activity[2];
    }else match.querySelector('a').removeAttribute('href');
    const companion=terms.includes('m32')||normal.includes('ngc 221')?'m32':terms.includes('m110')||normal.includes('ngc 205')?'m110':'';
    const main=byId('story-m31'),detail=byId('mosaic-link');
    if(main&&detail){
      const title=main.querySelector('span'),lens=main.parentElement.querySelector('[href*="focus=m110"]');
      if(title)title.lastChild.nodeValue=companion?'Find '+companion.toUpperCase():'Andromeda';
      if(lens)lens.hidden=companion==='m32';
      detail.childNodes[1].nodeValue=companion==='m32'?'M32 in detail · Hubble ':'Into Andromeda · Hubble ';
      main.href=companion?'andromeda.html#split=100&zoom=2&target='+companion:'andromeda.html';
      detail.href='panorama.html'+(companion==='m32'?'#island':terms.includes('dust')?'#dust':terms.includes('blue')?'#blue':'');
    }
    // Select a chapter only when the query is specific. Restore on clearing.
    const gravity=byId('story-gravity'),alma=byId('story-hl');
    const homeward=byId('story-homeward');
    const probe=terms.some(t=>['voyager','blue','dot','pale','pia23645','1990'].includes(t));
    homeward.href=probe?'looking-back.html#voyager':'looking-back.html';
    homeward.querySelector('span').lastChild.nodeValue=probe?'Find Earth':'Looking back';

    const sweep=terms.some(t=>['kepler','sweep','areas','equal','velocity','speed'].includes(t));
    const orbit=terms.includes('s2')||terms.includes('orbit')||normal==='s 2';
    const stars=terms.includes('stars')||terms.includes('naco')||terms.includes('vlt')||band.value==='Infrared';
    gravity.href=sweep?'gravity.html#sweep':orbit?'gravity.html#orbit':stars?'gravity.html#stars':'gravity.html';
    gravity.querySelector('span').lastChild.nodeValue=sweep?'S2 · Equal times':orbit?'S2’s orbit':stars?'Orbiting stars':'Sagittarius A*';
    gravity.querySelector('b').textContent=sweep||orbit?'Sgr A* · Model':stars?'Sgr A* · VLT':'Milky Way · EHT';
    const hear=terms.some(t=>['hear','listen','audio','sonification','sound','glow'].includes(t));
    alma.href=hear?'tauri.html#hear-glow':'tauri.html';
    const matches=(words,t)=>/^m\d+$/.test(t)?words.split(' ').includes(t):words.includes(t);
    let stories = 0, records = 0;
    for (const {node,category,bands,words} of cards) {
      const related = !picked || picked.dataset.show.split(' ').some(id=>node.contains(byId(id)));
      node.hidden = !!(!related || (kind.value && category !== kind.value) || (band.value && !bands.includes(band.value))
        || !terms.every(term => matches(words,term)));
      if (category !== 'Story') node.open = !node.hidden && open.includes(node.dataset.key);
      if (!node.hidden) category === 'Story' ? stories++ : records++;
    }
    gallery.dataset.visible=String(stories);
    let filmCount = 0;
    for (const {node,title,scenes,words} of films) {
      node.hidden=!!(picked || band.value || (kind.value && kind.value!=='Film') || !terms.every(t=>matches(words,t)));
      if (!node.hidden) filmCount++;
      const specific=terms.filter(t=>t.length>1 && !title.includes(t));
      for(const {a,words:keys} of scenes) {
        a.classList.toggle('match',specific.length>0 && specific.every(t=>keys.includes(t)));
      }
    }
    cinema.hidden=!filmCount;
    byId('empty').querySelector('p').textContent=kind.value==='Film'&&band.value
      ?'Films combine different kinds of imagery. Choose All bands to see films.'
      :'Try a shorter search or clear the filters to see everything.';
    byId('count').textContent = [
      guided && '1 guide',
      activity && '1 activity',
      stories && (stories === 1 ? '1 story' : stories + ' stories'),
      filmCount && (filmCount === 1 ? '1 film' : filmCount + ' films'),
      records && (records === 1 ? '1 collection' : records + ' collections')
    ].filter(Boolean).join(' · ') || 'No matches';
    byId('stories').hidden = !stories;
    byId('collections').hidden = byId('jump').hidden = !records;
    // COSMOS pairs the visual record with its original registry rows.
    document.documentElement.classList.toggle('with-collections',selected&&records>0);
    byId('cosmos').hidden = entries.slice(0,2).every(c => c.node.hidden);
    chart.hidden = entries.slice(0,2).some(c => c.node.hidden);
    chart.open = !chart.hidden && showChart;
    byId('empty').hidden = !!(guided || activity || stories || records || filmCount);
  }
  function restore() {
    const saved = options();
    picked = picks.find(p=>'#'+p.id===location.hash) || null;
    query.value = (saved.get('q') || '').slice(0,100);
    for (const el of [band,kind]) {
      const value = saved.get(el.id);
      el.value = Array.from(el.options).some(opt => opt.value === value) ? value : '';
    }
    filter(saved.getAll('record'),saved.get('chart') === '1',saved.get('sky'));
  }
  for (const el of [query,band,kind]) el.addEventListener(el === query ? 'input' : 'change', () => {
    picked=null; filter(); remember();
  });
  for (const id of ['clear','reset']) byId(id).addEventListener('click', () => {
    query.value = kind.value = band.value = ''; picked=null; filter(); remember(); query.focus();
  });
  for (const {node} of [...entries,{node:chart}]) {
    node.addEventListener('toggle',remember);
    node.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !node.open) return;
      event.preventDefault(); node.open = false; node.querySelector('summary').focus();
    });
  }
  for (const a of document.querySelectorAll('a[href^="#"]')) a.addEventListener('click', event => {
    event.preventDefault();
    const section = a.hash === '#top' ? document.querySelector('h1') : byId(a.hash.slice(1));
    section.tabIndex = -1; section.focus({preventScroll:true});
    (a.hash === '#top' ? document.body : section).scrollIntoView();
  });
  // A phone keyboard can cover all matches. Enter reveals the first result without opening it.
  query.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.isComposing)return;
    event.preventDefault();
    if(!timeGuide.hidden&&(query.value.trim()||band.value||kind.value)){revealTime(currentView());return}
    const hits=cinema.querySelectorAll('.cut:not([hidden]) .match');
    const exactFilm=films.find(({node})=>!node.hidden && fold(node.querySelector('.cut-main strong').textContent)===fold(query.value));
    const sceneNames=films.filter(({node})=>!node.hidden).flatMap(({scenes})=>scenes.filter(({words})=>words.split(' ').includes(fold(query.value))).map(({a})=>a));
    const uniqueScene=sceneNames.length===1&&byId('stories').hidden?sceneNames[0]:null;
    const row=picked?.querySelector(".exposure") || document.querySelector("#pulse-match:not([hidden]) a") || uniqueScene || exactFilm?.node.querySelector('.cut-main') || (hits.length===1 && byId('stories').hidden && hits[0]) || document.querySelector('#stories:not([hidden]) .local-story:not([hidden]) a.photo, #cinema:not([hidden]) .cut:not([hidden]) .cut-main, #collections:not([hidden]) .collection:not([hidden]) summary')||byId('reset');
    row.focus({preventScroll:true});
    row.scrollIntoView({block:'center'});
  });
  const dialog = byId('offline'), address = byId('address'), notice = byId('notice');
  document.addEventListener('click', event => {
    const a = event.target.closest('a[href^="https://"]');
    if (!a || navigator.onLine !== false || !dialog.showModal) return;
    event.preventDefault();
    address.value = a.href; notice.textContent = ''; dialog.showModal();
  });
  byId('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.value);
      notice.textContent = 'Source address copied.';
    } catch {
      address.focus(); address.select();
      notice.textContent = 'Address selected. Use Copy on your device.';
    }
  });
  byId('filters').hidden = false;
  restore();
  function arrive(){
    if(timeGuide.hidden||timeSwitch.contains(document.activeElement))return;
    const view=options().get('sky');
    if(view==='webb'||view==='wmap')revealTime(currentView());
    else if(query.value.trim()&&!document.activeElement?.closest('#filters'))revealTime();
  }
  window.addEventListener('pageshow',event=>{
    restore();
    if(!event.persisted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward')arrive();
  });
  window.addEventListener('hashchange',()=>{
    const previous=picked;
    restore();showPlate(previous);switching=null;arrive();
  });
document.addEventListener('click',e=>{
 const a=e.target.closest?.('#pulse-match a,.plate .inspect,.plate .exposure,#deep-time a[href*="deep-field.html"]');
 if(!a||e.defaultPrevented||e.detail||e.button||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
 try{history.replaceState({...history.state,pulseLink:a.getAttribute('href')},'')}catch{}
});
window.addEventListener('pageshow',e=>{
 const link=history.state?.pulseLink;
 if(!link)return;
 try{const state={...history.state};delete state.pulseLink;history.replaceState(state,'')}catch{}
 if(!e.persisted&&performance.getEntriesByType('navigation')[0]?.type!=='back_forward')return;
 requestAnimationFrame(()=>{
  const a=[...document.querySelectorAll('#pulse-match a,.plate .inspect,.plate .exposure,#deep-time a[href*="deep-field.html"]')]
    .find(el=>el.offsetWidth&&el.getAttribute('href')===link);
  if(a&&(document.activeElement===document.body||document.activeElement===picked)){
    a.focus({preventScroll:true});
    const box=a.getBoundingClientRect();
    if(box.bottom<0||box.top>innerHeight)a.scrollIntoView({block:'nearest'});
  }
 });
});

})();
