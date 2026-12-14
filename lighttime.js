'use strict';
(() => {
 const steps=[...document.querySelectorAll('.steps a')];
 const q=s=>document.querySelector(s);
 function show(){
   const current=steps.find(a=>a.hash===location.hash) || (location.hash==='#read'?null:location.hash==='#expansion'||location.hash==='#method'?steps[2]:steps[0]);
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

})();
