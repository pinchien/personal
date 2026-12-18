/**
 * Angel Chien V5
 * Phase 5C - Unified Markdown Renderer
 * Step B1-4C
 *
 * Requires:
 * window.V5MarkdownVendor
 * window.V5MarkdownExtensions
 * window.V5MarkdownAlerts
 *
 * Security:
 * - markdown-it html: false
 * - DOMPurify sanitization
 * - Safe URL handling
 * - No arbitrary iframe
 * - No location.hash changes
 *
 * Lifecycle:
 * - Cleanup before re-render
 * - Footnote event cleanup
 * - YouTube event cleanup
 */

(function (global) {
  "use strict";

  const MAX_MARKDOWN_LENGTH = 500000;

  const FORBIDDEN_TAGS = [
    "script",
    "iframe",
    "object",
    "embed",
    "form",
    "textarea",
    "select",
    "option",
    "base",
    "meta",
    "link",
    "style"
  ];

  const FORBIDDEN_ATTRIBUTES = [
    "srcdoc",
    "formaction",
    "autofocus"
  ];

  const activeArticles = new WeakMap();

  let articleSequence = 0;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function normalizeLanguage(value) {
    return value === "zh" ? "zh" : "en";
  }

  function getVendor() {
    const vendor = global.V5MarkdownVendor;

    if (
      !vendor ||
      typeof vendor.MarkdownIt !== "function"
    ) {
      throw new Error(
        "V5MarkdownVendor is unavailable."
      );
    }

    return vendor;
  }

  function getPurifier() {
    const vendor = getVendor();

    const candidate = vendor.DOMPurify;

    if (!candidate) {
      throw new Error(
        "DOMPurify is unavailable."
      );
    }

    if (
      typeof candidate.sanitize === "function"
    ) {
      return candidate;
    }

    if (typeof candidate === "function") {
      const instance = candidate(global);

      if (
        instance &&
        typeof instance.sanitize === "function"
      ) {
        return instance;
      }
    }

    throw new Error(
      "DOMPurify initialization failed."
    );
  }

  function createMarkdownInstance(language) {
    const vendor = getVendor();

    const md = new vendor.MarkdownIt({
      html: false,
      linkify: true,
      typographer: false,
      breaks: false
    });

    if (typeof vendor.footnote === "function") {
      md.use(vendor.footnote);
    }

    if (typeof vendor.emoji === "function") {
      md.use(vendor.emoji, {
        shortcuts: {}
      });
    }

    if (typeof vendor.taskLists === "function") {
      md.use(vendor.taskLists, {
        enabled: false,
        label: false
      });
    }

    const extensions =
      global.V5MarkdownExtensions;

    if (
      !extensions ||
      typeof extensions.install !== "function"
    ) {
      throw new Error(
        "V5MarkdownExtensions is unavailable."
      );
    }

    extensions.install(md);

    const alerts = global.V5MarkdownAlerts;

    if (
      !alerts ||
      typeof alerts.install !== "function"
    ) {
      throw new Error(
        "V5MarkdownAlerts is unavailable."
      );
    }

    alerts.install(md, {
      language: normalizeLanguage(language)
    });

    return md;
  }

  function sanitizeHtml(html) {
    const purifier = getPurifier();

    return purifier.sanitize(html, {
      FORBID_TAGS: FORBIDDEN_TAGS,
      FORBID_ATTR: FORBIDDEN_ATTRIBUTES,
      ALLOW_DATA_ATTR: true,
      ALLOW_ARIA_ATTR: true,
      ALLOW_UNKNOWN_PROTOCOLS: false
    });
  }

  function createArticlePrefix() {
    articleSequence++;

    return (
      "v5-md-" +
      articleSequence +
      "-"
    );
  }

  function normalizeFootnotes(html, prefix) {
    const template =
      global.document.createElement(
        "template"
      );

    template.innerHTML = html;

    const root = template.content;

    const idMap = new Map();

    root.querySelectorAll("[id]").forEach(
      function (element) {
        const oldId = element.id;

        if (
          !/^fn(?:ref)?\d+(?::\d+)?$/.test(
            oldId
          )
        ) {
          return;
        }

        const newId = prefix + oldId;

        idMap.set(oldId, newId);

        element.id = newId;
      }
    );

    root.querySelectorAll(
      'a[href^="#"]'
    ).forEach(function (anchor) {
      const oldTarget =
        anchor.getAttribute("href").slice(1);

      if (!idMap.has(oldTarget)) {
        return;
      }

      anchor.dataset.v5FootnoteTarget =
        idMap.get(oldTarget);

      anchor.removeAttribute("href");

      anchor.setAttribute(
        "role",
        "link"
      );

      anchor.setAttribute(
        "tabindex",
        "0"
      );
    });

    return template.innerHTML;
  }

  function normalizeLinks(html) {
    const template =
      global.document.createElement(
        "template"
      );

    template.innerHTML = html;

    template.content
      .querySelectorAll("a[href]")
      .forEach(function (anchor) {
        const href =
          anchor.getAttribute("href");

        if (!href) {
          return;
        }

        let url;

        try {
          url = new URL(
            href,
            global.location.href
          );
        } catch {
          anchor.removeAttribute(
            "href"
          );
          return;
        }

        const allowedProtocols =
          new Set([
            "https:",
            "http:",
            "mailto:"
          ]);

        if (
          !allowedProtocols.has(
            url.protocol
          )
        ) {
          anchor.removeAttribute(
            "href"
          );
          return;
        }

        if (
          href.startsWith("#") ||
          href.startsWith("/") ||
          href.startsWith("./") ||
          href.startsWith("../")
        ) {
          return;
        }

        if (
          url.protocol === "https:" ||
          url.protocol === "http:"
        ) {
          anchor.setAttribute(
            "target",
            "_blank"
          );

          anchor.setAttribute(
            "rel",
            "noopener noreferrer"
          );
        }
      });

    return template.innerHTML;
  }

  function renderMarkdown(
    source,
    options = {}
  ) {
    if (typeof source !== "string") {
      throw new TypeError(
        "Markdown source must be a string."
      );
    }

    if (
      source.length >
      MAX_MARKDOWN_LENGTH
    ) {
      throw new RangeError(
        "Markdown source exceeds the allowed length."
      );
    }

    const language = normalizeLanguage(
      options.language
    );

    const md = createMarkdownInstance(
      language
    );

    const rawHtml = md.render(
      source,
      {}
    );

    const safeHtml = sanitizeHtml(
      rawHtml
    );

    const prefix = createArticlePrefix();

    const footnoteHtml =
      normalizeFootnotes(
        safeHtml,
        prefix
      );

    return normalizeLinks(
      footnoteHtml
    );
  }

  function navigateToFootnote(
    container,
    targetId
  ) {
    if (
      !container ||
      !targetId
    ) {
      return;
    }

    const target = Array.from(
      container.querySelectorAll(
        "[id]"
      )
    ).find(function (element) {
      return element.id === targetId;
    });

    if (!target) {
      return;
    }

    const reducedMotion =
      global.matchMedia &&
      global.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

    target.scrollIntoView({
      behavior: reducedMotion
        ? "auto"
        : "smooth",
      block: "start"
    });

    if (
      !target.hasAttribute(
        "tabindex"
      )
    ) {
      target.setAttribute(
        "tabindex",
        "-1"
      );
    }

    target.focus({
      preventScroll: true
    });
  }

  function initializeFootnoteNavigation(
    container
  ) {
    function handleNavigation(event) {
      const target = event.target;

      if (
        !target ||
        typeof target.closest !==
          "function"
      ) {
        return;
      }

      const anchor = target.closest(
        "[data-v5-footnote-target]"
      );

      if (
        !anchor ||
        !container.contains(anchor)
      ) {
        return;
      }

      if (
        event.type === "keydown" &&
        event.key !== "Enter" &&
        event.key !== " "
      ) {
        return;
      }

      event.preventDefault();

      navigateToFootnote(
        container,
        anchor.dataset.v5FootnoteTarget
      );
    }

    container.addEventListener(
      "click",
      handleNavigation
    );

    container.addEventListener(
      "keydown",
      handleNavigation
    );

    return function cleanup() {
      container.removeEventListener(
        "click",
        handleNavigation
      );

      container.removeEventListener(
        "keydown",
        handleNavigation
      );
    };
  }

  function initializeArticle(
    container
  ) {
    if (
      !container ||
      typeof container.addEventListener !==
        "function"
    ) {
      throw new Error(
        "A valid article container is required."
      );
    }

    const previousCleanup =
      activeArticles.get(
        container
      );

    if (previousCleanup) {
      previousCleanup();
    }

    const cleanupFootnotes =
      initializeFootnoteNavigation(
        container
      );

    const extensions =
      global.V5MarkdownExtensions;

    const cleanupYouTube =
      extensions.initializeYouTubeEmbeds(
        container
      );

    let active = true;

    function cleanup() {
      if (!active) {
        return;
      }

      active = false;

      cleanupFootnotes();

      if (
        typeof cleanupYouTube ===
        "function"
      ) {
        cleanupYouTube();
      }

      if (
        activeArticles.get(
          container
        ) === cleanup
      ) {
        activeArticles.delete(
          container
        );
      }
    }

    activeArticles.set(
      container,
      cleanup
    );

    return cleanup;
  }

  function renderInto(
    container,
    source,
    options = {}
  ) {
    if (!container) {
      throw new Error(
        "Article container is required."
      );
    }

    const previousCleanup =
      activeArticles.get(
        container
      );

    if (previousCleanup) {
      previousCleanup();
    }

    const html = renderMarkdown(
      source,
      options
    );

    container.innerHTML = html;

    return initializeArticle(
      container
    );
  }

  global.V5MarkdownRenderer =
    Object.freeze({
      render: renderMarkdown,
      renderInto,
      initializeArticle,
      createMarkdownInstance,
      sanitizeHtml,
      escapeHtml
    });

})(window);
