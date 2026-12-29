(() => {
  const experiment = document.getElementById('resonance');
  const orbit = document.getElementById('turnR');
  const outerMoon = document.getElementById('lap2');
  const result = experiment.querySelector('.clock-result');

  function showAlignment() {
    const halfway = orbit.valueAsNumber === 50;
    experiment.toggleAttribute('data-halfway', halfway);
    const message = halfway
      ? 'Halfway alignment found. Io has made two laps, Europa one, and Ganymede half a lap. Ganymede sits a quarter-turn from the pair.'
      : '';
    if (result.textContent !== message) result.textContent = message;
  }

  // The existing model updates this position for scrubbing, presets, playback and restored runs.
  new MutationObserver(showAlignment).observe(outerMoon, {
    attributes: true,
    attributeFilter: ['transform'],
  });
  showAlignment();

  const studies = [...experiment.querySelectorAll('[data-clock-moon]')];
  if (!studies.length) return;
  const local = location.protocol === 'file:';
  const fixed = local || navigator.connection?.saveData;
  const note = experiment.querySelector('.clock-caption');
  note.textContent = fixed ? 'Illustrations · Fixed light' : 'Illustrations · 2× light studies';
  for (const link of studies) {
    const id = link.dataset.clockMoon;
    link.href = (local ? 'index.html' : './') + '?world=' + id +
      (fixed ? '' : '&light=46&detail=2') + '#sky-orbits';
    link.setAttribute('aria-label', link.textContent.trim() +
      (fixed ? ' · Open fixed-light illustration' : ' · Open 2× illustrated light study'));
    const portrait = link.querySelector('img');
    const hide = () => { portrait.hidden = true; };
    portrait.addEventListener('error', hide, {once: true});
    if (portrait.complete && !portrait.naturalWidth) hide();
  }

  // Keep the visitor's position on this Lab history entry. Sharing still
  // belongs to the existing run dialog and never inherits navigation state.
  const exits = [...studies, experiment.querySelector('a[href="worlds.html#jupiter"]')].filter(Boolean);
  exits.forEach((link, index) => link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.altKey || event.metaKey ||
        event.ctrlKey || event.shiftKey) return;
    const clockVisit = {index, percent: orbit.valueAsNumber};
    try { history.replaceState({...history.state, clockVisit}, ''); } catch {}
  }));
  window.addEventListener('pageshow', event => {
    const saved = history.state?.clockVisit;
    if (!saved) return;
    const state = {...history.state};
    delete state.clockVisit;
    try { history.replaceState(state, ''); } catch {}
    if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
    const {index, percent} = saved;
    if (!Number.isInteger(index) || !exits[index] ||
        !Number.isInteger(percent) || percent < 0 || percent > 100) return;
    // Native form restoration can finish after pageshow. Use the model's
    // own input handler to restore its tracks, readout and paused controls.
    requestAnimationFrame(() => {
      orbit.value = percent;
      orbit.dispatchEvent(new Event('input', {bubbles: true}));
      const link = exits[index];
      if (document.activeElement !== document.body && document.activeElement !== link) return;
      link.focus({preventScroll: true});
      const box = link.getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight) link.scrollIntoView({block: 'center', behavior: 'instant'});
    });
  });

  // On a short phone the orbit can scroll above the presets. Only move
  // after an explicit action, and never underneath an active slider drag.
  const plate = experiment.querySelector('.clock-plate');
  const portrait = matchMedia('(max-width: 810px) and (orientation: portrait)');
  function revealOrbit(event) {
    if (!event.isTrusted || !portrait.matches) return;
    const target = event.target.closest('.clock-controls .vary button, #turnR');
    if (!target || (target === orbit && event.type !== 'change')) return;
    requestAnimationFrame(() => {
      const view = window.visualViewport;
      if (document.hidden || !portrait.matches || view?.scale > 1) return;
      const top = (view?.offsetTop || 0) + 6;
      const bottom = top + (view?.height || innerHeight) - 14;
      const control = target.getBoundingClientRect();
      const graph = plate.getBoundingClientRect();
      if (graph.top >= top || control.bottom <= top || control.top >= bottom) return;
      const last = result.textContent ? result.getBoundingClientRect().bottom : control.bottom;
      const limit = last <= bottom ? last : control.bottom;
      const amount = Math.min(top - graph.top, bottom - limit);
      if (amount > 1) window.scrollBy({top: -amount, behavior: 'instant'});
    });
  }
  experiment.addEventListener('click', revealOrbit);
  orbit.addEventListener('change', revealOrbit);
})();
