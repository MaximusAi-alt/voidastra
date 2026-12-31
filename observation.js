'use strict';
(() => {
  const original = document.getElementById('obs-drawer');
  const panel = document.createElement('dialog');
  if (!original || !panel.showModal) return;
  for (const attr of original.attributes) panel.setAttribute(attr.name, attr.value);
  panel.append(...original.childNodes);
  original.replaceWith(panel);
  const query = s => panel.querySelector(s);
  const triggers = [...document.querySelectorAll('.obs-open')];
  const buttons = [...panel.querySelectorAll('[data-choice]')];
  const articles = [...panel.querySelectorAll('.obs-sheet')];
  const close = query('#obs-close');
  const scroll = query('.obs-scroll');
  const offline = query('.obs-offline');
  const address = query('textarea');
  const marker = 'voidObservation';
  let owner = triggers[0], selected, tracked = false, closing = false;
  // The record in front and the photograph behind it are independent choices.
  // Only named instruments and the original story view travel.
  let updateLens;
  const ridge = panel.dataset.field==='cliffs';
  const galaxy = panel.dataset.field==='m31';
  const lens = galaxy?query('.obs-telescope[data-m110]'):ridge?query('.obs-telescope[data-star]'):panel.dataset.field==='crab'&&query('.obs-telescope[data-wisps]');
  if (lens) {
    const badge = document.createElement('canvas');
    badge.width = badge.height = 144;
    badge.setAttribute('aria-hidden','true');
    const title = document.createElement('strong'), caption = document.createElement('span');
    const step = document.createElement('span');
    step.textContent = '→';
    step.setAttribute('aria-hidden','true');
    caption.append(title,document.createTextNode(galaxy?'Compare M110':ridge?'Compare the spikes':'Compare the wisps'));
    lens.replaceChildren(badge,caption,step);
    query('.obs-choices').after(lens);
    const view = document.getElementById(galaxy?'frame':ridge?'cliffs':'observation');
    const plates = galaxy?[...view.querySelectorAll('.layer img')]:ridge?[document.getElementById('roman'),document.getElementById('webb')]:[...view.querySelectorAll('figure .print > img:first-child')];
    updateLens = () => {
      if(galaxy){
        const instrument=selected==='m31-wise'?'wise':'ps1';
        title.textContent=(instrument==='wise'?'WISE':'PS1')+' in the lens';
        const route=view.dataset.survey;
        lens.href='telescope.html?field=m31&focus=m110&lens='+instrument+(route?'&story=m31.'+route:'');
        lens.dataset.m110=instrument;
        badge.hidden=true;
        view.dispatchEvent(new CustomEvent('m31-sample',{detail:{badge,instrument}}));
        return;
      }
      const webb=selected.endsWith('-webb');
      const instrument=webb?'webb':ridge?'roman':'hubble';
      title.textContent=(webb?'Webb':ridge?'Roman':'Hubble')+' in the lens';
      if(ridge){
        const slider=document.getElementById('divide');
        const split=slider.dataset.destination??(view.classList.contains('close')?slider.value:null);
        const story=split===null?'cliffs':'star-'+split;
        lens.href='telescope.html?field=carina&focus=star&lens='+instrument+'&story='+story;
        lens.dataset.star=instrument;
        badge.hidden=true;
        view.dispatchEvent(new CustomEvent('cliffs-sample',{detail:{badge,instrument}}));
        return;
      }
      const origin = view.dataset.band==='webb' ? 'webb' : 'hubble';
      const story = origin+(view.classList.contains('detail')?'-detail':'');
      lens.href = 'telescope.html?field=crab&focus=wisps&lens='+instrument+'&story='+story;
      lens.dataset.wisps = instrument;
      const img = plates[+webb];
      const ctx = badge.getContext('2d');
      badge.hidden = !(ctx && img?.complete && img.naturalWidth);
      if(!badge.hidden) {
        const side = img.naturalWidth*.36;
        ctx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,144,144);
      }
    };
    lens.addEventListener('click',e=>{
      if(!tracked||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      const saved=history.state?.[marker];
      if(saved?.field!==panel.dataset.field)return;
      try{history.replaceState({...history.state,[marker]:{...saved,lensFocus:e.detail===0}},'')}catch{}
    });
    const refresh = () => {if(panel.open)updateLens()};
    if(galaxy)view.addEventListener('m31-frame',refresh);
    if(ridge)view.addEventListener('cliffs-frame',refresh);
    for(const img of plates){
      img.addEventListener('load',refresh);
      img.addEventListener('error',refresh);
    }
  }
  function choose(key) {
    const next = articles.find(a => a.dataset.key === key) || articles[0];
    selected = next.dataset.key;
    if (lens) updateLens();
    for (const a of articles) a.hidden = a !== next;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.choice === selected));
    offline.hidden = true;
    scroll.scrollTop = 0;
  }
  function currentView() {
    switch (panel.dataset.field) {
      case 'crab': return document.getElementById('infrared').checked ? 'crab-webb' : 'crab-hubble';
      case 'cosmos': return document.getElementById('viewer').dataset.layer === 'roman' ? 'cosmos-roman' : 'cosmos-webb';
      case 'cliffs': return document.querySelector('#cliffs.close[data-star-band=roman]') ? 'cliffs-roman' : 'cliffs-webb';
      case 'm31': { const view=document.getElementById('frame').dataset; return 'm31-'+(view.m110Lens||view.preview||'wise'); }
      default: return articles[0].dataset.key;
    }
  }
  function state() {
    // The record being read may differ from the photograph behind it.
    const crab = panel.dataset.field==='crab' ? {
      band:document.getElementById('infrared').checked ? 'infrared' : 'optical',
      detail:document.getElementById('core').getAttribute('aria-pressed')
    } : null;
    return {...history.state,[marker]:{field:panel.dataset.field, key:selected, from:triggers.indexOf(owner), crab}};
  }
  function show(key, from, restore = false) {
    owner = from || triggers[0];
    choose(key);
    tracked = restore;
    if (!restore) {
      try { history.pushState(state(), ''); tracked = true; } catch {}
    }
    if (!panel.open) panel.showModal();
    owner.setAttribute('aria-expanded','true');
    close.focus({preventScroll:true});
    scroll.scrollTop = 0;
  }
  function hide() {
    if (panel.open) panel.close();
    owner.setAttribute('aria-expanded','false');
    owner.focus({preventScroll:true});
    closing = tracked = false;
  }
  function dismiss() {
    if (closing) return;
    if (!tracked || !history.state?.[marker]) {hide();return;}
    closing = true;
    history.back();
  }
  function restore() {
    const saved = history.state?.[marker];
    if (saved?.field === panel.dataset.field) {
      if (saved.crab && panel.dataset.field==='crab' && !document.getElementById('switches').hidden) {
        const choice=document.getElementById(saved.crab.band==='infrared'?'infrared':'optical');
        const core=document.getElementById('core');
        // The browser can restore the checked radio before the story updates its image.
        choice.checked=true;
        choice.dispatchEvent(new Event('change',{bubbles:true}));
        if (core.getAttribute('aria-pressed')!==saved.crab.detail) core.click();
      }
      show(saved.key,triggers[saved.from],true);
      if (lens && saved.lensFocus) lens.focus();
    }
    else if (panel.open) hide();
  }
  function pick(b) {
    choose(b.dataset.choice);
    if (tracked) try { history.replaceState(state(),''); } catch {}
  }
  for (const t of triggers) {
    t.setAttribute('aria-haspopup','dialog');
    t.setAttribute('aria-expanded','false');
    t.setAttribute('aria-controls',panel.id);
    t.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      show(t.dataset.pick || currentView(),t);
    });
  }
  close.setAttribute('role','button');
  close.addEventListener('click',e=>{e.preventDefault();dismiss();});
  close.addEventListener('keydown',e=>{if (e.key===' ') {e.preventDefault();dismiss();}});
  // Returning to a COSMOS or Crab fragment can clear focus after popstate has restored it.
  if (galaxy || ridge || panel.dataset.field==='cosmos' || panel.dataset.field==='crab') panel.addEventListener('close',()=>{
    if (!panel.open && document.activeElement===document.body && owner.isConnected) {
      owner.focus({preventScroll:true});
    }
  });
  panel.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  panel.addEventListener('keydown',e=>{
    if (e.key==='Escape') {e.preventDefault();e.stopPropagation();dismiss();}
  });
  panel.addEventListener('click',e=>{
    if (e.target===panel) {
      const r=panel.getBoundingClientRect();
      if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dismiss();
    }
  });
  if (buttons.length) query('.obs-choices').hidden = false;
  buttons.forEach((b,i)=>{
    b.addEventListener('click',()=>pick(b));
    b.addEventListener('keydown',e=>{
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const n=buttons.length;
      const j={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
      if (j===undefined) return;
      e.preventDefault();buttons[j].focus();pick(buttons[j]);
    });
  });
  query('.obs-rights').addEventListener('click',e=>{
    e.preventDefault();
    const sources=document.getElementById('sources');
    if (tracked && history.state?.[marker]) {
      const saved={...history.state};delete saved[marker];
      try {history.replaceState(saved,'');} catch {}
    }
    hide();
    if (sources.tagName==='DETAILS') sources.open=true;
    sources.tabIndex=-1;
    sources.focus({preventScroll:true});
    sources.scrollIntoView({block:'start'});
  });
  panel.addEventListener('click',e=>{
    const a=e.target.closest('.obs-primary');
    if (!a || navigator.onLine!==false) return;
    e.preventDefault();e.stopPropagation();
    offline.hidden=false;
    address.value=a.href;
    query('[role="status"]').textContent='';
    address.focus();address.select();
    offline.scrollIntoView({block:'nearest'});
  });
  query('.obs-offline button').addEventListener('click',async()=>{
    const link=address.value;
    try{
      await navigator.clipboard.writeText(link);
      if (address.value===link) query('[role="status"]').textContent='Copied.';
    }catch{
      if (address.value!==link || offline.hidden) return;
      address.focus();address.select();
      query('[role="status"]').textContent='Use Copy on the selected text.';
    }
  });
  addEventListener('popstate',restore);
  addEventListener('pageshow',restore);
  if (location.hash==='#obs-drawer') show(currentView(),owner);
})();
