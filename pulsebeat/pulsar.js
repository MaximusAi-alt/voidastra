(() => {
  'use strict';

  const section = document.getElementById('pulsar');
  if (!section) return;

  const input = section.querySelector('#pulsePeriod');
  const spacing = section.querySelector('#pulseSpacing');
  const rate = section.querySelector('#pulseRate');
  const feedback = section.querySelector('#pulseFeedback');
  const markers = section.querySelectorAll('.pulsar-markers use');
  const play = section.querySelector('#pulsarPlay');
  const sweep = section.querySelector('#pulsarSweep');
  const status = section.querySelector('#pulsarPlayStatus');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const firstX = 30;
  const unitsPerSecond = 80;
  const sweepSeconds = 4;
  const signalPeriod = 0.5;
  const peakTiming = () => input.valueAsNumber === signalPeriod
    ? 'Five peaks span 2.00 seconds. Four equal intervals give 0.50 seconds per interval.'
    : 'The first peak is at 0 seconds and the fifth at 2 seconds. Count the gaps between them.';
  let animation = null;

  function stopSweep() {
    if (animation !== null) cancelAnimationFrame(animation);
    animation = null;
    section.removeAttribute('data-playing');
    play.textContent = reducedMotion.matches ? 'Show peak timing' : 'Play 4-second sweep';
  }

  function update() {
    stopSweep();
    status.textContent = '';
    const period = input.valueAsNumber;
    const periodText = period.toFixed(2);
    markers.forEach((marker, i) => {
      marker.setAttribute('x', firstX + i * period * unitsPerSecond);
    });
    spacing.textContent = periodText + ' s';
    input.setAttribute('aria-valuetext', periodText + ' seconds');
    rate.textContent = (1 / period).toFixed(2) + ' Hz';
    section.toggleAttribute('data-solved', period === signalPeriod);
    if (period === signalPeriod) {
      feedback.textContent = 'All five align.';
    } else {
      feedback.textContent = period > signalPeriod ? 'Too far apart.' : 'Too close.';
    }
  }

  play.onclick = () => {
    if (animation !== null) {
      stopSweep();
      return;
    }
    if (reducedMotion.matches) {
      status.textContent = peakTiming();
      return;
    }

    let start;
    function tick(now) {
      start ??= now;
      const seconds = Math.min((now - start) / 1000, sweepSeconds);
      sweep.setAttribute('transform', `translate(${firstX + seconds * unitsPerSecond} 0)`);
      if (seconds < sweepSeconds) {
        animation = requestAnimationFrame(tick);
      } else {
        stopSweep();
        status.textContent = 'Sweep complete. ' + peakTiming();
      }
    }

    status.textContent = '';
    sweep.setAttribute('transform', `translate(${firstX} 0)`);
    section.setAttribute('data-playing', '');
    play.textContent = 'Stop sweep';
    animation = requestAnimationFrame(tick);
  };

  input.oninput = update;
  update();
  section.setAttribute('data-ready', '');
  play.parentElement.hidden = false;
  reducedMotion.addEventListener('change', update);
  window.addEventListener('pagehide', stopSweep);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopSweep();
  });
})();
