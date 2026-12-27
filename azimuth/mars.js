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

  // Keep the one working diagram between the two controls on a narrow screen.
  // The side-by-side landscape layout already keeps it visible.
  const lab = card.closest('#signal');
  const diagram = lab.querySelector('.diagram');
  const controls = range.closest('.vary');
  const narrow = matchMedia('(max-width: 810px)');
  const split = matchMedia('(orientation: landscape) and (max-height: 500px)');
  const copy = [...lab.querySelectorAll('[data-radio-brief]')].map(node => [node, node.textContent]);
  function placeFeedback() {
    const parent = card.open && diagram.parentNode === controls ? controls : card;
    if (feedback.parentNode !== parent) parent.append(feedback);
  }
  card.addEventListener('toggle', placeFeedback);
  function arrange() {
    if (narrow.matches && !split.matches) {
      if (diagram.parentNode !== controls) range.after(diagram);
    } else if (diagram.parentNode !== lab) {
      lab.prepend(diagram);
    }
    for (const [node, original] of copy) {
      node.textContent = diagram.parentNode === controls ? node.dataset.radioBrief : original;
    }
    placeFeedback();
  }
  narrow.addEventListener('change', arrange);
  split.addEventListener('change', arrange);
  arrange();

  // If the visitor scrolled past the diagram, reveal just enough of it.
  // Leave oversized layouts alone and never move a slider sideways.
  let frame = 0;
  function revealControl(event) {
    const target = event.target.closest('input,button');
    if (!target || diagram.parentNode !== controls) return;
    if (event.type === 'focusin' && !target.matches(':focus-visible')) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (diagram.parentNode !== controls || document.hidden) return;
      const view = window.visualViewport;
      if (view && view.scale > 1) return;
      const top = (view?.offsetTop || 0) + 8;
      const bottom = top + (view?.height || innerHeight) - 16;
      const art = diagram.getBoundingClientRect();
      const item = target.getBoundingClientRect();
      if (item.bottom <= top || item.top >= bottom) return;
      const start = Math.min(art.top, item.top);
      const end = Math.max(art.bottom, item.bottom);
      if (end - start > bottom - top) return;
      const delta = Math.min(0, start - top) || Math.max(0, end - bottom);
      if (Math.abs(delta) > 1) window.scrollBy({top: delta, behavior: 'instant'});
    });
  }
  for (const type of ['focusin', 'input', 'click']) controls.addEventListener(type, revealControl);
})();
