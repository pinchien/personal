/**
 * Angel Chien
 * Insights V3 + V5 Phase 5A / 5B / 5C
 *
 * Phase 5C Step C3
 *
 * Preserves:
 * - Existing topics and article routing
 * - English / Traditional Chinese
 * - Featured Insights
 * - Reading Progress
 * - Article TOC
 * - Back to Top
 * - Native Share
 * - Related Articles
 * - Article sorting and dates
 *
 * Adds:
 * - V5 Markdown Renderer
 * - Markdown lifecycle cleanup
 * - Published article filtering
 * - Safer metadata rendering
 */

(() => {
  "use strict";

  const topics = [
    {
      id: "leadership",
      en: "Leadership",
      zh: "領導與人才發展",
      descEn: "People, collaboration and leading change.",
      descZh: "人才發展、跨國協作與變革領導。"
    },
    {
      id: "transformation",
      en: "Transformation",
      zh: "企業與數位轉型",
      descEn: "Strategy, change and sustainable execution.",
      descZh: "技術策略、組織變革與永續執行。"
    },
    {
      id: "ai",
      en: "AI & Innovation",
      zh: "人工智慧與創新",
      descEn: "Practical AI and measurable value.",
      descZh: "AI 實務應用與可衡量的價值。"
    },
    {
      id: "governance",
      en: "Business & Governance",
      zh: "商業管理與治理",
      descEn: "Accountability, risk and governance.",
      descZh: "商業責任、風險與企業治理。"
    }
  ];

  const main = document.getElementById("main");
  const langBtn = document.getElementById("langBtn");
  const homeLink = document.getElementById("homeLink");

  if (!main || !langBtn || !homeLink) {
    console.error("[Insights] Required DOM elements are missing.");
    return;
  }

  let language =
    new URLSearchParams(location.search).get("lang") === "zh"
      ? "zh"
      : "en";

  let articles = [];
  let featuredConfig = null;

  let markdownCleanup = null;
  let tocCleanup = null;

  const label = (en, zh) =>
    language === "zh" ? zh : en;

  const esc = value =>
    String(value ?? "").replace(
      /[&<>"']/g,
      character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[character]
    );

  function link(topic, id) {
    return (
      "#/" +
      encodeURIComponent(topic) +
      (id ? "/" + encodeURIComponent(id) : "")
    );
  }

  function route() {
    try {
      const parts = location.hash
        .replace(/^#\/?/, "")
        .split("/")
        .filter(Boolean)
        .map(decodeURIComponent);

      return {
        topic: parts[0],
        id: parts[1]
      };
    } catch (error) {
      console.warn("[Insights] Invalid route:", error);

      return {
        topic: undefined,
        id: undefined
      };
    }
  }

  /**
   * Public website:
   * Only published articles are displayed.
   *
   * This is defense in depth.
   * The deployment build must also exclude drafts.
   */
  function isPublished(article) {
    return article?.status === "published";
  }

  function publishedArticles() {
    return articles.filter(isPublished);
  }

  function variants(topic) {
    const map = new Map();

    publishedArticles()
      .filter(article => article.topic === topic)
      .forEach(article => {
        const existing = map.get(article.id) || {};

        existing[article.lang] = article;

        map.set(article.id, existing);
      });

    return [...map.values()]
      .map(pair =>
        pair[language] ||
        pair.en ||
        pair.zh
      )
      .filter(Boolean)
      .sort(
        (a, b) =>
          Number(b.code) - Number(a.code) ||
          String(b.uploaded_at || "").localeCompare(
            String(a.uploaded_at || "")
          ) ||
          String(a.id).localeCompare(String(b.id))
      );
  }

  /**
   * Cleanup all article-specific behavior
   * before replacing the page content.
   */
  function cleanupArticle() {
    if (typeof markdownCleanup === "function") {
      try {
        markdownCleanup();
      } catch (error) {
        console.warn(
          "[Insights] Markdown cleanup failed:",
          error
        );
      }
    }

    markdownCleanup = null;

    if (typeof tocCleanup === "function") {
      try {
        tocCleanup();
      } catch (error) {
        console.warn(
          "[Insights] TOC cleanup failed:",
          error
        );
      }
    }

    tocCleanup = null;

    try {
      window.V5ReadingProgress?.stopProgress();
    } catch (error) {
      console.warn(
        "[Insights] Reading progress cleanup failed:",
        error
      );
    }

    try {
      window.V5BackToTop?.removeButton();
    } catch (error) {
      console.warn(
        "[Insights] Back to Top cleanup failed:",
        error
      );
    }
  }

  /**
   * Topics homepage
   */
  function topicsPage() {
    const featuredApi = window.V5FeaturedInsights;

    let featuredHtml = "";

    if (
      featuredApi &&
      featuredConfig &&
      typeof featuredApi.selectFeatured === "function" &&
      typeof featuredApi.renderFeatured === "function"
    ) {
      try {
        const featuredItems =
          featuredApi.selectFeatured(
            featuredConfig,
            publishedArticles(),
            language
          );

        featuredHtml = featuredApi.renderFeatured(
          featuredItems,
          language
        );
      } catch (error) {
        console.warn(
          "[Insights] Featured Insights failed:",
          error
        );
      }
    }

    main.innerHTML = `
      <section class="hero">
        <div class="eyebrow">
          ${label(
            "INSIGHTS & PERSPECTIVES",
            "專業觀點與洞察"
          )}
        </div>

        <h1 class="serif">
          ${label(
            "Perspectives on Technology, Leadership & Transformation",
            "科技、領導與企業轉型觀點"
          )}
        </h1>

        <p>
          ${label(
            "Explore four areas of strategic thinking.",
            "探索四大專業主題。"
          )}
        </p>
            </section>

      <nav
        class="insights-knowledge-links"
        aria-label="${label(
          "Knowledge exploration",
          "知識探索"
        )}"
      >
        <a href="#/knowledge">
          ${label(
            "Knowledge Assistant",
            "知識探索助手"
          )}
        </a>

        <a href="#/knowledge-graph">
          ${label(
            "Knowledge Graph",
            "知識圖譜"
          )}
        </a>
      </nav>

      ${featuredHtml}

      <div class="grid" style="margin-bottom:90px">
        ${topics.map((topic, index) => `
          <a class="topic" href="${link(topic.id)}">
            <div class="eyebrow">
              0${index + 1} /
              ${label("TOPIC", "專業主題")}
            </div>

            <h2 class="serif">
              ${esc(label(topic.en, topic.zh))}
            </h2>

            <p>
              ${esc(label(topic.descEn, topic.descZh))}
            </p>

            <div class="bottom">
              <span>
                ${variants(topic.id).length}
                ${label("articles", "篇文章")}
              </span>

              <span>
                ${label("View list →", "查看清單 →")}
              </span>
            </div>
          </a>
        `).join("")}
      </div>
    `;
  }

  /**
   * Article list
   */
  function listPage(topicId) {
    const topic = topics.find(
      item => item.id === topicId
    );

    if (!topic) {
      topicsPage();
      return;
    }

    const items = variants(topicId);

    main.innerHTML = `
      <a class="back" href="#/">
        ← ${label("All topics", "所有主題")}
      </a>

      <section class="hero">
        <div class="eyebrow">
          ${esc(label(topic.en.toUpperCase(), topic.zh))}
        </div>

        <h1 class="serif">
          ${esc(label(topic.en, topic.zh))}
        </h1>

        <p>
          ${esc(label(topic.descEn, topic.descZh))}
        </p>

        <p class="muted">
          ${label(
            "Sorted by article code (descending), then upload date (newest first)",
            "依文章編碼由大到小排序，同編碼依上傳日期由新到舊排序"
          )}
        </p>
      </section>

      <div class="list">
        ${
          items.map(article => `
            <a
              class="row"
              href="${link(topicId, article.id)}"
            >
              <span class="pill">
                ${label("PUBLISHED", "已發表")}
              </span>

              <h2 class="serif">
                ${esc(article.title)}
              </h2>

              <p>
                ${esc(article.summary)}
              </p>

              <div class="meta">
                <span>
                  ${label("Code", "編碼")}:
                  ${esc(article.code)}
                </span>

                <span>
                  ${label("Uploaded", "上傳日期")}:
                  ${esc(
                    article.uploaded_at ||
                    label("Not available", "尚無資料")
                  )}
                </span>

                <span>
                  ${label("Published", "發表日期")}:
                  ${esc(article.published_at)}
                </span>

                <span>
                  ${label(
                    "Views: Not available",
                    "瀏覽次數：尚無資料"
                  )}
                </span>

                <span>→</span>
              </div>
            </a>
          `).join("") ||
          `<div class="error">
            ${label(
              "No articles yet.",
              "目前尚無文章。"
            )}
          </div>`
        }
      </div>
    `;
  }

  /**
   * Remove the first Markdown H1 only when
   * it matches the article's metadata title.
   *
   * Other headings remain available for
   * the Markdown Renderer and TOC.
   */
  function prepareMarkdownBody(article) {
    const source = String(article.body || "");

    const lines = source.split(/\r?\n/);

    if (lines.length === 0) {
      return "";
    }

    const firstLine = lines[0].match(/^#\s+(.+)$/);

    if (
      firstLine &&
      firstLine[1].trim() ===
        String(article.title || "").trim()
    ) {
      lines.shift();
    }

    return lines.join("\n");
  }

  /**
   * Render Markdown before initializing TOC.
   */
  function renderArticleMarkdown(article, articleBody) {
    const renderer = window.V5MarkdownRenderer;

    if (
      !renderer ||
      typeof renderer.renderInto !== "function"
    ) {
      throw new Error(
        "V5 Markdown Renderer is not available."
      );
    }

    const source = prepareMarkdownBody(article);

    markdownCleanup = renderer.renderInto(
      articleBody,
      source,
      { language }
    );
  }

  /**
   * Initialize Table of Contents after
   * Markdown has produced headings.
   */
  function initializeTOC(articleElement, articleBody) {
    const tocApi = window.V5ArticleTOC;

    if (
      !tocApi ||
      typeof tocApi.extractHeadings !== "function" ||
      typeof tocApi.renderTOC !== "function"
    ) {
      return;
    }

    const headings = tocApi.extractHeadings(
      articleBody
    );

    if (!headings || headings.length === 0) {
      return;
    }

    const tocHtml = tocApi.renderTOC(
      headings,
      language
    );

    if (!tocHtml) {
      return;
    }

    articleBody.insertAdjacentHTML(
      "beforebegin",
      tocHtml
    );

    if (typeof tocApi.bindTOC === "function") {
      const result = tocApi.bindTOC(
        articleElement
      );

      if (typeof result === "function") {
        tocCleanup = result;
      }
    }
  }

  /**
   * Copy article link
   */
  function initializeCopyLink() {
    const button = main.querySelector("#copyLink");

    if (!button) {
      return;
    }

    button.addEventListener(
      "click",
      async () => {
        try {
          await navigator.clipboard.writeText(
            location.href
          );

          button.textContent = label(
            "Copied",
            "已複製"
          );
        } catch {
          button.textContent = label(
            "Copy from address bar",
            "請從網址列複製"
          );
        }
      }
    );
  }

  /**
   * Native article sharing
   */
  function initializeShareArticle(article) {
    const button = main.querySelector(
      "#shareArticle"
    );

    if (!button) {
      return;
    }

    button.addEventListener(
      "click",
      async () => {
        const shareData = {
          title: article.title,
          text: article.summary,
          url: location.href
        };

        if (typeof navigator.share === "function") {
          try {
            await navigator.share(shareData);
            return;
          } catch (error) {
            if (error.name === "AbortError") {
              return;
            }

            console.warn(
              "[Insights] Native sharing failed:",
              error
            );
          }
        }

        try {
          await navigator.clipboard.writeText(
            shareData.url
          );

          button.textContent = label(
            "Link copied",
            "連結已複製"
          );
        } catch {
          button.textContent = label(
            "Copy link from address bar",
            "請從網址列複製連結"
          );
        }
      }
    );
  }

  /**
   * Article page
   */
  function articlePage(topicId, articleId) {
    const article = variants(topicId).find(
      item => item.id === articleId
    );

    if (!article) {
      listPage(topicId);
      return;
    }

    const topic = topics.find(
      item => item.id === topicId
    );

    const relatedArticles = variants(topicId)
      .filter(item =>
        item.id !== articleId &&
        isPublished(item)
      )
      .slice(0, 3);

    main.innerHTML = `
      <a class="back" href="${link(topicId)}">
        ← ${label(
          "Back to article list",
          "返回文章清單"
        )}
      </a>

      <article class="article">
        <div class="eyebrow">
          ${esc(
            label(
              topic?.en.toUpperCase() || topicId,
              topic?.zh || topicId
            )
          )}

          · ${label("Code", "編碼")}
          ${esc(article.code)}
        </div>

        <h1 class="serif">
          ${esc(article.title)}
        </h1>

        <p class="lead">
          ${esc(article.summary)}
        </p>

        <p class="meta">
          ${esc(article.author)}

          · ${label("Uploaded", "上傳日期")}:
          ${esc(
            article.uploaded_at ||
            label("Not available", "尚無資料")
          )}

          · ${label("Published", "發表日期")}:
          ${esc(article.published_at)}
        </p>

        <div class="article-body"></div>

        <div class="share">
          <button
            id="copyLink"
            type="button"
          >
            ${label(
              "Copy article link",
              "複製文章連結"
            )}
          </button>

          <button
            id="shareArticle"
            type="button"
          >
            ${label(
              "Share article",
              "分享文章"
            )}
          </button>
        </div>

        <div class="related">
          <div class="eyebrow">
            ${label(
              "RELATED ARTICLES",
              "相關文章"
            )}
          </div>

          ${
            relatedArticles.map(item => `
              <a href="${link(topicId, item.id)}">
                ${esc(item.title)} →
              </a>
            `).join("") ||
            label(
              "No related articles yet.",
              "目前沒有其他相關文章。"
            )
          }
        </div>
      </article>
    `;

    const articleElement =
      main.querySelector("article.article");

    const articleBody =
      articleElement?.querySelector(
        ".article-body"
      );

    if (!articleElement || !articleBody) {
      throw new Error(
        "Article DOM structure is incomplete."
      );
    }

    renderArticleMarkdown(
      article,
      articleBody
    );

    initializeTOC(
      articleElement,
      articleBody
    );

    initializeCopyLink();

    initializeShareArticle(article);
  }

  /**
   * Main render lifecycle
   */
  function render() {
    document.documentElement.lang =
      language === "zh" ? "zh-TW" : "en";

    langBtn.textContent =
      language === "zh" ? "EN" : "繁中";

    homeLink.textContent = label(
      "← Back to website",
      "← 返回個人網站"
    );

        cleanupArticle();

    window.V5KnowledgeUI?.destroy();

    const currentRoute = route();

    try {
      if (
        !currentRoute.id &&
        (
          currentRoute.topic === "knowledge" ||
          currentRoute.topic === "knowledge-graph"
        )
      ) {
        if (!window.V5KnowledgeUI) {
          throw new Error(
            "Knowledge UI is not available"
          );
        }

        window.V5KnowledgeUI.mount(
          main,
          currentRoute.topic === "knowledge"
            ? "assistant"
            : "graph",
          language
        );

      } else if (currentRoute.id) {
        articlePage(
          currentRoute.topic,
          currentRoute.id
        );

      } else if (currentRoute.topic) {
        listPage(
          currentRoute.topic
        );

      } else {
        topicsPage();
      }
    } catch (error) {
      console.error(
        "[Insights] Rendering failed:",
        error
      );

      cleanupArticle();

      main.innerHTML = `
        <div class="error">
          ${label(
            "Unable to display this article.",
            "無法顯示此篇文章。"
          )}
        </div>
      `;

      return;
    }

    window.scrollTo(0, 0);

    const articleElement =
      main.querySelector("article.article");

    if (!articleElement) {
      return;
    }

    const progressApi =
      window.V5ReadingProgress;

    if (
      progressApi &&
      typeof progressApi.startProgress ===
        "function"
    ) {
      try {
        progressApi.startProgress(
          articleElement
        );
      } catch (error) {
        console.warn(
          "[Insights] Reading Progress failed:",
          error
        );
      }
    }

    const backToTopApi =
      window.V5BackToTop;

    if (
      backToTopApi &&
      typeof backToTopApi.createButton ===
        "function"
    ) {
      try {
        backToTopApi.createButton(
          language
        );
      } catch (error) {
        console.warn(
          "[Insights] Back to Top failed:",
          error
        );
      }
    }
  }

  /**
   * Language switching
   */
  langBtn.addEventListener(
    "click",
    () => {
      language =
        language === "en" ? "zh" : "en";

      const url = new URL(
        location.href
      );

      url.searchParams.set(
        "lang",
        language
      );

      history.replaceState(
        null,
        "",
        url
      );

      render();
    }
  );

  /**
   * Hash routing
   */
  window.addEventListener(
    "hashchange",
    render
  );

  /**
   * Load public Insights data.
   */
  Promise.all([
    fetch("../data/insights-manifest.json")
      .then(response => {
        if (!response.ok) {
          throw new Error(
            "Insights manifest missing."
          );
        }

        return response.json();
      }),

    fetch("../data/featured-insights.json")
      .then(response => {
        if (!response.ok) {
          throw new Error(
            "Featured Insights configuration missing."
          );
        }

        return response.json();
      })
      .catch(error => {
        console.warn(
          "[Insights] Featured Insights unavailable:",
          error
        );

        return {
          schema: 1,
          featured: []
        };
      })
  ])
    .then(([manifest, featured]) => {
      articles = Array.isArray(
        manifest.articles
      )
        ? manifest.articles.filter(isPublished)
        : [];

      featuredConfig = featured;

      render();
    })
    .catch(error => {
      console.error(
        "[Insights] Data loading failed:",
        error
      );

      main.innerHTML = `
        <div class="error">
          ${label(
            "Insights data is not built. Check GitHub Actions build step.",
            "文章資料尚未產生，請檢查 GitHub Actions 的建置步驟。"
          )}
        </div>
      `;
    });
})();
