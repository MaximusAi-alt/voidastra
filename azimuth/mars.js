(() => {
  const card = document.querySelector('#mars-challenge');
  const range = document.querySelector('#rangeL');
  const position = document.querySelector('#legL');
  const roundTrip = document.querySelector('#returnL');
  const where = document.querySelector('#whereL');
  const feedback = document.querySelector('#mars-feedback');
  if (!range.oninput || !position.oninput) return;

  const update = () => {
    if (!card.open) return;
    const parts = /^(\d+) min (\d+) s$/.exec(roundTrip.textContent);
    if (!parts) return;
    const seconds = Number(parts[1]) * 60 + Number(parts[2]);
    const difference = seconds - 20 * 60;
    const inWindow = Math.abs(difference) <= 15;
    const complete = inWindow && position.valueAsNumber === Number(position.max);
    const note = complete ? 'Goal met. The reply is back on Earth.' :
      inWindow ? 'Within 15 seconds. Follow the signal back to Earth.' :
      difference > 0 ? 'Too long. Try a smaller gap.' : 'Too short. Try a larger gap.';
    const message = roundTrip.textContent + ' round trip. ' + note;
    if (feedback.textContent !== message) feedback.textContent = message;
    feedback.toggleAttribute('data-met', complete);
  };

  const runs = new URLSearchParams(location.search).getAll('run');
  if (location.hash === '#signal' && runs.length === 1 && runs[0] === 'signal,225,0') {
    card.open = true;
  }

  const observer = new MutationObserver(update);
  observer.observe(roundTrip, {childList: true});
  observer.observe(where, {childList: true});
  card.addEventListener('toggle', update);
  feedback.hidden = false;
  update();
})();
