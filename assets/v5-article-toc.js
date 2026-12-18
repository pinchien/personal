/**
 * Angel Chien V5
 * Phase 5C - Article Table of Contents
 * Step C4-2
 *
 * Preserves:
 * - Insights V3 hash routing
 * - Phase 5B TOC HTML classes
 * - English / Traditional Chinese labels
 *
 * Improvements:
 * - H2 through H6
 * - Excludes alerts, details and footnotes
 * - Preserves unique existing heading IDs
 * - Generates collision-free IDs
 * - Hash-safe scrolling
 * - Reduced-motion support
 * - Event cleanup
 */

(() => {
  "use strict";

  const HEADING_SELECTOR = "h2, h3, h4, h5, h6";

  const EXCLUDED_CONTAINERS = [
    ".insights-md-alert",
    ".v5-details",
    ".footnotes",
    ".v5-footnotes",
    '[role="doc-endnotes"]'
  ].join(", ");

  const activeBindings = new WeakMap();

  function escapeHtml(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[character]
    );
  }

  function isExcluded(heading) {
    return Boolean(
      heading.closest(EXCLUDED_CONTAINERS)
    );
  }

  function getIdScope(articleBody) {
    return (
      articleBody.closest("article.article") ||
      articleBody
    );
  }

  function isIdUnique(scope, id, currentElement) {
    if (!id) return false;

    const matches = Array.from(
      scope.querySelectorAll("[id]")
    ).filter(element => element.id === id);

    return (
      matches.length === 1 &&
      matches[0] === currentElement
    );
  }

  function generateUniqueId(scope, reservedIds) {
    let number = 1;
    let candidate = "";

    do {
      candidate = `v5-section-${number}`;
      number++;
    } while (
      reservedIds.has(candidate) ||
      scope.querySelectorAll("[id]").length > 0 &&
      Array.from(
        scope.querySelectorAll("[id]")
      ).some(element => element.id === candidate)
    );

    reservedIds.add(candidate);

    return candidate;
  }

  /**
   * Extract article headings.
   *
   * Existing unique IDs are preserved.
   * Missing or duplicated IDs are replaced.
   */
  function extractHeadings(articleBody) {
    if (!articleBody) return [];

    const scope = getIdScope(articleBody);

    const reservedIds = new Set();

    const headings = Array.from(
      articleBody.querySelectorAll(
        HEADING_SELECTOR
      )
    ).filter(heading => !isExcluded(heading));

    return headings.map(heading => {
      let id = heading.id;

      if (
        !id ||
        reservedIds.has(id) ||
        !isIdUnique(scope, id, heading)
      ) {
        id = generateUniqueId(
          scope,
          reservedIds
        );

        heading.id = id;
      } else {
        reservedIds.add(id);
      }

      return {
        id,
        text: heading.textContent.trim(),
        level: Number(
          heading.tagName.substring(1)
        )
      };
    });
  }

  /**
   * Render bilingual TOC.
   */
  function renderTOC(headings, language) {
    if (
      !Array.isArray(headings) ||
      headings.length === 0
    ) {
      return "";
    }

    const zh = language === "zh";

    const items = headings.map(heading => {
      const level = Number(heading.level);

      if (
        !Number.isInteger(level) ||
        level < 2 ||
        level > 6
      ) {
        return "";
      }

      return `
        <li class="v5-toc-level-${level}">
          <button
            type="button"
            data-toc-target="${escapeHtml(heading.id)}"
          >
            ${escapeHtml(heading.text)}
          </button>
        </li>
      `;
    }).join("");

    if (!items.trim()) {
      return "";
    }

    return `
      <nav
        class="v5-article-toc"
        aria-label="${
          zh
            ? "文章目錄"
            : "Article table of contents"
        }"
      >
        <div class="v5-toc-title">
          ${
            zh
              ? "文章目錄"
              : "ON THIS PAGE"
          }
        </div>

        <ul>
          ${items}
        </ul>
      </nav>
    `;
  }

  /**
   * Find a target only inside the current article.
   */
  function findTarget(container, targetId) {
    if (!targetId) return null;

    return Array.from(
      container.querySelectorAll("[id]")
    ).find(element => element.id === targetId) || null;
  }

  /**
   * Bind TOC events and return cleanup.
   */
  function bindTOC(container) {
    if (
      !container ||
      typeof container.querySelector !== "function"
    ) {
      return function () {};
    }

    const previousCleanup =
      activeBindings.get(container);

    if (previousCleanup) {
      previousCleanup();
    }

    const toc = container.querySelector(
      ".v5-article-toc"
    );

    if (!toc) {
      return function () {};
    }

    function handleClick(event) {
      const target = event.target;

      if (
        !target ||
        typeof target.closest !== "function"
      ) {
        return;
      }

      const button = target.closest(
        "button[data-toc-target]"
      );

      if (
        !button ||
        !toc.contains(button)
      ) {
        return;
      }

      const targetId =
        button.dataset.tocTarget;

      const heading = findTarget(
        container,
        targetId
      );

      if (!heading) {
        return;
      }

      event.preventDefault();

      const reducedMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;

      heading.scrollIntoView({
        behavior: reducedMotion
          ? "auto"
          : "smooth",
        block: "start"
      });
    }

    toc.addEventListener(
      "click",
      handleClick
    );

    let active = true;

    function cleanup() {
      if (!active) {
        return;
      }

      active = false;

      toc.removeEventListener(
        "click",
        handleClick
      );

      if (
        activeBindings.get(container) === cleanup
      ) {
        activeBindings.delete(
          container
        );
      }
    }

    activeBindings.set(
      container,
      cleanup
    );

    return cleanup;
  }

  window.V5ArticleTOC = Object.freeze({
    extractHeadings,
    renderTOC,
    bindTOC
  });
})();
