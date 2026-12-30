'use strict';
(() => {
  const get = id => document.getElementById('lens-' + id);
  const dialog = document.getElementById('lens');
  if (!dialog?.showModal || !window.PointerEvent) return;

  // Fractional positions in the existing source image, independent of the hero crop.
  const aims = {
    earthrise: [.568, .517, .31, 'Find Earth', 'Follow the curve where daylight gives way to night. Pull back to see the Moon’s horizon.'],
    carina: [.193, .32, .25, 'Find the pillar', 'Look for the small hook of dust rising from the ridge. Webb recorded this scene in infrared light.'],
    andromeda: [.50, .50, .50, 'Find the core', 'Trace the pale blue glow outwards from the bright centre. The colours represent infrared light.'],
    cosmos: [.497, .5, .25, 'Find the ring', 'Follow the thin arc around the bright centre. The light in the arc comes from a galaxy farther away.']
  };
  const field = get('field'), photo = get('image'), map = get('map');
  const box = map.querySelector('i'), full = get('fit'), detail = get('detail');
  const plus = get('in'), minus = get('out'), scale = get('scale');
  const locator = get('locator');
  const sideView = matchMedia('(min-width:1000px) and (min-height:640px) and (min-aspect-ratio:6/5)');
  const pointers = new Map();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let source, aim, mode, x, y, zoom, w, h, fitW, fitH, maximum, mapId;
  let lastTap, tap, animated;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // Keep a crop on its own Inspect entry. The centre is in source-image fractions.
  let settle, interrupted;
  function framing() {
    const scene = source.closest('.scene').id;
    return mode === 'free' ? {scene,mode,x,y,zoom} : {scene,mode};
  }
  function saveFrame() {
    clearTimeout(settle);
    settle = 0;
    if (!dialog.open) return;
    const voidFrame = framing(), scene = voidFrame.scene;
    const state = history.state;
    if (state?.voidLens !== scene) return;
    const last = state.voidFrame;
    if (last?.scene === scene && last.mode === mode &&
        (mode !== 'free' || last.x === x && last.y === y && last.zoom === zoom)) return;
    try { history.replaceState({...state,voidFrame}, ''); } catch {}
  }
  // Do not write a history update for every wheel tick or auto-repeated key.
  function settleFrame() {
    if (!settle) saveFrame();
    clearTimeout(settle);
    settle = setTimeout(saveFrame, 140);
  }
  function readFrame(id) {
    mode = 'detail';
    const saved = interrupted?.scene === id ? interrupted : history.state?.voidFrame;
    if (saved?.scene !== id) return;
    if (saved.mode === 'fit') mode = 'fit';
    if (saved.mode === 'free' && [saved.x,saved.y,saved.zoom].every(Number.isFinite) &&
        saved.x >= 0 && saved.x <= 1 && saved.y >= 0 && saved.y <= 1 &&
        saved.zoom > 1 && saved.zoom <= 8) {
      ({mode,x,y,zoom} = saved);
    }
  }

  // Presets reframe on the recipient's screen. Other views use millionths of
  // the source dimensions and a zoom relative to the full, uncropped image.
  const copy = get('copy'), manual = get('manual'), address = get('link'), status = get('status');
  const online = /^https?:$/.test(location.protocol);
  const unit = 1e6;
  function viewLink() {
    const url = new URL(location.origin + location.pathname);
    const scene = source.closest('.scene').id;
    const round = n => Math.round(n * unit);
    const crop = mode !== 'free' ? mode : round(zoom) <= unit ? 'fit' :
      [round(zoom),round(x),round(y)].join('.');
    url.searchParams.set('lens', scene + '.' + crop);
    url.hash = scene;
    return url.href;
  }
  function linkedFrame() {
    if (!online) return;
    const url = new URL(location.href), values = url.searchParams.getAll('lens');
    if (!values.length) return;
    // Let Back close the lens to its ordinary observation before leaving VOID.
    url.searchParams.delete('lens');
    try { history.replaceState(history.state, '', url); } catch { return; }
    if (values.length !== 1 || history.state?.voidLens) return;
    const hit = /^([a-z]{1,12})\.(fit|detail|([1-8]\d{6})\.(\d{1,7})\.(\d{1,7}))$/.exec(values[0]);
    if (!hit || !Object.hasOwn(aims,hit[1]) || url.hash !== '#' + hit[1]) return;
    const scene = hit[1];
    if (!hit[3]) return {scene,mode:hit[2]};
    const [zoom,x,y] = hit.slice(3).map(n => Number(n) / unit);
    if (zoom > 1 && zoom <= 8 && x <= 1 && y <= 1) return {scene,mode:'free',x,y,zoom};
  }
  let link = linkedFrame(), copiedTimer, copyId = 0;
  function resetCopy() {
    copyId++;
    clearTimeout(copiedTimer);
    manual.hidden = true;
    status.textContent = '';
    copy.classList.remove('copied');
    copy.querySelector('span').textContent = 'Copy';
  }
  function dismiss() { resetCopy(); copy.focus({preventScroll:true}); }
  copy.hidden = !online;
  copy.onclick = async () => {
    if (!online || !dialog.open) return;
    resetCopy();
    const ticket = copyId, url = viewLink();
    try {
      await navigator.clipboard.writeText(url);
      if (ticket !== copyId) return;
      status.textContent = 'View link copied';
      copy.classList.add('copied');
      copy.querySelector('span').textContent = 'Copied';
      copiedTimer = setTimeout(resetCopy, 2200);
    } catch {
      if (ticket !== copyId) return;
      address.value = url;
      manual.hidden = false;
      address.focus({preventScroll:true});
      address.select();
    }
  };
  get('done').onclick = dismiss;
  address.onclick = () => address.select();
  manual.addEventListener('keydown',e => {
    if (e.key === 'Escape') { e.preventDefault(); dismiss(); }
    e.stopPropagation();
  });

  function render(smooth = false) {
    const width = fitW * zoom, height = fitH * zoom;
    const halfW = Math.min(.5, w / (2 * width)), halfH = Math.min(.5, h / (2 * height));
    x = clamp(x, halfW, 1 - halfW);
    y = clamp(y, halfH, 1 - halfH);
    const left = w / 2 - width * x, top = h / 2 - height * y;
    const target = 'translate(' + left + 'px,' + top + 'px) scale(' + width / source.naturalWidth + ')';
    const before = photo.style.transform;
    animated?.cancel();
    photo.style.transform = target;
    if (smooth && before && !reduced.matches && photo.animate) {
      animated = photo.animate([{transform:before},{transform:target}], {duration:370,easing:'cubic-bezier(.2,.7,.25,1)'});
    }
    box.style.left = (x-halfW)*100 + '%';
    box.style.top = (y-halfH)*100 + '%';
    box.style.width = halfW*200 + '%';
    box.style.height = halfH*200 + '%';
    field.classList.toggle('magnified', zoom > 1);
    map.hidden = zoom === 1 && !sideView.matches;
    locator.hidden = !sideView.matches;
    const hint = zoom === 1 ? 'Select a point to zoom in' : 'Drag the frame to explore';
    if (locator.lastElementChild.textContent !== hint) locator.lastElementChild.textContent = hint;
    full.setAttribute('aria-pressed', zoom === 1);
    detail.setAttribute('aria-pressed', mode === 'detail');
    plus.disabled = zoom >= maximum;
    minus.disabled = zoom <= 1;
    const label = zoom.toFixed(1) + '×';
    if (scale.value !== label) scale.value = label;
  }
  function preset(key, smooth = true) {
    mode = key;
    [x, y] = key === 'detail' ? aim : [.5,.5];
    zoom = key === 'detail' ? clamp(Math.min(w,h) / (fitW * aim[2]), 1, maximum) : 1;
    render(smooth);
  }
  function layout() {
    if (!dialog.open) return;
    const host = sideView.matches ? locator : field;
    if (map.parentElement !== host) host.prepend(map);
    get('gesture').textContent = matchMedia('(pointer:fine)').matches ? 'Scroll' : 'Pinch';
    w = field.clientWidth;
    h = field.clientHeight;
    if (!w || !h) return;
    const fit = Math.min(w/source.naturalWidth, h/source.naturalHeight);
    fitW = fit*source.naturalWidth;
    fitH = fit*source.naturalHeight;
    maximum = clamp(1.6/fit, 2, 8);
    if (mode === 'free') { zoom = Math.min(zoom,maximum); render(); }
    else preset(mode,false);
  }
  function move(factor, fromX=0, fromY=0, toX=fromX, toY=fromY, smooth=false) {
    const next = clamp(zoom*factor,1,maximum);
    x += (fromX/zoom - toX/next) / fitW;
    y += (fromY/zoom - toY/next) / fitH;
    zoom = next;
    mode = zoom === 1 ? 'fit' : 'free';
    render(smooth);
  }
  function open(scene, push, frame = null) {
    if (dialog.open || scene.hidden) return;
    source = scene.querySelector('.plate');
    if (!source.naturalWidth) return;
    document.dispatchEvent(new Event('lensopen'));
    aim = aims[scene.id];
    dialog.style.setProperty('--accent',getComputedStyle(scene).getPropertyValue('--accent'));
    get('title').textContent = scene.querySelector('h1,h2').textContent;
    get('source').textContent = scene.querySelector('.record span').textContent;
    get('note').textContent = aim[4];
    detail.textContent = aim[3];
    photo.src = map.querySelector('img').src = source.currentSrc || source.src;
    photo.alt = source.alt;
    photo.style.width = source.naturalWidth + 'px';
    photo.style.transform = '';
    if (push) {
      interrupted = null;
      history.pushState({...history.state,voidLens:scene.id,voidFrame:frame}, '');
      readFrame(scene.id);
    } else readFrame(scene.id);
    dialog.showModal();
    dialog.scrollTop = 0;
    layout();
    if (interrupted) {
      interrupted = null;
      saveFrame();
    }
  }
  function close() {
    if (!dialog.open) return;
    // Back can arrive mid-gesture, after the history entry has already changed.
    if (settle || pointers.size || mapId != null) interrupted = framing();
    clearTimeout(settle);
    settle = 0;
    pointers.clear();
    tap = lastTap = mapId = null;
    resetCopy();
    animated?.cancel();
    dialog.close();
    const scene = source.closest('.scene');
    const trigger = scene.querySelector('.inspect');
    trigger.focus({preventScroll:true});
    // Some browsers reset focus to the body after a same-fragment history traversal.
    requestAnimationFrame(() => {
      if (!dialog.open && !scene.hidden && document.activeElement === document.body)
        trigger.focus({preventScroll:true});
    });
  }
  function exit() {
    if (settle) saveFrame();
    if (history.state?.voidLens) history.back();
    else close();
  }
  function restore() {
    const scene = document.getElementById(history.state?.voidLens);
    if (scene?.classList.contains('scene') && !scene.hidden) open(scene,false);
    else close();
  }
  addEventListener('popstate',restore);
  document.addEventListener('scenechange',() => { link = null; restore(); });
  dialog.oncancel = e => { e.preventDefault(); manual.hidden ? exit() : dismiss(); };
  get('close').onclick = exit;
  for (const scene of document.querySelectorAll('.scene')) {
    const trigger = scene.querySelector('.inspect'), plate = scene.querySelector('.plate');
    trigger.setAttribute('aria-label','Inspect ' + scene.querySelector('h1,h2').textContent);
    const ready = () => {
      trigger.hidden = !plate.naturalWidth;
      if (trigger.hidden || scene.hidden) return;
      if (history.state?.voidLens === scene.id) restore();
      else if (link?.scene === scene.id && location.hash === '#' + scene.id) {
        const frame = link;
        link = null;
        open(scene,true,frame);
      }
    };
    plate.addEventListener('load',ready);
    plate.addEventListener('error',ready);
    trigger.onclick = () => open(scene,true);
    // Only a stationary tap on bare photography opens the viewer. Keep swipes,
    // links, text selection and native page zoom independent.
    let down;
    scene.addEventListener('pointerdown',e=>{
      down = e.isPrimary && e.button === 0 && e.target === scene ? [e.clientX,e.clientY] : null;
    });
    scene.addEventListener('pointermove',e=>{
      if (down && Math.hypot(e.clientX-down[0],e.clientY-down[1])>8) down = null;
    });
    scene.addEventListener('pointercancel',()=>{down=null});
    scene.addEventListener('click',e=>{
      if (down && e.target === scene && Math.hypot(e.clientX-down[0],e.clientY-down[1])<=8) open(scene,true);
      down = null;
    });
    ready();
  }
  if (window.ResizeObserver) new ResizeObserver(layout).observe(field);
  else addEventListener('resize',layout);
  full.onclick = () => preset('fit');
  detail.onclick = () => preset('detail');
  plus.onclick = () => move(1.4,0,0,0,0,true);
  minus.onclick = () => move(1/1.4,0,0,0,0,true);
  for (const button of [full,detail,plus,minus]) button.addEventListener('click',saveFrame);
  addEventListener('pagehide', () => { if (settle) saveFrame(); });
  dialog.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    switch(e.key) {
      case '=': case '+': move(1.25); break;
      case '-': move(.8); break;
      case 'Home': preset('fit'); break;
      case 'ArrowRight': move(1,54,0,0,0); break;
      case 'ArrowLeft': move(1,-54,0,0,0); break;
      case 'ArrowUp': move(1,0,-54,0,0); break;
      case 'ArrowDown': move(1,0,54,0,0); break;
      default: return;
    }
    if (e.repeat) settleFrame();
    else saveFrame();
    e.preventDefault();
    e.stopPropagation();
  });
  function point(e) {
    const r = field.getBoundingClientRect();
    return [e.clientX - r.left - w/2, e.clientY - r.top - h/2];
  }
  function navigate(e) {
    const r = map.getBoundingClientRect();
    x = (e.clientX-r.left) / r.width;
    y = (e.clientY-r.top) / r.height;
    mode = 'free';
    render();
  }
  map.onpointerdown = e => {
    if (e.button !== 0 || pointers.size || mapId != null) return;
    e.stopPropagation();
    map.setPointerCapture(e.pointerId);
    mapId = e.pointerId;
    if (zoom === 1) zoom = Math.min(2.5,maximum);
    navigate(e);
  };
  map.onpointermove = e => {
    if (mapId === e.pointerId) navigate(e);
  };
  map.onpointerup = map.onpointercancel = map.onlostpointercapture = e => {
    if (mapId === e.pointerId) { mapId = null; saveFrame(); }
  };
  function gesture() {
    const [a,b] = pointers.values();
    if (!b) return [a[0],a[1],1];
    return [(a[0]+b[0])/2, (a[1]+b[1])/2, Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))];
  }
  field.onpointerdown = e => {
    if (e.button !== 0 || pointers.size >= 2 || mapId != null) return;
    field.setPointerCapture(e.pointerId);
    const p = point(e);
    pointers.set(e.pointerId,p);
    tap = pointers.size === 1 ? p : null;
  };
  field.onpointermove = e => {
    if (!pointers.has(e.pointerId)) return;
    const [a,b,d] = gesture(), p = point(e);
    pointers.set(e.pointerId,p);
    if (tap && Math.hypot(p[0]-tap[0],p[1]-tap[1])>5) tap = null;
    const [c,f,s] = gesture();
    if (a!==c || b!==f || d!==s) move(s/d,a,b,c,f);
  };
  field.onpointerup = field.onpointercancel = field.onlostpointercapture = e => {
    if (mapId === e.pointerId) mapId = null;
    if (!pointers.delete(e.pointerId)) return;
    if (tap && e.type === 'pointerup') {
      const [a,b] = tap, t = performance.now();
      if (lastTap && t-lastTap.t<350 && Math.hypot(a-lastTap.a,b-lastTap.b)<28) {
        if (zoom > 1) preset('fit');
        else move(2.5,a,b,0,0,true);
        lastTap = null;
      } else lastTap = {a,b,t};
    }
    tap = null;
    if (!pointers.size) saveFrame();
  };
  field.addEventListener('wheel',e=>{
    if(e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    move(Math.exp(-clamp(e.deltaY,-150,150)*.0028), ...point(e));
    settleFrame();
  },{passive:false});
})();
