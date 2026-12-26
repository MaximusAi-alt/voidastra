'use strict';
(() => {
 const steps=[...document.querySelectorAll('.steps a')];
 const q=s=>document.querySelector(s);
 function show(){
   const current=steps.find(a=>a.hash===location.hash) || (location.hash==='#read'?null:location.hash==='#expansion'||location.hash==='#redshift'||location.hash==='#method'?steps[2]:steps[0]);
   for(const a of steps) {
     if(a===current) a.setAttribute('aria-current','location');
     else a.removeAttribute('aria-current');
   }
   if(location.hash==='#method') q('#method').open=true;
 }
 show();
 addEventListener('hashchange',show);
 addEventListener('pageshow',show);
 q('.steps').addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
   const i=steps.indexOf(e.target);
   const j={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
   if(i<0||j===undefined)return;
   e.preventDefault();steps[j].click();steps[j].focus({preventScroll:true});
 });
 q('.andromeda .visit').hash='split=100&zoom=2';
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


 const dial=q('#shift'),line=q('.waves .long'),readout=q('.dial output');
 const presets=[...document.querySelectorAll('.presets button')];
 const measured=5.1043;
 function draw(){
   const n=dial.valueAsNumber;
   const z=n*measured/100;
   const ratio=1+z,places=n===100?4:2;
   const spacing=ratio.toFixed(places)+'×';
   const label='z = '+z.toFixed(places);
   // The upper path repeats every 20 units. Treat each lower half-wave as 10 (1 + z).
   const half=10*ratio;
   line.setAttribute('d','M0 80q'+half/2+' -27 '+half+' 0'+('t'+half+' 0').repeat(Math.ceil(300/half)-1));
   readout.value=spacing;
   q('label[for="shift"] b').textContent=label;
   dial.setAttribute('aria-valuetext',label+', wavelength ratio '+spacing);
   q('#wave-desc').textContent='The upper wave repeats every 20 units. The lower wave repeats every '+(2*half).toFixed(3)+' units on the same scale. Colour is illustrative.';
   q('#why-shift').textContent=n===100?'COSMOS-Web Ring · Measured redshift of the background galaxy.':n===0?'No redshift. The crests line up because the wavelengths are equal.':'Example only. The wavelength ratio is one plus the model redshift.';
   presets.forEach((button,i)=>button.setAttribute('aria-pressed',String(n===100*i)));
 }
 dial.addEventListener('input',draw);
 presets.forEach((button,i)=>button.addEventListener('click',()=>{dial.value=i*100;draw()}));
 draw();
 q('.experiment').hidden=false;
 window.addEventListener('pageshow',draw);
})();
