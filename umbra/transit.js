(() => {
  'use strict';

  const section = document.getElementById('transit');
  const radius = section.querySelector('#size');
  const position = section.querySelector('#cross');
  const blocked = section.querySelector('#dim');
  const reading = section.querySelector('#transit-current');
  const comparison = section.querySelector('.transit-current');
  const result = section.querySelector('.transit-result');

  function feedback() {
    if (position.valueAsNumber !== 0) return 'Move the planet back to the centre for the comparison.';
    if (radius.valueAsNumber === 20) return 'Caught. Twice the radius blocks four times the light.';
    if (radius.valueAsNumber > 20) return 'The radius is past 20%. Bring it back to compare.';
    return 'Raise the planet’s radius to 20%.';
  }

  // Read the existing model's result after its input handler has updated it.
  function update() {
    reading.textContent = blocked.textContent;
    comparison.style.setProperty('--occulted', (Number.parseFloat(blocked.textContent) / 16 * 100) + '%');
    const message = feedback();
    if (result.textContent !== message) result.textContent = message;
  }

  section.addEventListener('input', update);
  update();
})();
