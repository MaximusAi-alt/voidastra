// Preserve existing film, credit and source links, including links from a different page.
(() => {
  function reveal(hash) {
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    const shelf = hash === '#notes' ? target.querySelector('details.shelf') : target.closest('details.shelf');
    if (!shelf) return;
    shelf.open = true;
    const anchor = hash === '#notes' ? shelf.querySelector('summary') : target;
    requestAnimationFrame(() => {
      if (location.hash !== hash) return;
      anchor.scrollIntoView({block:'start'});
      if (!anchor.matches('a,button,summary,[tabindex]')) anchor.tabIndex = -1;
      anchor.focus({preventScroll:true});
    });
  }
  addEventListener('hashchange', () => reveal(location.hash));
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash && !e.defaultPrevented && !e.metaKey && !e.ctrlKey) reveal(link.hash);
  });
  reveal(location.hash);
})();
