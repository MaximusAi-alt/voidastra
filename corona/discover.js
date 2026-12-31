'use strict';

for (const link of document.querySelectorAll('.discover-opening a[href^="discover.html#"]')) {
  link.addEventListener('click', event => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    // A filtered section may be hidden when native fragment navigation first runs.
    // Discover restores its filters on hashchange before this focus and scroll.
    const destination = document.getElementById(link.hash.slice(1));
    const visit = () => {
      // Do not pull focus away if a keyboard visitor has already entered the section.
      if (destination !== document.activeElement && destination.contains(document.activeElement)) return;
      destination.tabIndex = -1;
      destination.focus({preventScroll: true});
      destination.scrollIntoView();
    };
    if (location.hash === link.hash) visit();
    else window.addEventListener('hashchange', visit, {once: true});
  });
}
