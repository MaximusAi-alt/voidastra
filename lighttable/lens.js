/* A contained image lens. Coordinates are the visible centre in image space. */
(function () {
  'use strict';
  window.voidLens = function (viewport, img, onChange, source = img) {
    var z = 1, x = .5, y = .5, points = new Map(), gesture = null, lastTap = 0, tapped = null, multi = false;
    var dead = false, ro;
    function geometry() {
      var w = viewport.clientWidth, h = viewport.clientHeight;
      var base = Math.min(w / source.naturalWidth, h / source.naturalHeight);
      return { w: w, h: h, base: base, iw: source.naturalWidth * base, ih: source.naturalHeight * base };
    }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function maxZoom(g) { return Math.min(16, Math.max(8, 1 / g.base)); }
    function render() {
      if (dead) return;
      var g = geometry();
      if (!g.w || !g.h || !g.base) return;
      z = clamp(z, 1, maxZoom(g));
      var sw = g.iw * z, sh = g.ih * z;
      x = sw <= g.w ? .5 : clamp(x, g.w / (2 * sw), 1 - g.w / (2 * sw));
      y = sh <= g.h ? .5 : clamp(y, g.h / (2 * sh), 1 - g.h / (2 * sh));
      img.style.width = g.iw + 'px';
      img.style.height = g.ih + 'px';
      img.style.transform = 'translate(' + (g.w / 2 - x * sw) + 'px,' + (g.h / 2 - y * sh) + 'px) scale(' + z + ')';
      if (onChange) onChange(get());
    }
    function get() { var g = geometry(); return { z: z, x: x, y: y, max: g.base ? maxZoom(g) : 8 }; }
    function set(nz, nx, ny) {
      z = Number.isFinite(nz) ? nz : z;
      x = Number.isFinite(nx) ? nx : .5;
      y = Number.isFinite(ny) ? ny : .5;
      render();
    }
    function point(e) { var r = viewport.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function baseline() {
      var a = Array.from(points.values()), g = geometry();
      if (!a.length || !g.base) { gesture = null; return; }
      var m = a.length > 1 ? { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 } : a[0];
      gesture = { z: z, x: x, y: y, mid: m, distance: a.length > 1 ? Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y) : 0, iw: g.iw, ih: g.ih, w: g.w, h: g.h };
    }
    function down(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (points.size >= 2) return;
      if (!points.size) multi = false;
      else { multi = true; lastTap = 0; }
      points.set(e.pointerId, point(e));
      viewport.setPointerCapture(e.pointerId);
      baseline();
    }
    function move(e) {
      if (!points.has(e.pointerId) || !gesture) return;
      points.set(e.pointerId, point(e));
      var a = Array.from(points.values()), m = a.length > 1 ? { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2 } : a[0];
      var ratio = a.length > 1 && gesture.distance ? Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y) / gesture.distance : 1;
      var g = geometry(), nz = clamp(gesture.z * ratio, 1, maxZoom(g));
      // Keep the image point under the original midpoint under the new midpoint.
      x = gesture.x + (gesture.mid.x - gesture.w / 2) / (gesture.iw * gesture.z) - (m.x - g.w / 2) / (g.iw * nz);
      y = gesture.y + (gesture.mid.y - gesture.h / 2) / (gesture.ih * gesture.z) - (m.y - g.h / 2) / (g.ih * nz);
      z = nz; render();
    }
    function up(e) {
      if (!points.has(e.pointerId)) return;
      var p = point(e), tap = !multi && points.size === 1 && gesture && Math.hypot(p.x - gesture.mid.x, p.y - gesture.mid.y) < 12;
      points.delete(e.pointerId);
      if (e.type === 'pointerup' && tap && e.pointerType !== 'mouse') {
        var now = Date.now();
        if (now - lastTap < 350 && tapped && Math.hypot(tapped.x-p.x,tapped.y-p.y)<32) { zoomAt(z > 1 ? 1 / z : 2, p); lastTap = 0; }
        else { lastTap = now; tapped = p; }
      } else if (!tap) lastTap = 0;
      baseline();
    }
    function zoomAt(factor, p) {
      var g = geometry(), nz = clamp(z * factor, 1, maxZoom(g));
      x += (p.x - g.w / 2) / g.iw * (1 / z - 1 / nz);
      y += (p.y - g.h / 2) / g.ih * (1 / z - 1 / nz);
      z = nz; render();
    }
    function key(e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var g = geometry(), handled = true;
      if (e.key === '+' || e.key === '=') zoomAt(1.5, { x: g.w / 2, y: g.h / 2 });
      else if (e.key === '-' || e.key === '_') zoomAt(1 / 1.5, { x: g.w / 2, y: g.h / 2 });
      else if (e.key === 'Home') set(1, .5, .5);
      else if (e.key === 'ArrowLeft') { x -= g.w / (g.iw * z) * .1; render(); }
      else if (e.key === 'ArrowRight') { x += g.w / (g.iw * z) * .1; render(); }
      else if (e.key === 'ArrowUp') { y -= g.h / (g.ih * z) * .1; render(); }
      else if (e.key === 'ArrowDown') { y += g.h / (g.ih * z) * .1; render(); }
      else handled = false;
      if (handled) e.preventDefault();
    }
    var listeners = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['lostpointercapture', up], ['keydown', key]];
    listeners.forEach(function (l) { viewport.addEventListener(l[0], l[1]); });
    if (window.ResizeObserver) { ro = new ResizeObserver(render); ro.observe(viewport); }
    else window.addEventListener('resize', render);
    render();
    return {
      set: set,
      replace: function (next) {
        if (dead) return;
        img.replaceWith(next);
        img = next;
        render();
      },
      zoom: function (factor) { var g = geometry(); if (Number.isFinite(factor) && factor > 0) zoomAt(factor, { x: g.w / 2, y: g.h / 2 }); },
      reset: function () { set(1, .5, .5); },
      get: get,
      destroy: function () {
        dead = true;
        listeners.forEach(function (l) { viewport.removeEventListener(l[0], l[1]); });
        if (ro) ro.disconnect(); else window.removeEventListener('resize', render);
        points.forEach(function (_, id) { if (viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id); });
        points.clear();
      }
    };
  };
}());
