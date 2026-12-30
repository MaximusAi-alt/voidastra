"use strict";

const sceneList = [...document.querySelectorAll(".scene")];
const stops = [...document.querySelectorAll("[data-stop]")];
const viewer = document.querySelector(".viewer");
const windowFrame = document.querySelector(".observations");
const previous = document.querySelector("#previous");
const next = document.querySelector("#next");
const progress = document.querySelector("#progress");
const announcement = document.querySelector(".announcement");
const canvas = document.querySelector(".flight");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const space = canvas.getContext("2d");
let current = 0;
let frame = 0;
let gesture;
let pending = null;
let requestId = 0;
const failedPlates = new WeakSet();
const feedback = document.createElement("p");
feedback.setAttribute("aria-hidden", "true");
feedback.className = "travel-notice";
feedback.hidden = true;
windowFrame.append(feedback);

function notice(message) {
  feedback.textContent = message;
  feedback.hidden = !message;
  if (message) announcement.textContent = message;
}
function cancelPending() {
  requestId++;
  if (pending) clearTimeout(pending.delay);
  pending = null;
  notice("");
}

function readStop() {
  const requested = location.hash === "#earth" ? "#earthrise" : location.hash;
  return Math.max(0, sceneList.findIndex(scene => "#" + scene.id === requested));
}

function transit(destination, forward) {
  cancelAnimationFrame(frame);
  canvas.style.opacity = "0";
  if (motion.matches || !space) return;

  const width = windowFrame.clientWidth;
  const height = windowFrame.clientHeight;
  const density = Math.min(devicePixelRatio, 1.6);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  space.setTransform(density, 0, 0, density, 0, 0);
  const focusX = width * (width < 760 ? .54 : .69);
  const focusY = height * .41;
  const depth = Math.max(width, height);
  const points = Array.from({length: 190}, () => ({
    x: (Math.random() - .5) * width * 2.2,
    y: (Math.random() - .5) * height * 2.2,
    z: .22 + Math.random() * 1.9,
    blue: Math.random() > .28,
    alpha: .17 + Math.random() * .75
  }));
  const plate = destination.querySelector(".plate");
  if (plate.animate) {
    plate.getAnimations().forEach(animation => animation.cancel());
    plate.animate(
      [{opacity: .38, transform: `scale(${forward ? 1.085 : 1.025})`}, {opacity: 1, transform: "scale(1)"}],
      {duration: 650, easing: "cubic-bezier(.19,.69,.29,1)"}
    );
  }
  const start = performance.now();

  function draw(now) {
    const elapsed = (now - start) / 570;
    if (elapsed >= 1 || motion.matches) {
      canvas.style.opacity = "0";
      return;
    }
    const approach = elapsed * elapsed * .83 * (forward ? 1 : -1);
    canvas.style.opacity = Math.sin(elapsed * Math.PI) * .8;
    space.clearRect(0, 0, width, height);
    for (const star of points) {
      const z = star.z - approach;
      if (z < .08) continue;
      const x = focusX + star.x / z;
      const y = focusY + star.y / z;
      if (x < -8 || x > width + 8 || y < -8 || y > height + 8) continue;
      const trail = .025 + elapsed * .06;
      const tailZ = Math.max(.08, z + (forward ? trail : -trail));
      space.beginPath();
      space.strokeStyle = star.blue ? `rgba(164,211,255,${star.alpha})` : `rgba(251,215,182,${star.alpha})`;
      space.lineWidth = Math.min(1.5, .4 + depth * .0007 / z);
      space.moveTo(focusX + star.x / tailZ, focusY + star.y / tailZ);
      space.lineTo(x, y);
      space.stroke();
    }
    frame = requestAnimationFrame(draw);
  }

  frame = requestAnimationFrame(draw);
}

function show(index, announce = false) {
  const direction = index > current;
  current = index;
  sceneList.forEach((scene, i) => {
    scene.hidden = i !== index;
    if (i === index) scene.querySelector(".plate").loading = "eager";
  });
  stops.forEach((stop, i) => {
    if (i === index) stop.setAttribute("aria-current", "step");
    else stop.removeAttribute("aria-current");
  });
  previous.setAttribute("aria-disabled", index === 0);
  next.setAttribute("aria-disabled", index === sceneList.length - 1);
  progress.textContent = String(index + 1).padStart(2, "0");
  // Follow the photograph on screen, even during a slow or failed switch.
  const fly = document.querySelector(".voyage-link");
  if (fly) {
    const scene = sceneList[index];
    const name = scene.querySelector("h1,h2").textContent;
    fly.href = "flight.html#" + scene.id;
    fly.setAttribute("aria-label", "Fly here · " + name);
    fly.title = "Select " + name + " in illustrated flight";
  }

  if (announce) {
    const title = sceneList[index].querySelector("h1,h2").textContent;
    announcement.textContent = `${title}, observation ${index + 1} of ${sceneList.length}`;
    transit(sceneList[index], direction);
  }
  document.dispatchEvent(new CustomEvent("scenechange", {detail: {index, id: sceneList[index].id}}));
}

