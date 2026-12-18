/**
 * Angel Chien V5
 * Phase 5C - Markdown Extensions
 * Step B1-4A
 *
 * Features:
 * - YouTube URL and video ID parsing
 * - Click-to-load YouTube embeds
 * - Figure captions
 * - Nested details blocks
 * - KaTeX integration
 * - highlight.js integration
 *
 * Requires:
 * window.V5MarkdownVendor
 *
 * Security:
 * - No raw user HTML insertion
 * - No arbitrary iframe URLs
 * - No location.hash changes
 * - No MutationObserver
 *
 * Note:
 * Final HTML sanitization belongs to
 * V5MarkdownRenderer.
 */

(function (global) {
  "use strict";

  const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

  const MAX_YOUTUBE_INPUT = 2048;
  const MAX_DETAILS_DEPTH = 8;

  const YOUTUBE_HOSTS = new Set([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "www.youtube-nocookie.com"
  ]);

  const activeYouTubeHandlers = new WeakMap();

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isValidVideoId(value) {
    return (
      typeof value === "string" &&
      VIDEO_ID_RE.test(value)
    );
  }

  function parseYouTubeVideoId(input) {
    if (typeof input !== "string") {
      return null;
    }

    const value = input.trim();

    if (
      !value ||
      value.length > MAX_YOUTUBE_INPUT
    ) {
      return null;
    }

    if (isValidVideoId(value)) {
      return value;
    }

    if (/[\s\u0000-\u001F\u007F]/.test(value)) {
      return null;
    }

    let url;

    try {
      url = new URL(value);
    } catch {
      return null;
    }

    if (url.protocol !== "https:") {
      return null;
    }

    if (url.username || url.password) {
      return null;
    }

    if (url.port || url.hash) {
      return null;
    }

    if (!YOUTUBE_HOSTS.has(url.hostname)) {
      return null;
    }

    const pathname = url.pathname;
    let videoId = null;

    if (url.hostname === "youtu.be") {
      const match = pathname.match(
        /^\/([A-Za-z0-9_-]{11})\/?$/
      );

      videoId = match ? match[1] : null;
    } else if (pathname === "/watch") {
      const values = url.searchParams.getAll("v");

      if (values.length !== 1) {
        return null;
      }

      videoId = values[0];
    } else {
      const match = pathname.match(
        /^\/(shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/
      );

      videoId = match ? match[2] : null;
    }

    return isValidVideoId(videoId)
      ? videoId
      : null;
  }

  function buildYouTubeEmbedUrl(videoId) {
    if (!isValidVideoId(videoId)) {
      return null;
    }

    return (
      "https://www.youtube-nocookie.com/embed/" +
      videoId
    );
  }

  function buildYouTubeWatchUrl(videoId) {
    if (!isValidVideoId(videoId)) {
      return null;
    }

    return (
      "https://www.youtube.com/watch?v=" +
      videoId
    );
  }

  function renderYouTubePlaceholder(videoId) {
    if (!isValidVideoId(videoId)) {
      return "";
    }

    const safeId = escapeHtml(videoId);
    const watchUrl = escapeHtml(
      buildYouTubeWatchUrl(videoId)
    );

    return [
      '<div class="v5-youtube"',
      ' data-v5-youtube-id="',
      safeId,
      '">',
      '<button type="button"',
      ' class="v5-youtube__play">',
      "Load YouTube video",
      "</button>",
      '<a href="',
      watchUrl,
      '" target="_blank"',
      ' rel="noopener noreferrer">',
      "Open on YouTube",
      "</a>",
      "</div>\n"
    ].join("");
  }

  function getLine(state, lineNumber) {
    const start =
      state.bMarks[lineNumber] +
      state.tShift[lineNumber];

    const end = state.eMarks[lineNumber];

    return state.src.slice(start, end);
  }

  function installYouTubeRule(md) {
    md.block.ruler.before(
      "paragraph",
      "v5_youtube",
      function (state, startLine, endLine, silent) {
        if (startLine >= endLine) {
          return false;
        }

        if (
          state.sCount[startLine] <
          state.blkIndent
        ) {
          return false;
        }

        const line = getLine(
          state,
          startLine
        ).trim();

        const match = line.match(
          /^::youtube\[([^\]\r\n]+)\]$/
        );

        if (!match) {
          return false;
        }

        const videoId = parseYouTubeVideoId(
          match[1]
        );

        if (!videoId) {
          return false;
        }

        if (silent) {
          return true;
        }

        const token = state.push(
          "v5_youtube",
          "",
          0
        );

        token.block = true;
        token.meta = { videoId };

        token.map = [
          startLine,
          startLine + 1
        ];

        state.line = startLine + 1;

        return true;
      }
    );

    md.renderer.rules.v5_youtube =
      function (tokens, index) {
        return renderYouTubePlaceholder(
          tokens[index].meta.videoId
        );
      };
  }

  function isImageOnlyInline(token) {
    if (
      !token ||
      token.type !== "inline" ||
      !Array.isArray(token.children)
    ) {
      return false;
    }

    return (
      token.children.length === 1 &&
      token.children[0].type === "image"
    );
  }

  function installCaptionRule(md) {
    md.core.ruler.after(
      "inline",
      "v5_caption",
      function (state) {
        const tokens = state.tokens;

        let index = 0;

        while (index <= tokens.length - 6) {
          const imageOpen = tokens[index];
          const imageInline = tokens[index + 1];
          const imageClose = tokens[index + 2];

          const captionOpen = tokens[index + 3];
          const captionInline = tokens[index + 4];
          const captionClose = tokens[index + 5];

          const validImageParagraph =
            imageOpen.type === "paragraph_open" &&
            isImageOnlyInline(imageInline) &&
            imageClose.type === "paragraph_close";

          const validCaptionParagraph =
            captionOpen.type === "paragraph_open" &&
            captionInline.type === "inline" &&
            captionClose.type === "paragraph_close";

          if (
            !validImageParagraph ||
            !validCaptionParagraph
          ) {
            index++;
            continue;
          }

          const captionMatch =
            captionInline.content.match(
              /^:caption\[([^\]\r\n]+)\]$/
            );

          if (!captionMatch) {
            index++;
            continue;
          }

          const imageMap = imageOpen.map;
          const captionMap = captionOpen.map;

          if (
            !imageMap ||
            !captionMap ||
            captionMap[0] - imageMap[1] > 1
          ) {
            index++;
            continue;
          }

          const imageToken =
            imageInline.children[0];

          const figureToken = new state.Token(
            "v5_figure",
            "",
            0
          );

          figureToken.block = true;

          figureToken.meta = {
            imageToken,
            caption: captionMatch[1]
          };

          figureToken.map = [
            imageMap[0],
            captionMap[1]
          ];

          tokens.splice(
            index,
            6,
            figureToken
          );

          index++;
        }
      }
    );

    md.renderer.rules.v5_figure =
      function (
        tokens,
        index,
        options,
        env,
        self
      ) {
        const meta = tokens[index].meta;

        const imageHtml = self.renderInline(
          [meta.imageToken],
          options,
          env
        );

        const caption = escapeHtml(
          meta.caption
        );

        return [
          '<figure class="v5-figure">',
          imageHtml,
          "<figcaption>",
          caption,
          "</figcaption>",
          "</figure>\n"
        ].join("");
      };
  }

  function parseDetailsOpening(line) {
    const match = line.match(
      /^:::details(?:[ \t]+(.+))?$/
    );

    if (!match) {
      return null;
    }

    return {
      summary:
        match[1]?.trim() ||
        "Additional information"
    };
  }

  function findDetailsClosing(
    state,
    startLine,
    endLine
  ) {
    let depth = 1;

    for (
      let line = startLine + 1;
      line < endLine;
      line++
    ) {
      const text = getLine(
        state,
        line
      ).trim();

      if (parseDetailsOpening(text)) {
        depth++;

        if (depth > MAX_DETAILS_DEPTH) {
          return -1;
        }
      } else if (text === ":::") {
        depth--;

        if (depth === 0) {
          return line;
        }
      }
    }

    return -1;
  }

  function installDetailsRule(md) {
    md.block.ruler.before(
      "fence",
      "v5_details",
      function (state, startLine, endLine, silent) {
        if (
          state.sCount[startLine] <
          state.blkIndent
        ) {
          return false;
        }

        const opening = parseDetailsOpening(
          getLine(state, startLine).trim()
        );

        if (!opening) {
          return false;
        }

        const closingLine =
          findDetailsClosing(
            state,
            startLine,
            endLine
          );

        if (closingLine < 0) {
          return false;
        }

        if (silent) {
          return true;
        }

        const content = state.getLines(
          startLine + 1,
          closingLine,
          state.blkIndent,
          false
        );

        const token = state.push(
          "v5_details",
          "",
          0
        );

        token.block = true;

        token.meta = {
          summary: opening.summary,
          content
        };

        token.map = [
          startLine,
          closingLine + 1
        ];

        state.line = closingLine + 1;

        return true;
      }
    );

    md.renderer.rules.v5_details =
      function (
        tokens,
        index,
        options,
        env
      ) {
        const meta = tokens[index].meta;

        const depth =
          Number(env.__v5DetailsDepth || 0);

        if (depth >= MAX_DETAILS_DEPTH) {
          return (
            '<p class="v5-details-error">' +
            escapeHtml(meta.content) +
            "</p>\n"
          );
        }

        const nestedEnv = Object.assign(
          {},
          env,
          {
            __v5DetailsDepth: depth + 1
          }
        );

        const contentHtml = md.render(
          meta.content,
          nestedEnv
        );

        return [
          '<details class="v5-details">',
          "<summary>",
          escapeHtml(meta.summary),
          "</summary>",
          contentHtml,
          "</details>\n"
        ].join("");
      };
  }

  function installHighlight(md, hljs) {
    if (
      !hljs ||
      typeof hljs.highlight !== "function" ||
      typeof hljs.getLanguage !== "function"
    ) {
      throw new Error(
        "highlight.js is unavailable."
      );
    }

    md.options.highlight = function (
      code,
      language
    ) {
      const escaped = escapeHtml(code);

      if (
        !language ||
        !hljs.getLanguage(language)
      ) {
        return escaped;
      }

      try {
        return hljs.highlight(
          code,
          {
            language,
            ignoreIllegals: true
          }
        ).value;
      } catch {
        return escaped;
      }
    };
  }

  function installMarkdownExtensions(md) {
    if (!md || !md.block || !md.core) {
      throw new Error(
        "A valid markdown-it instance is required."
      );
    }

    const vendor = global.V5MarkdownVendor;

    if (!vendor) {
      throw new Error(
        "V5MarkdownVendor is not loaded."
      );
    }

    installYouTubeRule(md);
    installCaptionRule(md);
    installDetailsRule(md);

    if (typeof vendor.katex === "function") {
      md.use(vendor.katex);
    } else {
      throw new Error(
        "KaTeX Markdown plugin is unavailable."
      );
    }

    installHighlight(md, vendor.hljs);

    return md;
  }

  function initializeYouTubeEmbeds(container) {
    if (
      !container ||
      typeof container.addEventListener !==
        "function"
    ) {
      return function () {};
    }

    const previousCleanup =
      activeYouTubeHandlers.get(container);

    if (previousCleanup) {
      previousCleanup();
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
        ".v5-youtube__play"
      );

      if (
        !button ||
        !container.contains(button)
      ) {
        return;
      }

      const wrapper = button.closest(
        ".v5-youtube"
      );

      if (!wrapper) {
        return;
      }

      const videoId =
        wrapper.dataset.v5YoutubeId;

      const embedUrl =
        buildYouTubeEmbedUrl(videoId);

      if (!embedUrl) {
        return;
      }

      const iframe =
        global.document.createElement(
          "iframe"
        );

      iframe.src = embedUrl;

      iframe.title =
        "YouTube video player";

      iframe.loading = "lazy";

      iframe.referrerPolicy =
        "strict-origin-when-cross-origin";

      iframe.setAttribute(
        "allow",
        "encrypted-media; picture-in-picture; fullscreen"
      );

      iframe.setAttribute(
        "sandbox",
        "allow-scripts allow-same-origin allow-presentation"
      );

      iframe.allowFullscreen = true;

      button.replaceWith(iframe);
    }

    container.addEventListener(
      "click",
      handleClick
    );

    let active = true;

    function cleanup() {
      if (!active) {
        return;
      }

      active = false;

      container.removeEventListener(
        "click",
        handleClick
      );

      if (
        activeYouTubeHandlers.get(container) ===
        cleanup
      ) {
        activeYouTubeHandlers.delete(
          container
        );
      }
    }

    activeYouTubeHandlers.set(
      container,
      cleanup
    );

    return cleanup;
  }

  global.V5MarkdownExtensions =
    Object.freeze({
      install: installMarkdownExtensions,
      parseYouTubeVideoId,
      buildYouTubeEmbedUrl,
      buildYouTubeWatchUrl,
      initializeYouTubeEmbeds
    });

})(window);
