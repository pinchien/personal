/*
 * Angel Chien V5
 * Phase 1 - Animated Impact Numbers
 *
 * Requires:
 * - v5-lifecycle.js
 * - v5-impact.css
 */

(() => {
  'use strict';

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  );

  const animated = new WeakSet();

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      const element = entry.target;
      observer.unobserve(element);

      if (animated.has(element)) return;
      animated.add(element);

      const original = element.textContent.trim();

      // Animate only simple percentage values
      const match = original.match(/^(\d+)%$/);

      if (!match || reducedMotion.matches) return;

      const target = Number(match[1]);
      const duration = 900;
      const start = performance.now();

      function animate(now) {
        // Stop updating if the element was removed
        if (!element.isConnected) return;

        const progress = Math.min(
          (now - start) / duration,
          1
        );

        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(target * eased);

        element.textContent = `${current}%`;

        if (progress < 1) {
          requestAnimationFrame(animate);
        } else {
          element.textContent = original;
          element.classList.add('v5-count-complete');
        }
      }

      requestAnimationFrame(animate);
    });
  }, {
    threshold: 0.5
  });

  function initializeImpact(element) {
    // Skip if already initialized
    if (animated.has(element)) return;

    // Exclude non-percentage values
    const value = element.textContent.trim();

    if (!/^\d+%$/.test(value)) return;

    // Do not animate financial impact section
    if (element.closest('.financial-impact-section')) return;

    observer.observe(element);
  }

  function registerImpact() {
    if (!window.V5Lifecycle) {
      console.warn('V5 Lifecycle Manager unavailable.');
      return;
    }

    window.V5Lifecycle.register(
      'impact-numbers',
      '#app .impact b',
      initializeImpact
    );
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerImpact, {
      once: true
    });
  } else {
    registerImpact();
  }
})();
