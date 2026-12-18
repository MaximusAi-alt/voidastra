(() => {
  const section = document.getElementById('distance');
  if (!section) return;

  const control = section.querySelector('.px-distance-control');
  const slider = section.querySelector('#px-model-distance');
  const distanceLabel = section.querySelector('[data-px-au]');
  const ratioLabel = section.querySelector('[data-px-ratio]');
  const percentLabel = section.querySelector('[data-px-percent]');
  const returnPath = section.querySelector('[data-px-return]');
  const numberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

  function updateDistance() {
    const distance = slider.valueAsNumber;
    const loss = (distance / 200) ** 4;
    const percent = 100 / loss;
    const percentText = numberFormat.format(percent) + '%';
    const distanceText = numberFormat.format(distance) + ' AU';
    const reciprocal = (Number.isInteger(loss) ? '' : '≈') + '1/' + numberFormat.format(loss);

    distanceLabel.textContent = distanceText;
    ratioLabel.textContent = loss === 1 ? '100%' : reciprocal;
    percentLabel.textContent = percentText;
    slider.setAttribute('aria-valuetext', distanceText + ', ' + percentText + ' of the reference light');
    section.style.setProperty('--px-position', distance / 10 + '%');
    section.style.setProperty('--px-light', percent + '%');
    returnPath.setAttribute('d', 'M0 114H' + (640 * distance / 1000));
  }

  updateDistance();
  slider.addEventListener('input', updateDistance);
  control.hidden = false;
})();
