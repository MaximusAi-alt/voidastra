// A history-driven Escape can leave focus on the body in Chromium.
(() => {
  const record = document.getElementById('record');
  const trigger = document.getElementById('explore');
  if (!record || !trigger) return;
  record.addEventListener('close', () => {
    if (document.activeElement === document.body && !document.querySelector('dialog[open]')) {
      trigger.focus({preventScroll:true});
    }
  });
})();
