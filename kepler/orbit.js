(() => {
  const section = document.getElementById('orbit');
  const byId = id => document.getElementById(id);
  const distance = byId('distance');
  const epoch = byId('epoch');
  const track = byId('custom');
  const arc = byId('orbit-arc');
  const clock = byId('orbit-clock');
  const blueLaps = byId('orbit-blue-laps');
  const goldLaps = byId('orbit-gold-laps');
  const halfway = byId('orbit-halfway');
  const halfwayLabel = byId('orbit-halfway-label');
  const startLabel = byId('orbit-start-label');
  const result = section.querySelector('.orbit-result');

  const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 3 });
  const laps = value => `${number.format(value)} ${value === 1 ? 'lap' : 'laps'}`;

  function update() {
    const year = epoch.valueAsNumber;
    const radius = distance.valueAsNumber;
    const total = year / radius ** 1.5;
    const orbitRadius = Number(track.getAttribute('r'));
    const start = 200 + orbitRadius;
    const opposite = 200 - orbitRadius;
    arc.setAttribute('d', `M${start} 190 A${orbitRadius} ${orbitRadius} 0 1 0 ${opposite} 190 A${orbitRadius} ${orbitRadius} 0 1 0 ${start} 190`);
    arc.setAttribute('stroke-dasharray', `${total % 1} 1`);
    halfway.setAttribute('d', `M${opposite - 4} 190H${opposite + 4}`);
    halfwayLabel.setAttribute('x', opposite);
    startLabel.setAttribute('x', start);
    clock.textContent = `T + ${number.format(year)} ${year === 1 ? 'year' : 'years'}`;
    blueLaps.textContent = laps(year);
    goldLaps.textContent = laps(total);

    const solved = year === 4 && radius === 4;
    if (solved !== section.hasAttribute('data-solved')) {
      section.toggleAttribute('data-solved', solved);
      byId('orbit-state').textContent = solved ? 'Half lap found' : 'Face-on model';
    }
    const message = solved ? 'Half a lap. At 4 AU, gold takes eight Earth years to go all the way around.' : '';
    if (result.textContent !== message) result.textContent = message;
  }

  // The simulator updates the track on every scrub, playback frame, reset and share restore.
  new MutationObserver(update).observe(track, { attributeFilter: ['r'] });
  update();
})();
