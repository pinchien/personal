/*
 * Angel Chien V5
 * Phase 1 - Cinematic Hero Controller
 *
 * Requires:
 * - v5-lifecycle.js
 * - v5-hero.css
 *
 * This module does not modify existing V4 content.
 */

(() => {
  'use strict';

  function initializeHero(hero) {
    // Only activate on the V4 homepage Hero.
    if (!hero.closest('#app')) return;

    // Respect reduced-motion preferences.
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    if (reducedMotion) return;

    // Activate the CSS animation.
    document.body.classList.add('v5-hero-active');
  }

  function registerHero() {
    if (!window.V5Lifecycle) {
      console.warn('V5 Lifecycle Manager is not available.');
      return;
    }

    window.V5Lifecycle.register(
      'cinematic-hero',
      '#app .hero',
      initializeHero
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerHero, {
      once: true
    });
  } else {
    registerHero();
  }
})();
