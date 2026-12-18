/**
 * Angel Chien V5
 * Phase 5C - Markdown Extensions
 *
 * Features:
 * - YouTube URL parsing and safe embeds
 * - Figure captions
 * - Details blocks
 * - KaTeX
 * - Syntax highlighting
 *
 * Requires:
 * window.V5MarkdownVendor
 */

(function (global) {
  "use strict";

  const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

  const ALLOWED_YOUTUBE_HOSTS = new Set([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "www.youtube-nocookie.com"
  ]);

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function parseYouTubeVideoId(input) {
    if (typeof input !== "string") return null;

    const value = input.trim();

    if (!value || value.length > 2048) return null;

    if (VIDEO_ID_RE.test(value)) {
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

    if (url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (url.port || url.hash) return null;

    if (!ALLOWED_YOUTUBE_HOSTS.has(url.hostname)) {
      return null;
    }

    const path = url.pathname;
    let videoId = null;

    if (url.hostname === "youtu.be") {
      const match = path.match(
        /^\/([A-Za-z0-9_-]{11})\/?$/
      );

      videoId = match ? match[1] : null;
    } else if (path === "/watch") {
      const values = url.searchParams.getAll("v");

      if (values.length !== 1) return null;

      videoId = values[0];
    } else {
      const match = path.match(
        /^\/(shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/
      );

      videoId = match ? match[2] : null;
    }

    return videoId && VIDEO_ID_RE.test(videoId)
      ? videoId
      : null;
  }

  function buildYouTubeEmbedUrl(videoId) {
    if (!VIDEO_ID_RE.test(String(videoId))) {
      return null;
    }

    return (
      "https://www.youtube-nocookie.com/embed/" +
      videoId
    );
  }

  function renderYouTubePlaceholder(videoId) {
    const safeId = escapeHtml(videoId);

    const watchUrl =
      "https://www.youtube.com/watch?v=" + safeId;

    return [
      '<div class="v5-youtube" data-v5-youtube-id="' +
        safeId + '">',
      '<button type="button" class="v5-youtube__play">',
      "Load YouTube video",
      "</button>",
      '<a href="' + watchUrl +
        '" target="_blank" rel="noopener noreferrer">',
      "Open on YouTube",
      "</a>",
      "</div>"
    ].join("");
  }

  function installYouTubeRule(md) {
    md.block.ruler.before(
      "paragraph",
      "v5_youtube",
      function (state, startLine, endLine, silent) {
        const position = state.bMarks[startLine] +
          state.tShift[startLine];

        const maximum = state.eMarks[startLine];

        const line = state.src
          .slice(position, maximum)
          .trim();

        const match = line.match(
          /^::youtube\[([^\]\r\n]+)\]$/
        );

        if (!match) return false;

        const videoId = parseYouTubeVideoId(
          match[1]
        );

        if (!videoId) return false;
        if (silent) return true;

        const token = state.push(
          "v5_youtube",
          "",
          0
        );

        token.block = true;
        token.meta = { videoId };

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

  function installCaptionRule(md) {
    md.core.ruler.after(
      "inline",
      "v5_caption",
      function (state) {
        const tokens = state.tokens;

        for (let i = 0; i < tokens.length - 1; i++) {
          const current = tokens[i];

          if (
            current.type !== "inline" ||
            !current.children
          ) {
            continue;
          }

          const imageTokens =
            current.children.filter(
              token => token.type === "image"
            );

          if (
            imageTokens.length !== 1 ||
            current.children.length !== 1
          ) {
            continue;
          }

          const next = tokens[i + 1];

          if (
            !next ||
            next.type !== "paragraph_close"
          ) {
            continue;
          }

          const nextOpen = tokens[i + 2];
          const nextInline = tokens[i + 3];
          const nextClose = tokens[i + 4];

          if (
            !nextOpen ||
            !nextInline ||
            !nextClose ||
            nextOpen.type !== "paragraph_open" ||
            nextInline.type !== "inline" ||
            nextClose.type !== "paragraph_close"
          ) {
            continue;
          }

          const captionMatch =
            nextInline.content.match(
              /^:caption\[([^\]\r\n]+)\]$/
            );

          if (!captionMatch) continue;

          const image = imageTokens[0];

          const figureOpen = new state.Token(
            "html_block",
            "",
            0
          );

          figureOpen.content =
            '<figure class="v5-figure">';

          const figureClose = new state.Token(
            "html_block",
            "",
            0
          );

          figureClose.content =
            "</figure>";

          const captionToken = new state.Token(
            "html_block",
            "",
            0
          );

          captionToken.content =
            '<figcaption>' +
            escapeHtml(captionMatch[1]) +
            "</figcaption>";

          tokens.splice(
            i - 1,
            6,
            figureOpen,
            current,
            captionToken,
            figureClose
          );
        }
      }
    );
  }

  function installDetailsRule(md) {
    md.block.ruler.before(
      "fence",
      "v5_details",
      function (state, startLine, endLine, silent) {
        const start =
          state.bMarks[startLine] +
          state.tShift[startLine];

        const end = state.eMarks[startLine];

        const line = state.src
          .slice(start, end)
          .trim();

        const match = line.match(
          /^:::details(?:\s+(.+))?$/
        );

        if (!match) return false;
        if (silent) return true;

        let closingLine = -1;

        for (
          let lineNumber = startLine + 1;
          lineNumber < endLine;
          lineNumber++
        ) {
          const lineStart =
            state.bMarks[lineNumber] +
            state.tShift[lineNumber];

          const lineEnd =
            state.eMarks[lineNumber];

          const content = state.src
            .slice(lineStart, lineEnd)
            .trim();

          if (content === ":::") {
            closingLine = lineNumber;
            break;
          }
        }

        if (closingLine === -1) {
          return false;
        }

        const summary =
          match[1] || "Additional information";

        const openToken = state.push(
          "v5_details_open",
          "",
          1
        );

        openToken.meta = { summary };

        state.md.block.tokenize(
          state,
          startLine + 1,
          closingLine
        );

        state.push(
          "v5_details_close",
          "",
          -1
        );

        state.line = closingLine + 1;

        return true;
      }
    );

    md.renderer.rules.v5_details_open =
      function (tokens, index) {
        const summary = escapeHtml(
          tokens[index].meta.summary
        );

        return (
          '<details class="v5-details">' +
          "<summary>" +
          summary +
          "</summary>"
        );
      };

    md.renderer.rules.v5_details_close =
      function () {
        return "</details>";
      };
  }

  function installHighlight(md, hljs) {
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
    const vendor = global.V5MarkdownVendor;

    if (!vendor) {
      throw new Error(
        "V5MarkdownVendor is not loaded."
      );
    }

    installYouTubeRule(md);
    installCaptionRule(md);
    installDetailsRule(md);

    if (vendor.katex) {
      md.use(vendor.katex);
    }

    if (vendor.hljs) {
      installHighlight(md, vendor.hljs);
    }

    return md;
  }

  function initializeYouTubeEmbeds(container) {
    if (!container) return;

    container.addEventListener(
      "click",
      function (event) {
        const button = event.target.closest(
          ".v5-youtube__play"
        );

        if (!button) return;

        const wrapper = button.closest(
          ".v5-youtube"
        );

        if (!wrapper) return;

        const videoId = wrapper.dataset.v5YoutubeId;

        const url = buildYouTubeEmbedUrl(
          videoId
        );

        if (!url) return;

        const iframe = document.createElement(
          "iframe"
        );

        iframe.src = url;
        iframe.title = "YouTube video player";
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
    );
  }

  global.V5MarkdownExtensions = Object.freeze({
    install: installMarkdownExtensions,
    parseYouTubeVideoId,
    buildYouTubeEmbedUrl,
    initializeYouTubeEmbeds
  });

})(window);
