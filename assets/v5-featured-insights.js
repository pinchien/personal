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

  function renderFeatured(items, language) {
    if (!items.length) return '';

    const zh = language === 'zh';
    const escapeHtml = value =>
      String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[char]));

    return `
      <section class="v5-featured" aria-label="${zh ? '精選文章' : 'Featured Insights'}">
        <div class="eyebrow">${zh ? '精選文章' : 'FEATURED INSIGHTS'}</div>
        <div class="v5-featured-grid">
          ${items.map(article => `
            <a class="v5-featured-card"
               href="#/${encodeURIComponent(article.topic)}/${encodeURIComponent(article.id)}">
              <span class="pill">${zh ? '精選閱讀' : 'FEATURED'}</span>
              <h2 class="serif">${escapeHtml(article.title)}</h2>
              <p>${escapeHtml(article.summary)}</p>
              <span class="v5-featured-link">${zh ? '閱讀文章 →' : 'Read article →'}</span>
            </a>
          `).join('')}
        </div>
      </section>
    `;
  }
  
  window.V5FeaturedInsights = Object.freeze({
    selectFeatured,
    renderFeatured
  });
  
})();
