(() => {
  const section = document.getElementById('spectrum');
  const shift = section.querySelector('#shift');
  const trace = section.querySelector('#prism-trace');
  const dot = section.querySelector('#prism-dot');
  const band = section.querySelector('#prism-band');
  const result = section.querySelector('.prism-result');
  const position = wavelength => 27 + 346 * (wavelength - 400) / 1700;

  function render() {
    const wavelength = Math.round(500 * (1 + shift.valueAsNumber));
    const x = position(wavelength);
    trace.setAttribute('d', `M${position(500)} 129L${x} 203`);
    dot.setAttribute('cx', x);
    band.textContent = wavelength > 700 ? 'Infrared' : 'Visible light';
    shift.setAttribute('aria-valuetext', `z = ${shift.valueAsNumber.toFixed(1)}, ${wavelength} nanometres, ${band.textContent.toLowerCase()}`);
    const match = wavelength === 1500;
    section.toggleAttribute('data-match', match);
    const message = match ? 'Target reached. The wavelength has tripled.' : 'Aim for 1,500 nm.';
    if (result.textContent !== message) result.textContent = message;
  }

  shift.addEventListener('input', render);
  render();
})();
