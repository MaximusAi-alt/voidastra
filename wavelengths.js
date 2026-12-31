'use strict';
// Native fragment links keep the four views usable from the offline copy without scripts.
// Allow the full survey image to stand in for an unavailable preview.
const preview = document.querySelector('.frame img.arc');
function recoverRadio() {
  const variant = preview.parentElement.querySelector('source');
  if (variant) variant.remove();
}
preview.addEventListener('error',recoverRadio,{once:true});
if (preview.complete && !preview.naturalWidth) recoverRadio();
const modes = document.querySelector('.modes');
const choices = Array.from(modes.children);
function current() {
  const selected = choices.find(a => a.hash === location.hash) || choices[0];
  for (const a of choices) {
    if (a === selected) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
current();
addEventListener('hashchange',current);
modes.addEventListener('keydown',e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
  const i = choices.indexOf(e.target);
  const next = {ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3}[e.key];
  if (i < 0 || next === undefined) return;
  e.preventDefault();
  choices[next].click();
  choices[next].focus();
});

// The static href points to a real photograph. Enhanced stories restore a closer view.
for (const link of document.querySelectorAll('a[data-view]')) link.hash = link.dataset.view;
const record = document.querySelector('dialog');
const address = document.getElementById('address');
const feedback = document.getElementById('feedback');
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="https://"]');
  if (!a || navigator.onLine !== false || !record.showModal) return;
  e.preventDefault();
  address.value = a.href;
  feedback.textContent = '';
  record.showModal();
  address.focus();
  address.select();
});
document.getElementById('copy').onclick = async () => {
  const url = address.value;
  try {
    await navigator.clipboard.writeText(url);
    if (record.open && address.value === url) feedback.textContent = 'Copied.';
  } catch {
    if (!record.open || address.value !== url) return;
    address.focus();
    address.select();
    feedback.textContent = 'Use Copy on the selected text.';
  }
};

// This control only ever compares the two Crab images. Keep a static half-split otherwise.
const divider = document.getElementById('curtain');
if (CSS.supports('selector(:has(*))') && CSS.supports('clip-path','inset(0 50% 0 0)')) {
  function reveal() {
    const n = divider.valueAsNumber;
    divider.parentElement.style.setProperty('--split', n + '%');
    divider.setAttribute('aria-valuetext', n + '% Hubble visible on the left, ' + (100-n) + '% Webb infrared on the right');
  }
  divider.addEventListener('input', reveal);
  divider.addEventListener('keydown', e => {
    if (e.key === 'Escape') { divider.value = 50; reveal(); }
  });
  document.getElementById('pair').addEventListener('click', () => { divider.value = 50; reveal(); });
  window.addEventListener('pageshow', reveal);
  const images = Array.from(document.querySelectorAll('.frame img.opt, .frame img.ir'));
  function checkPair() {
    divider.hidden = !images.every(image => image.complete && image.naturalWidth > 0);
  }
  for (const image of images) {
    image.addEventListener('load', checkPair);
    image.addEventListener('error', checkPair);
  }
  checkPair();
  reveal();
}
