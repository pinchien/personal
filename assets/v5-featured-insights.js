/*
 * Angel Chien V5
 * Phase 5A - Featured Insights
 *
 * Published articles only.
 * Maximum 3 featured articles.
 * Preserve existing Insights V3 behavior.
 */

(() => {
  'use strict';

  const MAX_FEATURED = 3;

  function selectFeatured(config, articles, language) {
    const ids = Array.isArray(config?.featured)
      ? config.featured
      : [];

    const selected = [];
    const seen = new Set();

    for (const id of ids) {
      if (typeof id !== 'string' || seen.has(id)) continue;
      seen.add(id);

      const article = articles.find(a =>
        a.id === id &&
        a.lang === language &&
        a.status === 'published'
      );

      if (article) selected.push(article);

      if (selected.length >= MAX_FEATURED) break;
    }

    return selected;
  }

  window.V5FeaturedInsights = Object.freeze({
    selectFeatured
  });
})();
