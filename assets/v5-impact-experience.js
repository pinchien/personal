/*
 * Angel Chien V5
 * Phase 2 - Executive Impact Experience
 *
 * Requires:
 * - v5-lifecycle.js
 * - v5-impact-experience.css
 *
 * Preserves Phase 1 animations and original data.
 */

(() => {
  'use strict';

  const impactValues = [
    { value: 70, range: false },
    { value: 80, range: false },
    { value: 70, range: false },
    { value: 30, range: true }
  ];

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  const initialized = new WeakSet();

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      const card = entry.target;

      observer.unobserve(card);

      card.classList.add('v5-impact-active');
    });
  }, {
    threshold: 0.25
  });

  function initializeCard(card) {
    if (initialized.has(card)) return;

    const cards = Array.from(
      card.parentElement.querySelectorAll('.impact')
    );

    const index = cards.indexOf(card);

    if (index < 0 || index >= impactValues.length) return;

    const config = impactValues[index];

    card.classList.add('v5-impact-card');
    card.dataset.impact = String(index);

    const progress = document.createElement('div');
    progress.className = 'v5-impact-progress';

    if (config.range) {
      progress.classList.add('v5-impact-range');
    }

    const fill = document.createElement('div');
    fill.className = 'v5-impact-progress-fill';

    fill.style.setProperty(
      '--impact-progress',
      `${config.value}%`
    );

    progress.appendChild(fill);

    const scope = card.querySelector('.scope');

    if (scope) {
      card.insertBefore(progress, scope);
    } else {
      card.appendChild(progress);
    }

    initialized.add(card);

    if (reducedMotion.matches) {
      card.classList.add('v5-impact-active');
    } else {
      observer.observe(card);
    }
  }

  function registerImpactExperience() {
    if (!window.V5Lifecycle) {
      console.warn(
        'V5 Lifecycle Manager unavailable for Impact Experience.'
      );
      return;
    }

    window.V5Lifecycle.register(
      'impact-experience',
      '#app .impact',
      initializeCard
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      registerImpactExperience,
      { once: true }
    );
  } else {
    registerImpactExperience();
  }
})();
