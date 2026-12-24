(() => {
  const challenge = document.getElementById('lunar-challenge');
  const cycle = document.getElementById('ageM');
  const tryQuarter = document.getElementById('lunar-try');
  const share = document.getElementById('lunar-share');
  const result = document.getElementById('lunar-result');

  function updateChallenge() {
    const complete = cycle.value === '75';
    result.toggleAttribute('data-complete', complete);
    result.textContent = complete
      ? 'Third quarter · Half the disc is lit again. The bright half is on the left in this north-up model.'
      : '';
    share.hidden = !complete;
  }

  function setCycle(percent) {
    cycle.value = percent;
    cycle.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const start = challenge.querySelector('.lunar-actions a');
  start.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || start.href !== location.href) return;
    event.preventDefault();
    setCycle(25);
  });

  tryQuarter.hidden = false;
  tryQuarter.addEventListener('click', () => setCycle(75));
  cycle.addEventListener('input', updateChallenge);
  for (const preset of challenge.closest('.desk').querySelectorAll('[data-set^="ageM:"]')) {
    preset.addEventListener('click', updateChallenge);
  }

  const runs = new URLSearchParams(location.search).getAll('run');
  if (location.hash === '#phases' && runs.length === 1 &&
      (runs[0] === 'phases,25' || runs[0] === 'phases,75')) {
    challenge.open = true;
    updateChallenge();
  }
  const pair = document.getElementById('phase-pair');
  const article = document.getElementById('earthshine-read');
  const announce = document.getElementById('phase-announce');
  if (!pair || !article || !cycle.oninput) return;
  const options = [...pair.querySelectorAll('[data-cycle]')].map(card => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.cycle = card.dataset.cycle;
    button.setAttribute('aria-controls','ageM moonName litM');
    button.append(...card.childNodes);
    button.addEventListener('click', () => {
      challenge.open = false;
      setCycle(Number(button.dataset.cycle));
      const side = cycle.value === '10' ? 'Right' : 'Left';
      announce.textContent = document.getElementById('moonName').textContent +
        '. ' + side + ' edge lit. ' + document.getElementById('litM').textContent + '.';
    });
    card.replaceWith(button);
    return button;
  });
  function syncPair() {
    announce.textContent = '';
    for (const option of options) {
      option.setAttribute('aria-pressed', String(option.dataset.cycle === cycle.value));
    }
  }
  syncPair();
  cycle.addEventListener('input', syncPair);
  for (const preset of challenge.closest('.desk').querySelectorAll('[data-set^="ageM:"]')) {
    preset.addEventListener('click', syncPair);
  }
  article.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    try {
      history.replaceState({...history.state, phaseReturn:{
        value:cycle.valueAsNumber, keyboard:!e.detail, open:challenge.open
      }}, '');
    } catch {}
  });
  window.addEventListener('pageshow', e => {
    const saved = history.state?.phaseReturn;
    if (!saved) return;
    try {
      const state = {...history.state};
      delete state.phaseReturn;
      history.replaceState(state, '');
    } catch {}
    if (!e.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
    if (!Number.isInteger(saved.value) || saved.value < 0 || saved.value > 100) return;
    challenge.open = !!saved.open;
    setCycle(saved.value);
    requestAnimationFrame(() => {
      if (saved.keyboard && document.activeElement === document.body) article.focus({preventScroll:true});
      article.scrollIntoView({block:'nearest',behavior:'instant'});
    });
  });
})();
