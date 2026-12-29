// The radios, durations and timeline work independently of this enhancement.
(() => {
 const box = document.querySelector('.carrier');
 if (!box) return;
 const photo = box.querySelector('img');
 function unavailable(){
  photo.hidden = true;
  box.querySelector('.unavailable').hidden = false;
 }
 photo.addEventListener('error', unavailable, {once:true});
 if (photo.complete && !photo.naturalWidth) unavailable();

 if (location.protocol === 'file:') return;
 const rates = Array.from(box.querySelectorAll('input[name="rate"]'));
 function restore(){
  const value = new URL(location.href).searchParams.get('rate');
  const choice = rates.find(input => input.value === value);
  (choice || rates[1]).checked = true;
 }
 restore();
 window.addEventListener('pageshow', restore);
 window.addEventListener('popstate', restore);
 for (const input of rates) input.addEventListener('change', () => {
  const url = new URL(location.href);
  url.searchParams.set('rate', input.value);
  // Preserve the search and avoid adding a history entry for each arrow press.
  try { history.replaceState(history.state, '', url.href); } catch {}
 });
})();
