/*
 * Angel Chien V5
 * Phase 5B - Article Table of Contents
 *
 * Preserve Insights V3 Hash routing.
 * Support bilingual article rendering.
 * Do not modify Markdown parsing.
 */

(() => {
  'use strict';

  function extractHeadings(articleBody) {
    if (!articleBody) return [];

    const headings = articleBody.querySelectorAll('h2, h3, h4');

    return Array.from(headings).map((heading, index) => {
      const id = `v5-section-${index + 1}`;

      heading.id = id;

      return {
        id,
        text: heading.textContent.trim(),
        level: Number(heading.tagName.substring(1))
      };
    });
  }

function renderTOC(headings, language) {
  if (!headings.length) return '';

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
    <nav class="v5-article-toc"
         aria-label="${zh ? '文章目錄' : 'Article table of contents'}">
      <div class="v5-toc-title">
        ${zh ? '文章目錄' : 'ON THIS PAGE'}
      </div>
      <ul>
        ${headings.map(heading => `
          <li class="v5-toc-level-${heading.level}">
            <button type="button"
                    data-toc-target="${escapeHtml(heading.id)}">
              ${escapeHtml(heading.text)}
            </button>
          </li>
        `).join('')}
      </ul>
    </nav>
  `;
}

  function bindTOC(container) {
  if (!container) return;

  const toc = container.querySelector('.v5-article-toc');
  if (!toc) return;

  toc.addEventListener('click', event => {
    const button = event.target.closest('button[data-toc-target]');
    if (!button || !toc.contains(button)) return;

    const targetId = button.dataset.tocTarget;
    const target = Array.from(
      container.querySelectorAll('[id]')
    ).find(element => element.id === targetId);

    if (!target) return;

    const reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    target.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'start'
    });
  });
}
  
  window.V5ArticleTOC = Object.freeze({
    extractHeadings,
    renderTOC,
    bindTOC
  });

})();
