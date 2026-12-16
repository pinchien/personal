/*
 * Angel Chien V5
 * Shared Lifecycle Manager
 * Phase 0 - Foundation
 *
 * This module does not modify existing V4 functionality.
 */

(() => {
  'use strict';

  const modules = new Map();
  const initialized = new WeakMap();

  let observer = null;
  let scheduled = false;

  // Register a V5 feature module
  function register(name, selector, initialize) {
    if (!name || !selector || typeof initialize !== 'function') {
      throw new Error('Invalid V5 module registration');
    }

    if (modules.has(name)) {
      console.warn(`V5 module already registered: ${name}`);
      return;
    }

    modules.set(name, {
      selector,
      initialize
    });

    scheduleScan();
  }

  // Initialize elements only once per module
  function scan() {
    scheduled = false;

    for (const [name, module] of modules) {
      document.querySelectorAll(module.selector).forEach(element => {
        let state = initialized.get(element);

        if (!state) {
          state = new Set();
          initialized.set(element, state);
        }

        if (state.has(name)) return;

        try {
          module.initialize(element);
          state.add(name);
        } catch (error) {
          console.error(`V5 module failed: ${name}`, error);
        }
      });
    }
  }

  // Prevent repeated scans within the same frame
  function scheduleScan() {
    if (scheduled) return;

    scheduled = true;

    requestAnimationFrame(scan);
  }

  // Observe newly rendered content
  function start() {
    if (observer) return;

    observer = new MutationObserver(scheduleScan);

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    scheduleScan();
  }

  // Stop observing DOM changes
  function stop() {
    if (!observer) return;

    observer.disconnect();
    observer = null;
  }

  // Expose V5 lifecycle API
  window.V5Lifecycle = {
    register,
    scan: scheduleScan,
    start,
    stop
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, {
      once: true
    });
  } else {
    start();
  }
})();
