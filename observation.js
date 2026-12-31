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
  function choose(key) {
    const next = articles.find(a => a.dataset.key === key) || articles[0];
    selected = next.dataset.key;
    for (const a of articles) a.hidden = a !== next;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.choice === selected));
    offline.hidden = true;
    scroll.scrollTop = 0;
  }
  function currentView() {
    switch (panel.dataset.field) {
      case 'crab': return document.getElementById('infrared').checked ? 'crab-webb' : 'crab-hubble';
      case 'cosmos': return document.getElementById('viewer').dataset.layer === 'roman' ? 'cosmos-roman' : 'cosmos-webb';
      case 'cliffs': return document.querySelector('.scene.close') && +document.getElementById('divide').value > 50 ? 'cliffs-roman' : 'cliffs-webb';
      case 'm31': return +document.getElementById('split').value > 50 ? 'm31-wise' : 'm31-ps1';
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
  if (panel.dataset.field==='cosmos' || panel.dataset.field==='crab') panel.addEventListener('close',()=>{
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
