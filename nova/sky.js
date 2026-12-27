// Destinations remain regular links. Only reveal the shortcut when native focus handling is available.
(() => {
 const menu = document.querySelector('#sky-menu');
 const open = document.querySelector('#sky-open');
 if (!menu || !open || !menu.showModal) return;
 open.hidden = false;
 open.addEventListener('click', () => {
   menu.showModal();
   menu.scrollTop = 0;
 });
 menu.addEventListener('click', event => {
   if (event.target.closest('a')) menu.close();
 });
 window.addEventListener('pagehide', () => { if (menu.open) menu.close(); });
})();
