/*
 * Angel Chien V5
 * Phase 5B - Back to Top
 *
 * Preserve Insights V3 Hash routing.
 * Respect reduced-motion preferences.
 */

(() => {
  'use strict';

  function createButton(language) {
    const existing = document.getElementById('v5-back-to-top');

    if (existing) {
      existing.setAttribute(
        'aria-label',
        language === 'zh' ? '返回頂部' : 'Back to top'
      );
      return existing;
    }

    const button = document.createElement('button');
    button.id = 'v5-back-to-top';
    button.className = 'v5-back-to-top';
    button.type = 'button';
    button.textContent = '↑';

    button.setAttribute(
      'aria-label',
      language === 'zh' ? '返回頂部' : 'Back to top'
    );

    button.addEventListener('click', () => {
      const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? 'auto' : 'smooth'
      });
    });

    document.body.appendChild(button);

    return button;
  }

  function removeButton() {
    document.getElementById('v5-back-to-top')?.remove();
  }

  window.V5BackToTop = Object.freeze({
    createButton,
    removeButton
  });
})();
