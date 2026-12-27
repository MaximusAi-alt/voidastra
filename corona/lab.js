(() => {
  'use strict';
  if (!window.HTMLDialogElement?.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'run-card';
  dialog.setAttribute('aria-labelledby', 'run-title');
  dialog.innerHTML = `
    <div class="run-kicker"><small>VOID &nbsp; / &nbsp; Space Lab</small>
    <button class="run-close" aria-label="Close result" autofocus>×</button></div>
    <h2 id="run-title"></h2>
    <div class="run-reading"></div>
    <dl></dl>
    <label for="run-link">Link to these settings</label>
    <input id="run-link" type="url" readonly spellcheck="false">
    <div class="run-row"><button class="pill run-copy">Copy link</button>
      <button class="run-send">Share…</button></div>
    <p role="status"></p>`;
  document.body.append(dialog);
  const find = q => dialog.querySelector(q);
  const link = find('input'), status = find('[role=status]');
  find('.run-close').onclick = () => dialog.close();
  link.onclick = () => link.select();
  find('.run-copy').onclick = async () => {
    const url = link.value;
    try {
      await navigator.clipboard.writeText(url);
      if (link.value === url) status.textContent = 'Link copied';
    } catch {
      if (!dialog.open || link.value !== url) return;
      link.focus();
      link.select();
      status.textContent = 'Link selected. Choose Copy on your device.';
    }
  };
  const send = find('.run-send');
  send.hidden = !navigator.share;
  send.onclick = async () => {
    try { await navigator.share({title: find('h2').textContent + ' · VOID', url: link.value}); }
    catch (e) { if (e.name !== 'AbortError') status.textContent = 'Use Copy link to share this result.'; }
  };

  const requested = new URLSearchParams(location.search).getAll('run');
  const local = ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const base = local ? location.href : document.querySelector('link[rel=canonical]').href;
  for (const section of document.querySelectorAll('.experiment[id]')) {
    const inputs = [...section.querySelectorAll('.vary input[type=range]')];
    const views = [...section.querySelectorAll('[data-epoch]')];
    const readout = section.querySelector('.desk .readout');
    if (!readout || !inputs.length || inputs.some(el => !el.oninput)) continue;
    const id = section.id, title = section.querySelector('h2').textContent;
    const active = () => views.find(b => b.getAttribute('aria-pressed') === 'true');
    // Use the original controls so each model calculates its own reading and pauses playback.
    const update = () => inputs[0].dispatchEvent(new Event('input', {bubbles:true}));
    function restore(parts) {
      if (parts.length !== 1 + inputs.length + Number(!!views.length) || parts[0] !== id) return;
      const view = views.find(b => b.dataset.epoch === parts[parts.length - 1]);
      if (views.length && !view) return;
      for (const [i, input] of inputs.entries()) {
        const value = parts[i+1];
        if (value.length > 12 || !/^-?\d+(?:\.\d+)?$/.test(value)) return;
        const test = input.cloneNode();
        test.value = value;
        if (test.valueAsNumber !== Number(value) || !test.validity.valid) return;
      }
      inputs.forEach((el,i) => { el.value = parts[i+1]; });
      view?.click();
      update();
    }
    if (requested.length === 1 && location.hash === '#' + id) restore(requested[0].split(','));

    const row = document.createElement('div');
    row.className = 'run-row';
    row.innerHTML = `<button class="run-open"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 12V2m-4 4 4-4 4 4M5 9H3v9h14V9h-2"/></svg>Share result</button>
      <button class="run-reset">Reset</button>`;
    readout.after(row);
    row.firstElementChild.setAttribute('aria-label', 'Share result · ' + title);
    row.firstElementChild.setAttribute('aria-haspopup','dialog');
    row.lastElementChild.setAttribute('aria-label', 'Reset · ' + title);
    row.lastElementChild.onclick = () => {
      inputs.forEach(el => { el.value = el.defaultValue; });
      views.find(b => b.dataset.epoch === 'both')?.click();
      update();
      if (location.hash === '#' + id && requested.length && localOrWeb()) {
        const url = new URL(location.href);
        url.searchParams.delete('run');
        history.replaceState(history.state, '', url);
      }
    };
    row.firstElementChild.onclick = () => {
      update();
      const url = new URL(base);
      url.hash = id;
      const values = [id, ...inputs.map(el => el.value)];
      if (views.length) values.push(active().dataset.epoch);
      url.search = '?run=' + values.join(',');
      link.value = url.href;
      find('h2').textContent = title;
      const result = readout.cloneNode(true);
      result.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
      result.removeAttribute('class');
      find('.run-reading').replaceChildren(result);
      const list = find('dl');
      list.replaceChildren();
      function pair(name, value) {
        const key = document.createElement('dt'), val = document.createElement('dd');
        key.textContent = name;
        val.textContent = value;
        list.append(key, val);
      }
      for (const input of inputs) {
        const label = input.labels[0];
        pair(label.firstChild.textContent.trim(), label.querySelector('output')?.textContent || input.value);
      }
      if (views.length) pair('Sighting', active().textContent);
      status.textContent = '';
      dialog.showModal();
      dialog.scrollTop = 0;
    };
  }
  function localOrWeb() { return /^https?:$/.test(location.protocol); }
})();

// In portrait the diagrams sit above the controls. Bring the moving part
// into view on direct interaction, keeping the active control on screen.
(() => {
  const portrait = matchMedia('(max-width: 760px) and (orientation: portrait)');
  function before(node, target) {
    if (!node || !target || node.nextElementSibling === target) return;
    const focused = document.activeElement;
    target.before(node);
    if (node.contains(focused)) focused.focus({preventScroll: true});
  }
  function placePlayback() {
    const mobile = portrait.matches;
    before(document.querySelector('#echo .echo-play'),
      document.querySelector(mobile ? '#echo .readout' : '#echo-hint'));
    // Keep the sweep next in the tab order after the spacing control.
    const play = document.querySelector('#pulsar .pulsar-play');
    const share = document.querySelector('#pulsar .run-row');
    if (mobile) before(play, share);
    else before(share, play);
  }
  portrait.addEventListener('change', placePlayback);
  placePlayback();

  let frame;
  function reveal(event) {
    if (!event.isTrusted || !portrait.matches) return;
    const control = event.target.closest('.vary input, .vary button, #echoReplay, #pulsarPlay');
    if (!control || (event.type === 'focusin' && !control.matches(':focus-visible'))) return;
    const panel = event.currentTarget;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const view = window.visualViewport;
      if (!portrait.matches || document.hidden || view?.scale > 1) return;
      const top = (view?.offsetTop || 0) + 6;
      const bottom = top + (view?.height || innerHeight) - 12;
      const item = control.getBoundingClientRect();
      if (item.bottom <= top || item.top >= bottom || !item.height) return;
      const svg = panel.querySelector('svg[role="img"]').getBoundingClientRect();
      const face = panel.querySelector('.diagram, .echo-figure, .pulsar-figure').getBoundingClientRect();
      const room = bottom - top;
      // Prefer the complete instrument, then the plot. Keep enlarged text
      // and the selected control visible if both cannot fit.
      const start = item.bottom - face.top <= room ? face.top : svg.top;
      const delta = Math.max(Math.min(0, start - top), item.bottom - bottom);
      if (item.bottom > bottom + 1 || (delta < -1 && svg.bottom - delta > top)) {
        window.scrollBy({top: delta, behavior: 'instant'});
      }
    });
  }
  for (const panel of document.querySelectorAll('#binary, #orbit, #echo, #transit, #pulsar')) {
    for (const name of ['focusin', 'input', 'click']) panel.addEventListener(name, reveal);
  }
})();
