'use strict';
(() => {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;

  const values = [0.4963,0.5196,0.5407,0.5579,0.5828,0.5996,0.6195,0.6242,0.6254,0.6297,0.6269,0.6266,0.6242,0.615,0.6053,0.5961,0.5817,0.5718,0.5487,0.5264,0.5011,0.4761,0.4483,0.4177,0.3828,0.3456,0.3118,0.2775,0.2546,0.2333,0.2212,0.2096,0.2037,0.203,0.2046,0.2149,0.2235,0.2334,0.2491,0.2686,0.2852,0.3069,0.3283,0.3395,0.3457,0.3487,0.3491,0.3512,0.3478,0.3445,0.3346,0.326,0.3143,0.3062,0.3034,0.2993,0.2916,0.287,0.2848,0.2793];
  const panel = document.querySelector('#hear-glow');
  const controls = panel.querySelector('.ears-controls');
  const range = panel.querySelector('input');
  const scan = panel.querySelector('[data-scan]');
  const point = panel.querySelector('[data-point]');
  const stops = [...panel.querySelectorAll('[data-index]')];
  const status = panel.querySelector('.ears-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 6;
  const end = values.length - 1;

  let audio;
  let scanBuffer;
  let current;
  let sequence = 0;
  let scanOffset = 0;
  let frame;

  function marker(index) {
    panel.style.setProperty('--ears-position', `${100 * index / end}%`);
  }

  function select(index) {
    const chosen = stops.find(button => Number(button.dataset.index) === index);
    const percent = Math.round(100 * index / end);
    range.value = index;
    range.setAttribute('aria-valuetext', chosen
      ? `${chosen.textContent}, ${percent}% across`
      : `${percent}% across the strip`);
    for (const button of stops) button.setAttribute('aria-pressed', String(button === chosen));
    marker(index);
  }

  function makeBuffer(seconds, getBrightness) {
    const sampleRate = audio.sampleRate;
    const buffer = audio.createBuffer(1, Math.round(sampleRate * seconds), sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / sampleRate;
      const envelope = Math.max(0, Math.min(1, t / 0.03, (seconds - t) / 0.06));
      const phase = 2 * Math.PI * 294 * t;
      const tone = (Math.sin(phase) + 0.12 * Math.sin(2 * phase)) / 1.12;
      samples[i] = tone * envelope * 0.19 * getBrightness(t / seconds);
    }
    return buffer;
  }

  function brightnessAt(fraction) {
    const pos = Math.min(end, fraction * end);
    const index = Math.floor(pos);
    const next = values[Math.min(index + 1, end)];
    return values[index] + (next - values[index]) * (pos - index);
  }

  function stop({keepPosition = false, announcement = ''} = {}) {
    sequence++;
    cancelAnimationFrame(frame);
    if (current) {
      const {source, level, kind, start, offset} = current;
      const now = audio.currentTime;
      if (keepPosition && kind === 'scan') scanOffset = Math.min(duration - 0.001, offset + now - start);
      source.onended = null;
      level.gain.cancelScheduledValues(now);
      level.gain.setTargetAtTime(0, now, 0.006);
      source.stop(now + 0.025);
      current = undefined;
    }
    if (!keepPosition) scanOffset = 0;
    scan.textContent = scanOffset > 0 ? 'Resume scan' : 'Play scan';
    point.textContent = 'Hear point';
    marker(scanOffset > 0 ? scanOffset * end / duration : Number(range.value));
    if (announcement) status.textContent = announcement;
  }

  function animate() {
    if (current?.kind !== 'scan' || reduced.matches) return;
    const fraction = (current.offset + audio.currentTime - current.start) / duration;
    marker(Math.min(end, fraction * end));
    frame = requestAnimationFrame(animate);
  }

  async function play(kind) {
    const offset = kind === 'scan' ? scanOffset : 0;
    stop();
    const token = sequence;
    try {
      if (!audio) {
        audio = new AudioEngine();
        audio.addEventListener('statechange', () => {
          if (current && audio.state !== 'running') stop({announcement: 'Sound stopped.'});
        });
      }
      if (audio.state !== 'running') await audio.resume();
      if (token !== sequence || document.hidden) return;
      const source = audio.createBufferSource();
      if (kind === 'scan') scanBuffer ||= makeBuffer(duration, brightnessAt);
      source.buffer = kind === 'scan' ? scanBuffer : makeBuffer(0.65, () => values[Number(range.value)]);
      const level = audio.createGain();
      const start = audio.currentTime;
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(1, start + 0.02);
      source.connect(level).connect(audio.destination);
      current = {source, level, kind, start, offset};
      source.onended = () => {
        if (current?.source !== source) return;
        current = undefined;
        stop({announcement: kind === 'scan' ? 'Scan complete.' : 'Point complete.'});
      };
      source.start(0, offset);
      if (kind === 'scan') {
        scan.textContent = 'Pause scan';
        status.textContent = 'Scanning from left to right.';
        animate();
      } else {
        point.textContent = 'Stop point';
        status.textContent = `Playing ${range.getAttribute('aria-valuetext')}.`;
      }
    } catch {
      stop({announcement: 'Sound is unavailable. The three readings above describe the same strip.'});
    }
  }

  scan.addEventListener('click', () => {
    if (current?.kind === 'scan') stop({keepPosition: true, announcement: 'Scan paused.'});
    else play('scan');
  });
  point.addEventListener('click', () => {
    if (current?.kind === 'point') stop({announcement: 'Point stopped.'});
    else play('point');
  });
  range.addEventListener('input', () => {
    stop();
    select(Number(range.value));
    status.textContent = '';
  });
  for (const button of stops) {
    button.addEventListener('click', () => {
      stop();
      select(Number(button.dataset.index));
      status.textContent = `${button.textContent} selected.`;
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop({announcement: current ? 'Sound stopped.' : ''});
  });
  window.addEventListener('pagehide', () => stop());
  window.addEventListener('hashchange', () => {
    if (location.hash !== '#hear-glow') stop();
  });
  select(0);
  controls.hidden = false;
})();
