(() => {
  const atlas = document.getElementById('atlas');
  const link = document.getElementById('lab-link');
  if (!atlas || !link) return;
  const moons = ['resonance,0', 'Try Jupiter’s Moon Clock'];
  const routes = {
    '#earth': ['daylight,70,23.4', 'Find the midnight Sun'],
    '#mars': ['signal,225,0', 'Send a signal to Mars'],
    '#moon': ['phases,25', 'Compare the quarter Moons'],
    '#jupiter': moons, '#io': moons, '#europa': moons, '#ganymede': moons
  };
  function update() {
    const route = routes[atlas.hash];
    link.hidden = !route;
    if (route) {
      link.href = 'lab.html?run=' + route[0] + '#' + route[0].split(',')[0];
      link.querySelector('span').textContent = route[1];
    } else {
      link.removeAttribute('href');
      link.querySelector('span').textContent = '';
    }
  }
  atlas.addEventListener('flight-target', update);
  update();
})();