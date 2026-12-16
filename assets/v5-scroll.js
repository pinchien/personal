/*
 * Angel Chien V5
 * Phase 1 - Scroll Reveal Controller
 *
 * Dependencies:
 * - v5-lifecycle.js
 * - v5-scroll.css
 *
 * Does not modify existing V4 content.
 */

(() => {
  'use strict';

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const element = entry.target;

        element.classList.add('v5-reveal-visible');

        // Animate only once per element
        observer.unobserve(element);
      });
    },
    {
      threshold: 0.12,
      rootMargin: '0px 0px -30px 0px'
    }
  );

  function initializeReveal(element) {
    // Keep content visible when reduced motion is enabled
    if (reducedMotion.matches) return;

    // Avoid animating elements inside the Hero
    if (element.closest('.hero')) return;

    // Avoid repeated initialization
    if (element.classList.contains('v5-reveal-ready')) return;

    element.classList.add('v5-reveal-ready');

    observer.observe(element);
  }

  function registerReveal() {
    if (!window.V5Lifecycle) {
      console.warn('V5 Lifecycle Manager is not available.');
      return;
    }

    window.V5Lifecycle.register(
      'scroll-reveal',
      '#app .section h2, #app .section .card, #app .section .pillar',
      initializeReveal
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerReveal, {
      once: true
    });
  } else {
    registerReveal();
  }
})();
