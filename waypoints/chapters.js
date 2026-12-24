(() => {
  'use strict';

  if (!window.HTMLDialogElement?.prototype.showModal) return;

  const panel = document.getElementById('vista-chapter-links');
  const root = document.getElementById('vistas');
  const counters = [...root.querySelectorAll('a.ds-count')];
  const links = [...panel.querySelectorAll('.wp-list a')];
  const closeButton = panel.querySelector('.wp-close');
  const dialog = document.createElement('dialog');
  dialog.id = 'vista-chapters';
  dialog.setAttribute('aria-labelledby', 'vista-chapters-title');
  panel.before(dialog);
  dialog.append(panel);
  closeButton.hidden = false;

  let opener = null;

  function dismiss(restoreFocus) {
    if (!opener) return;
    const button = opener;
    opener = null;
    button.setAttribute('aria-expanded', 'false');
    dialog.close();
    if (restoreFocus) {
      button.focus({preventScroll:true});
      // Chromium may focus the fragment after popstate, overriding the opener.
      const scene = button.closest('.ds-scene');
      requestAnimationFrame(() => {
        if (!dialog.open && (document.activeElement === scene || document.activeElement === document.body)) {
          button.focus({preventScroll:true});
        }
      });
    }
  }

  let closing = false;
  const triggers = new Map();

  function present(id) {
    const button = triggers.get(id);
    if (!button || dialog.open) return;
    for (const link of links) {
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    opener = button;
    button.setAttribute('aria-expanded', 'true');
    dialog.showModal();
    // Keep the selected chapter visible without moving the page behind it.
    const item = links.find(link => link.hash === '#' + id);
    if (item) {
      const list = panel.querySelector('.wp-list');
      const box = item.getBoundingClientRect();
      list.scrollTop += box.top - list.getBoundingClientRect().top - Math.max(0,(list.clientHeight - box.height) / 2);
    }
  }

  function closeMenu() {
    if (closing || !dialog.open) return;
    if (history.state?.voidChapters) {
      closing = true;
      history.back();
    } else dismiss(true);
  }

  function restoreMenu() {
    closing = false;
    const id = history.state?.voidChapters;
    if (triggers.has(id)) present(id);
    else dismiss(true);
  }

  counters.forEach(counter => {
    const scene = counter.closest('.ds-scene');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = counter.className;
    button.setAttribute('aria-label', counter.getAttribute('aria-label'));
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', dialog.id);
    button.setAttribute('aria-expanded', 'false');
    button.append(...counter.childNodes);
    counter.replaceWith(button);
    triggers.set(scene.id, button);
    button.addEventListener('click', () => {
      if (dialog.open || closing) return;
      // A temporary entry keeps Back in this scene, even after free scrolling.
      try { history.pushState({...history.state, voidChapters: scene.id}, ''); }
      catch { /* Native dialog controls still work when history is restricted. */ }
      present(scene.id);
    });
  });

  closeButton.addEventListener('click', closeMenu);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeMenu();
  });
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (closing) { event.preventDefault(); return; }
      const scene = document.getElementById(link.hash.slice(1));
      if (!scene) return;
      if (history.state?.voidChapters) {
        if (link.hash === '#' + history.state.voidChapters) {
          event.preventDefault();
          closeMenu();
          return;
        }
        // Turn the menu entry into the chosen chapter. Back now goes directly
        // to the opening position, with no intervening menu or extra click.
        try {
          history.replaceState(null, '', link.hash);
          event.preventDefault();
          dismiss(false);
          scene.scrollIntoView({block:'start', behavior:'instant'});
          scene.focus({preventScroll:true});
          return;
        } catch { /* Let the ordinary fragment link take over. */ }
      }
      dismiss(false);
      requestAnimationFrame(() => {
        if (location.hash === link.hash && !dialog.open) scene.focus({preventScroll:true});
      });
    });
  }
  window.addEventListener('popstate', restoreMenu);
  window.addEventListener('pageshow', restoreMenu);
  window.addEventListener('pagehide', () => dismiss(false));
})();
