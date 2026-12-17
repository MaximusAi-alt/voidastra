(() => {
  const atlas = document.getElementById('atlas');
  const link = document.getElementById('lab-link');
  if (!atlas || !link) return;
  const moons = ['resonance,50', 'Trace the rhythm of Jupiter’s moons'];
  const routes = {
    '#earth': ['daylight,70,23.4', 'Find the midnight Sun'],
    '#mars': ['signal,225,0', 'Send a signal to Mars'],
    '#moon': ['phases,25', 'Explore the phases of the Moon'],
    '#jupiter': moons, '#io': moons, '#europa': moons, '#ganymede': moons
  };
  function update() {
    const route = routes[atlas.hash];
    link.hidden = !route;
    if (route) {
      link.href = 'lab.html?run=' + route[0] + '#' + route[0].split(',')[0];
      link.textContent = route[1] + ' ↗';
    } else {
      link.removeAttribute('href');
      link.textContent = '';
    }
  }
  new MutationObserver(update).observe(atlas, {attributes:true, attributeFilter:['href']});
  update();
})();