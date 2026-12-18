(() => {
  const section = document.getElementById('blink');
  if (!section) return;

  const controls = section.querySelector('.px-blink-controls');
  const frames = section.querySelectorAll('[data-px-blink-frame]');

  function showExposure() {
    const selection = controls.querySelector('input:checked').value;
    for (const frame of frames) {
      frame.hidden = frame.dataset.pxBlinkFrame !== selection;
    }
  }

  controls.addEventListener('change', showExposure);
  showExposure();
  section.toggleAttribute('data-enhanced', true);
  controls.hidden = false;
})();
