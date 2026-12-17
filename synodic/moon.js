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
})();
