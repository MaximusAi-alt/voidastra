(() => {
  const meetsTarget = {
    daylight: (latitude, season, reading) => latitude === 70 && season === -23.4 && reading.startsWith('Polar night'),
    eclipse: (diameter, _separation, reading) => diameter === 103 && reading === 'Partial',
    brightness: (distance, power) => distance === 2 && power === 16
  };

  for (const card of document.querySelectorAll('.sky-challenge')) {
    const inputs = card.dataset.controls.split(' ').map(id => document.getElementById(id));
    const reading = document.getElementById(card.dataset.reading);
    if (!reading || inputs.some(input => !input?.oninput)) continue;

    const button = card.querySelector('button');
    const hint = document.getElementById(button.getAttribute('aria-controls'));
    const status = card.querySelector('[role=status]');
    const update = () => {
      const [first, second] = inputs.map(input => input.valueAsNumber);
      const met = card.open && meetsTarget[card.dataset.puzzle](first, second, reading.textContent);
      const message = met ? status.dataset.success : '';
      if (status.textContent !== message) status.textContent = message;
      status.toggleAttribute('data-met', met);
    };

    button.addEventListener('click', () => {
      hint.hidden = !hint.hidden;
      button.setAttribute('aria-expanded', String(!hint.hidden));
      button.textContent = hint.hidden ? 'Show hint' : 'Hide hint';
    });
    card.addEventListener('toggle', update);
    // Each existing model updates its reading for sliders, presets and resets.
    new MutationObserver(update).observe(reading, {childList: true});
    card.hidden = false;
  }
})();
