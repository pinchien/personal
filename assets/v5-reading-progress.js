/*
 * Angel Chien V5
 * Phase 5A - Reading Progress
 *
 * Measures article scroll position only.
 * Does not represent actual reading completion.
 * Preserves Insights V3 routing.
 */

(() => {
  'use strict';

  function calculateProgress(article, viewportHeight) {
    if (!article) return 0;

    const rect = article.getBoundingClientRect();
    const scrollable = rect.height - viewportHeight;

    if (scrollable <= 0) return 100;

    const scrolled = -rect.top;
    const progress = (scrolled / scrollable) * 100;

    return Math.max(0, Math.min(100, progress));
  }

  function createProgressBar() {
    const existing = document.getElementById('v5-reading-progress');

    if (existing) return existing;

    const progress = document.createElement('div');
    progress.id = 'v5-reading-progress';
    progress.className = 'v5-reading-progress';
    progress.setAttribute('role', 'progressbar');
    progress.setAttribute('aria-label', 'Article scroll progress');
    progress.setAttribute('aria-valuemin', '0');
    progress.setAttribute('aria-valuemax', '100');
    progress.setAttribute('aria-valuenow', '0');

    const fill = document.createElement('div');
    fill.className = 'v5-reading-progress-fill';

    progress.appendChild(fill);
    document.body.appendChild(progress);

    return progress;
  }

  let activeArticle = null;
  let ticking = false;
  let animationFrameId = null;

  function updateProgress() {
    ticking = false;

    if (!activeArticle || !activeArticle.isConnected) {
      stopProgress();
      return;
    }

    const progress = document.getElementById('v5-reading-progress');
    if (!progress) return;

    const value = Math.round(
      calculateProgress(activeArticle, window.innerHeight)
    );

    const fill = progress.querySelector('.v5-reading-progress-fill');

    if (fill) {
      fill.style.width = `${value}%`;
    }

    progress.setAttribute('aria-valuenow', String(value));
  }

  function requestUpdate() {
    if (ticking) return;
  
    ticking = true;
    animationFrameId = requestAnimationFrame(updateProgress);
  }

  function startProgress(article) {
    stopProgress();

    if (!article) return;

    activeArticle = article;
    createProgressBar();

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);

    requestUpdate();
  }

  function stopProgress() {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
      ticking = false;
    }

    window.removeEventListener('scroll', requestUpdate);
    window.removeEventListener('resize', requestUpdate);

    activeArticle = null;

    const progress = document.getElementById('v5-reading-progress');
    if (progress) progress.remove();
  }
  
  window.V5ReadingProgress = Object.freeze({
    calculateProgress,
    createProgressBar,
    startProgress,
    stopProgress
  });
})();
