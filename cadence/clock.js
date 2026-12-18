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
})();
