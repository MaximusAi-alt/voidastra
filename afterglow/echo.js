(() => {
  'use strict';

  const section = document.getElementById('echo');
  if (!section) return;
  const find = (id) => section.querySelector('#' + id);
  const input = find('echoHeight');
  const dust = find('echoDust');
  const route = find('echoRoute');
  const track = find('echoTrack');
  const ruler = find('echoRuler');
  const directPulse = find('echoDirectPulse');
  const scatteredPulse = find('echoScatteredPulse');
  const directArrival = find('echoDirectArrival');
  const scatteredArrival = find('echoScatteredArrival');
  const replay = find('echoReplay');
  const note = find('echo-replay-note');
  const playbackStatus = find('echoReplayStatus');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // One light-year is 28 diagram units in both directions.
  const model = { start: 68, middle: 180, end: 292, baseline: 234, scale: 28, direct: 8 };
  const millisecondsPerYear = 250;
  let animation = 0;

  function stop() {
    cancelAnimationFrame(animation);
    animation = 0;
    section.removeAttribute('data-playing');
    directPulse.removeAttribute('data-moving');
    scatteredPulse.removeAttribute('data-moving');
    replay.textContent = reducedMotion.matches ? 'Show arrival order' : 'Replay the flash';
    note.textContent = reducedMotion.matches
      ? 'A still comparison of when each flash arrives.'
      : 'Both pulses travel at the same speed. Replay compresses years into seconds.';
  }

  function resetArrivals() {
    directArrival.removeAttribute('data-arrived');
    scatteredArrival.removeAttribute('data-arrived');
    playbackStatus.textContent = '';
  }

  function update() {
    stop();
    resetArrivals();
    const height = input.valueAsNumber;
    const years = 2 * Math.hypot(4, height);
    const offset = height + (height === 1 ? ' light-year' : ' light-years');
    const dustY = model.baseline - height * model.scale;
    const points = `${model.start},${model.baseline} ${model.middle},${dustY} ${model.end},${model.baseline}`;
    dust.setAttribute('transform', `translate(${model.middle} ${dustY})`);
    ruler.setAttribute('y1', dustY);
    route.setAttribute('points', points);
    track.setAttribute('points', points);
    find('echoOffset').textContent = offset;
    input.setAttribute('aria-valuetext', offset);
    find('echoTravel').textContent = years.toFixed(2) + ' years';
    find('echoDelay').textContent = (years - model.direct).toFixed(2) + ' years';
    section.toggleAttribute('data-solved', height === 3);
    find('echoResult').textContent = height === 3
      ? 'after the direct flash · target reached'
      : 'after the direct flash';
  }

  function position(pulse, x, y, moving) {
    pulse.setAttribute('cx', x);
    pulse.setAttribute('cy', y);
    pulse.toggleAttribute('data-moving', moving);
  }

  function showOrder(years) {
    directArrival.setAttribute('data-arrived', '');
    scatteredArrival.setAttribute('data-arrived', '');
    const message = `Direct light arrived at 8.00 years. Scattered light arrived later at ${years.toFixed(2)} years.`;
    note.textContent = message;
    playbackStatus.textContent = message;
  }

  replay.onclick = () => {
    if (animation) {
      stop();
      resetArrivals();
      return;
    }
    resetArrivals();

    const height = input.valueAsNumber;
    const dustY = model.baseline - height * model.scale;
    const years = 2 * Math.hypot(4, height);
    if (reducedMotion.matches) {
      showOrder(years);
      return;
    }

    let started;
    function tick(now) {
      started ??= now;
      const elapsed = (now - started) / millisecondsPerYear;
      const directProgress = Math.min(elapsed / model.direct, 1);
      const scatteredProgress = Math.min(elapsed / years, 1);
      const dustProgress = 1 - Math.abs(1 - 2 * scatteredProgress);
      const lineWidth = model.end - model.start;

      position(directPulse, model.start + lineWidth * directProgress, model.baseline, directProgress < 1);
      position(scatteredPulse, model.start + lineWidth * scatteredProgress,
        model.baseline + (dustY - model.baseline) * dustProgress, scatteredProgress < 1);
      directArrival.toggleAttribute('data-arrived', directProgress === 1);
      if (scatteredProgress === 1) {
        stop();
        showOrder(years);
      } else {
        animation = requestAnimationFrame(tick);
      }
    }

    replay.textContent = 'Stop replay';
    section.setAttribute('data-playing', '');
    animation = requestAnimationFrame(tick);
  };

  input.oninput = update;
  update();
  section.setAttribute('data-ready', '');
  replay.parentElement.hidden = false;
  reducedMotion.addEventListener('change', update);
  window.addEventListener('pagehide', update);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && animation) update();
  });
})();
