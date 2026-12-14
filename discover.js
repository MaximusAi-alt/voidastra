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
  const entries = cards.filter(c => c.category !== 'Story');
  const chart = byId('comparison');
  const options = () => new URLSearchParams(location.hash.slice(1));
  const picks = Array.from(document.querySelectorAll('.picked'));
  for(const link of document.querySelectorAll('[data-start]')) if(link.dataset.start) link.hash=link.dataset.start;
  let picked=null;
  function remember() {
    if (picked) return;
    const state = new URLSearchParams();
    if (query.value) state.set('q',query.value);
    if (band.value) state.set('band',band.value);
    if (kind.value) state.set('kind',kind.value);
    if (!chart.hidden && chart.open) state.set('chart','1');
    for (const {node} of entries) if (node.open && !node.hidden) state.append('record',node.dataset.key);
    const next = state.size ? '#' + state.toString() : '';
    if (next === location.hash) return;
    // Local file readers can disallow URL replacement. Filtering still works there.
    try { history.replaceState(null, '', location.href.split('#')[0] + next); } catch {}
  }
  function filter(open = [], showChart = false) {
    for(const item of picks) item.hidden = item !== picked;
    byId('stories-label').firstChild.nodeValue=picked?'Related story ':'Sky stories ';
    byId('collections-label').firstChild.nodeValue=picked?'Related collections ':'Collections ';
    const terms = fold(query.value).split(' ');
    let stories = 0, records = 0;
    for (const {node,category,bands,words} of cards) {
      const related = !picked || picked.dataset.show.split(' ').some(id=>node.contains(byId(id)));
      node.hidden = !!(!related || (kind.value && category !== kind.value) || (band.value && !bands.includes(band.value))
        || !terms.every(term => words.includes(term)));
      if (category !== 'Story') node.open = !node.hidden && open.includes(node.dataset.key);
      if (!node.hidden) category === 'Story' ? stories++ : records++;
    }
    byId('count').textContent = [
      stories && (stories === 1 ? '1 story' : stories + ' stories'),
      records && (records === 1 ? '1 collection' : records + ' collections')
    ].filter(Boolean).join(' · ') || 'No matches';
    byId('stories').hidden = !stories;
    byId('collections').hidden = byId('jump').hidden = !records;
    byId('cosmos').hidden = entries.slice(0,2).every(c => c.node.hidden);
    chart.hidden = entries.slice(0,2).some(c => c.node.hidden);
    chart.open = !chart.hidden && showChart;
    byId('empty').hidden = !!(stories || records);
  }
  function restore() {
    const saved = options();
    picked = picks.find(p=>'#'+p.id===location.hash) || null;
    query.value = (saved.get('q') || '').slice(0,100);
    for (const el of [band,kind]) {
      const value = saved.get(el.id);
      el.value = Array.from(el.options).some(opt => opt.value === value) ? value : '';
    }
    filter(saved.getAll('record'),saved.get('chart') === '1');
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
  window.addEventListener('pageshow',restore);
  window.addEventListener('hashchange',restore);
})();
