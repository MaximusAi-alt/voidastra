(() => {
  const card = document.querySelector('#mars-challenge');
  const range = document.querySelector('#rangeL');
  const position = document.querySelector('#legL');
  const roundTrip = document.querySelector('#returnL');
  const where = document.querySelector('#whereL');
  const feedback = document.querySelector('#mars-feedback');
  if (!range.oninput || !position.oninput) return;

  // Use the same fixed separation as the radio model. Round only for display.
  const timing=document.getElementById('mars-time-steps');
  if(timing){
    const field=name=>timing.querySelector('[data-'+name+']');
    const clock=(s,end='')=>{
      const stamp=document.createElement('span');
      stamp.textContent=Math.floor(s/60)+' min '+String(s%60).padStart(2,'0')+' s'+end;
      return stamp;
    };
    let separation;
    function explain(){
      const d=range.valueAsNumber;
      if(d===separation||!Number.isFinite(d))return;
      separation=d;
      const one=d*1e6/299792.458;
      const display=Math.round(one),total=Math.round(one*2);
      field('gap').textContent=d+' million km';
      field('leg').textContent=field('reply').textContent=one.toFixed(3)+' s';
      field('total').textContent=(2*one).toFixed(3)+' s';
      const note=field('rounding');
      if(total===2*display){
        note.replaceChildren('Here, doubling ',clock(display),' gives the same result, ',clock(total,'.'));
      }else{
        note.replaceChildren('Doubling ',clock(display),' gives ',clock(2*display,'.'),' Rounding at the end gives ',clock(total,'.'));
      }
    }
    timing.querySelector('.rt-flight').href='library.html?q=flight%20time%20to%20Mars#chapters';
    for(const pic of timing.querySelectorAll('img')){
      if(!pic.complete)pic.addEventListener('error',()=>pic.remove(),{once:true});
      else if(!pic.naturalWidth)pic.remove();
    }
    range.addEventListener('input',explain);
    timing.addEventListener('toggle',explain);
    window.addEventListener('pageshow',explain);
    explain();
  }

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

  // Remember the model and the reading link on this history entry only.
  const readings = [...lab.querySelectorAll('a[href]:not([href^="#"])')];
  const panels = [...lab.querySelectorAll('details')];
  for (const link of readings) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
          event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
      try {
        history.replaceState({...history.state, radioReturn: {
          href: link.getAttribute('href'), keyboard: !event.detail,
          km: range.valueAsNumber, step: position.valueAsNumber,
          open: panels.map(panel => panel.open)
        }}, '');
      } catch {}
    });
  }
  window.addEventListener('pageshow', event => {
    const saved = history.state?.radioReturn;
    if (!saved) return;
    try {
      const state = {...history.state};
      delete state.radioReturn;
      history.replaceState(state, '');
    } catch {}
    if (!event.persisted && performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
    const link = readings.find(a => a.getAttribute('href') === saved.href);
    if (!link || !Array.isArray(saved.open) || saved.open.length !== panels.length ||
        !saved.open.every(value => typeof value === 'boolean')) return;
    const valid = (control, value) => Number.isInteger(value) &&
      value >= Number(control.min) && value <= Number(control.max) &&
      (value - Number(control.min)) % Number(control.step || 1) === 0;
    if (!valid(range, saved.km) || !valid(position, saved.step)) return;

    panels.forEach((panel, i) => { panel.open = saved.open[i]; });
    range.value = saved.km;
    position.value = saved.step;
    // A recovered form value alone doesn't redraw the signal, clock or challenge.
    range.dispatchEvent(new Event('input', {bubbles: true}));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (document.hidden || ![document.body, link, lab].includes(document.activeElement)) return;
      if (saved.keyboard === true) link.focus({preventScroll: true});
      // Show both legs together if they fit. At high zoom, keep the link in reach.
      const panel = link.closest('details');
      const target = panel && panel.offsetHeight <= innerHeight - 16 ? panel : link;
      const box = target.getBoundingClientRect();
      if (box.top < 6 || box.bottom > innerHeight - 6)
        target.scrollIntoView({block: 'center', behavior: 'instant'});
    }));
  });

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
