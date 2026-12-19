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
    if (restoreFocus) button.focus({preventScroll: true});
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
    button.addEventListener('click', () => {
      if (dialog.open) return;
      for (const link of links) {
        if (link.hash === '#' + scene.id) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
      opener = button;
      button.setAttribute('aria-expanded', 'true');
      dialog.showModal();
    });
  });

  closeButton.addEventListener('click', () => dismiss(true));
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss(true);
  });
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const hash = link.hash;
      const scene = document.getElementById(hash.slice(1));
      dismiss(false);
      // The anchor owns the history entry and scroll. Move focus after its default action.
      requestAnimationFrame(() => {
        if (location.hash === hash && !dialog.open) scene.focus({preventScroll: true});
      });
    });
  }
  for (const event of ['popstate', 'hashchange', 'pagehide']) {
    window.addEventListener(event, () => dismiss(false));
  }
})();
