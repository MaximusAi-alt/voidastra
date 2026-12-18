(() => {
  const section = document.getElementById('binary');
  const mass = section.querySelector('#massB');
  const blue = section.querySelector('#binary-blue');
  const gold = section.querySelector('#binary-gold');
  const result = section.querySelector('.binary-result');
  const format = fraction => Number(fraction.toFixed(1)) + '%';

  function render() {
    const ratio = mass.valueAsNumber;
    const blueShare = 100 / (1 + ratio);
    blue.textContent = format(blueShare);
    gold.textContent = format(100 - blueShare);
    section.style.setProperty('--binary-blue-share', blueShare + '%');
    mass.setAttribute('aria-valuetext', ratio + ' times gold’s mass');
    const solved = ratio === 4;
    section.toggleAttribute('data-balanced', solved);
    const message = solved
      ? 'Target reached. Blue has four times gold’s mass.'
      : 'Blue’s target is 20% of the separation.';
    if (result.textContent !== message) result.textContent = message;
  }

  mass.addEventListener('input', render);
  for (const button of section.querySelectorAll('#equalB, #swapB')) {
    button.addEventListener('click', render);
  }
  render();
})();
