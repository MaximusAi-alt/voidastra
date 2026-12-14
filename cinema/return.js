'use strict';
(() => {
  const card = document.querySelector('.scene-card');
  if (!card) return;
  const slot = document.querySelector(card.dataset.slot);
  const scene = card.hash.slice(1);
  const chapter = {cliffs:1,crab:2,andromeda:3}[scene];
  if (!slot || !chapter) return;
  const film = /^\?from=first-light&tick=(\d{2,3})&mute=([01])$/.exec(location.search);
  const fromGuide = location.search === '?from=first-light';
  const saved = !location.search && history.state?.firstLight === scene;
  const closing = location.search === '?from=encore' || (saved && history.state.closingFilm === true);
  const reading = location.search === '?from=reader' || (saved && history.state.fromReader === true);
  if (!reading && !fromGuide && !film && !saved && !closing) return;
  const tick = film ? Number(film[1]) : saved ? history.state.filmTick : null;
  const muted = film ? film[2] === '1' : saved && history.state.filmMuted === true;
  const valid = Number.isInteger(tick) && Math.floor(tick/80) === chapter;
  if (film && !valid) return;
  if (!saved) {
    const url = new URL(location.href);
    url.search = '';
    // Preserve the science URL and its selected wavelength when sharing.
    try { history.replaceState({...history.state, firstLight:scene, closingFilm:closing, fromReader:reading, filmTick:tick, filmMuted:muted}, '', url.href); }
    catch { /* A static file can forbid editing the URL. */ }
  }
  slot.id = 'scene-return';
  if (reading) {
    slot.href='read-film.html#'+scene;
    slot.textContent='‹ Read';
    slot.setAttribute('aria-label','Read · Return to the '+card.querySelector('strong').textContent+' passage in First Light');
  } else if (closing) {
    slot.href='index.html#next-'+scene;
    slot.textContent='‹ Cinema';
    slot.setAttribute('aria-label','Cinema · Return to the First Light observations');
  } else if (valid) {
    const clock = '0:'+String(Math.floor(tick/10)).padStart(2,'0');
    slot.href = 'index.html#film='+tick+'&mute='+(muted?1:0);
    slot.textContent = '‹ Film';
    const stamp = document.createElement('time');
    stamp.dateTime='PT'+(tick/10)+'S';
    stamp.textContent=clock;
    slot.append(stamp);
    slot.setAttribute('aria-label','Film · Return to First Light paused at '+(tick/10)+' seconds');
  } else {
    slot.href = card.href;
    slot.textContent = '‹ Scene';
    slot.setAttribute('aria-label', 'Scene · Return to First Light, '+card.querySelector('strong').textContent);
  }
})();
