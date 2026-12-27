(() => {
  'use strict';

  const section = document.getElementById('transit');
  const radius = section.querySelector('#size');
  const position = section.querySelector('#cross');
  const blocked = section.querySelector('#dim');
  const reading = section.querySelector('#transit-current');
  const comparison = section.querySelector('.transit-current');
  const result = section.querySelector('.transit-result');

  // In this model the star's radius spans 100 position ticks. Preserve
  // the chosen planet size and use the slider's existing calculation.
  const stops = document.createElement('div');
  stops.className = 'transit-stops';
  stops.setAttribute('role', 'group');
  stops.setAttribute('aria-label', 'Place the planet’s centre on the star');
  for (const [value, label] of [[-100, 'Left edge'], [0, 'Centre'], [100, 'Right edge']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.value = value;
    button.addEventListener('click', () => {
      position.value = button.value;
      position.dispatchEvent(new Event('input', {bubbles: true}));
    });
    stops.append(button);
  }
  if (position.oninput) position.after(stops);

  function feedback() {
    if (position.valueAsNumber !== 0) return 'Move the planet back to the centre for the comparison.';
    if (radius.valueAsNumber === 20) return 'Caught. Twice the radius blocks four times the light.';
    if (radius.valueAsNumber > 20) return 'The radius is past 20%. Bring it back to compare.';
    return 'Raise the planet’s radius to 20%.';
  }

  // Read the existing model's result after its input handler has updated it.
  function update() {
    for (const button of stops.children) {
      button.setAttribute('aria-pressed', String(button.value === position.value));
    }
    reading.textContent = blocked.textContent;
    comparison.style.setProperty('--occulted', (Number.parseFloat(blocked.textContent) / 16 * 100) + '%');
    const message = feedback();
    if (result.textContent !== message) result.textContent = message;
  }

  section.addEventListener('input', update);
  update();
})();