async function requestScene(index, fromHistory = false) {
  if (index < 0 || index >= sceneList.length) return;
  cancelPending();
  if (index === current && !failedPlates.has(sceneList[index].querySelector(".plate"))) return;
  const id = requestId;
  const scene = sceneList[index];
  const plate = scene.querySelector(".plate");
  const title = scene.querySelector("h1,h2").textContent;
  const delay = setTimeout(() => {
    if (id === requestId) notice(`Loading ${title}…`);
  }, 400);
  pending = {index, delay};
  plate.loading = "eager";
  if (failedPlates.has(plate)) {
    failedPlates.delete(plate);
    plate.src = plate.src;
  }
  try {
    // A bounded wait lets visitors recover even when a connection stalls indefinitely.
    let timeout;
    try {
      await Promise.race([
        plate.decode(),
        new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error("timeout")), 12000); })
      ]);
    } finally { clearTimeout(timeout); }
    if (!plate.naturalWidth) throw new Error("image unavailable");
    if (id !== requestId) return;
    cancelPending();
    if (index !== current) {
      if (!fromHistory) history.pushState(history.state, "", "#" + scene.id);
      show(index, true);
    } else announcement.textContent = title + " loaded";
  } catch (_) {
    if (id !== requestId) return;
    cancelPending();
    failedPlates.add(plate);
    if (fromHistory) history.replaceState(history.state, "", "#" + sceneList[current].id);
    notice(`${title} could not load. Choose an observation to try again.`);
  }
}
function go(index) { requestScene(index); }

document.addEventListener("lensopen", () => {
  if (pending && readStop() !== current) history.replaceState(history.state, "", "#" + sceneList[current].id);
  cancelPending();
});
windowFrame.dataset.interactive = "";
const initial = readStop();
// A shared link opens on its own caption immediately, even on a slow connection.
show(initial);
document.documentElement.classList.remove("await-journey");
const firstPlate = sceneList[initial].querySelector(".plate");
function missingFirstPlate() {
  failedPlates.add(firstPlate);
  if (initial === current && !pending) notice("Image unavailable. Choose this observation again to retry.");
}
if (firstPlate.complete && !firstPlate.naturalWidth) missingFirstPlate();
else firstPlate.addEventListener("error", missingFirstPlate, {once:true});
document.querySelector(".arrows").hidden = false;
document.querySelector(".counts").hidden = false;
stops.forEach((stop, index) => {
  stop.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    go(index);
  });
});
previous.addEventListener("click", () => go((pending?.index ?? current) - 1));
next.addEventListener("click", () => go((pending?.index ?? current) + 1));
window.addEventListener("hashchange", () => {
  const index = readStop();
  requestScene(index, true);
});
window.addEventListener("keydown", event => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || document.querySelector("dialog:modal")) return;
  if (event.target !== document.body && !viewer.contains(event.target)) return;
  const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
  const onStop = event.target.closest?.("[data-stop]");
  if (onStop && (delta || event.key === "Home" || event.key === "End")) {
    event.preventDefault();
    const i = event.key === "Home" ? 0 : event.key === "End" ? stops.length - 1
      : Math.min(stops.length - 1, Math.max(0, stops.indexOf(onStop) + delta));
    stops[i].focus();
    go(i);
    return;
  }
  if (!delta) return;
  const focused = viewer.querySelector(":focus");
  if (focused?.closest(".scene")) (delta === 1 ? next : previous).focus();
  event.preventDefault();
  go((pending?.index ?? current) + delta);
});
windowFrame.addEventListener("pointerdown", event => {
  if (event.pointerType !== "touch" || !event.isPrimary || event.target.closest("a, button, input, select, textarea, [role=button]")) return;
  gesture = {x: event.clientX, y: event.clientY, id: event.pointerId};
});
windowFrame.addEventListener("pointerup", event => {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  gesture = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.65) go((pending?.index ?? current) + (dx < 0 ? 1 : -1));
});
windowFrame.addEventListener("pointercancel", () => { gesture = null; });
