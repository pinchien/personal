/**
 * Angel Chien V5
 * Phase 5C - Markdown Alerts
 * Step B1-4B
 *
 * Supported:
 * NOTE, TIP, IMPORTANT, WARNING, CAUTION
 *
 * Standard:
 * > [!TIP]
 * > Content
 *
 * Legacy:
 * [!TIP]
 * Content
 *
 * Security:
 * - No DOM MutationObserver
 * - No raw user HTML attributes
 * - No whole-document regex replacement
 * - No location.hash changes
 *
 * Requires:
 * markdown-it instance
 */

(function (global) {
  "use strict";

  const ALERT_TYPES = Object.freeze({
    NOTE: {
      en: "Note",
      zh: "注意",
      color: "#0969da"
    },
    TIP: {
      en: "Tip",
      zh: "建議",
      color: "#1a7f37"
    },
    IMPORTANT: {
      en: "Important",
      zh: "重要",
      color: "#8250df"
    },
    WARNING: {
      en: "Warning",
      zh: "警告",
      color: "#9a6700"
    },
    CAUTION: {
      en: "Caution",
      zh: "小心",
      color: "#cf222e"
    }
  });

  const TYPE_PATTERN =
    /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]$/i;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getAlertType(value) {
    if (typeof value !== "string") {
      return null;
    }

    const match = value.trim().match(
      TYPE_PATTERN
    );

    return match
      ? match[1].toUpperCase()
      : null;
  }

  function normalizeLanguage(value) {
    return value === "zh" ? "zh" : "en";
  }

  function getLabel(type, language) {
    const config = ALERT_TYPES[type];

    if (!config) {
      return "";
    }

    return config[normalizeLanguage(language)];
  }

  function renderAlertOpen(type, language, source = "legacy") {
    const safeType = type.toLowerCase();
    const safeSource =
      source === "blockquote"
        ? "blockquote"
        : "legacy";
  
    const label = escapeHtml(
      getLabel(type, language)
    );
  
    return [
      '<aside class="insights-md-alert ',
      'insights-md-alert--',
      safeType,
      ' insights-md-alert--source-',
      safeSource,
      '" data-alert-type="',
      safeType,
      '" role="note">',
      '<div class="insights-md-alert__title">',
      label,
      "</div>",
      '<div class="insights-md-alert__body">'
    ].join("");
  }

  function renderAlertClose() {
    return "</div></aside>\n";
  }

  function makeToken(state, type, nesting, meta) {
    const token = new state.Token(
      type,
      "",
      nesting
    );

    token.block = true;

    if (meta) {
      token.meta = meta;
    }

    return token;
  }

  function getLine(state, lineNumber) {
    const start =
      state.bMarks[lineNumber] +
      state.tShift[lineNumber];

    const end = state.eMarks[lineNumber];

    return state.src.slice(start, end);
  }

    /**
   * Container alert:
   *
   * :::tip
   * Content
   * :::
   *
   * Supports NOTE, TIP, IMPORTANT,
   * WARNING and CAUTION.
   */
  function installContainerAlerts(md) {
    md.block.ruler.before(
      "paragraph",
      "v5_container_alert",
      function (state, startLine, endLine, silent) {
        if (
          state.sCount[startLine] <
          state.blkIndent
        ) {
          return false;
        }

        const marker = getLine(
          state,
          startLine
        ).trim();

        const match = marker.match(
          /^:::(NOTE|TIP|IMPORTANT|WARNING|CAUTION)$/i
        );

        if (!match) {
          return false;
        }

        const type = match[1].toUpperCase();

        let closeLine = startLine + 1;

        while (closeLine < endLine) {
          const line = getLine(
            state,
            closeLine
          ).trim();

          if (line === ":::") {
            break;
          }

          closeLine++;
        }

        // No closing marker: leave the source unchanged.
        if (closeLine >= endLine) {
          return false;
        }

        if (silent) {
          return true;
        }

        const content = state.getLines(
          startLine + 1,
          closeLine,
          state.blkIndent,
          false
        );

        const openToken = state.push(
          "v5_alert_open",
          "",
          1
        );

        openToken.block = true;
        openToken.meta = {
          type,
          source: "container"
        };

        const inlineToken = state.push(
          "inline",
          "",
          0
        );

        inlineToken.content = content.trim();
        inlineToken.children = [];

        state.md.inline.parse(
          inlineToken.content,
          state.md,
          state.env,
          inlineToken.children
        );

        const closeToken = state.push(
          "v5_alert_close",
          "",
          -1
        );

        closeToken.block = true;

        state.line = closeLine + 1;

        return true;
        },
      {
        alt: ["paragraph", "reference", "blockquote", "list"]
      }
    );
    
  }

  /**
   * Legacy alert:
   *
   * [!TIP]
   * Text
   *
   * Normal paragraph
   *
   * Ends at first blank line.
   */
  function installLegacyAlerts(md) {
    md.block.ruler.before(
      "paragraph",
      "v5_legacy_alert",
      function (state, startLine, endLine, silent) {
        if (
          state.sCount[startLine] <
          state.blkIndent
        ) {
          return false;
        }

        const marker = getLine(
          state,
          startLine
        ).trim();

        const type = getAlertType(marker);

        if (!type) {
          return false;
        }

        let contentEnd = startLine + 1;

        while (
          contentEnd < endLine &&
          !state.isEmpty(contentEnd)
        ) {
          contentEnd++;
        }

        if (contentEnd === startLine + 1) {
          return false;
        }

        if (silent) {
          return true;
        }

        const content = state.getLines(
          startLine + 1,
          contentEnd,
          state.blkIndent,
          false
        );

        const openToken = state.push(
          "v5_alert_open",
          "",
          1
        );

        openToken.block = true;
        openToken.meta = {
          type,
          source: "legacy"
        };

        const inlineToken = state.push(
          "inline",
          "",
          0
        );

        inlineToken.content = content.trimEnd();
        inlineToken.children = [];
        
        state.md.inline.parse(
          inlineToken.content,
          state.md,
          state.env,
          inlineToken.children
        );

        const closeToken = state.push(
          "v5_alert_close",
          "",
          -1
        );

        closeToken.block = true;

        state.line = contentEnd;

        return true;
      }
    );
  }

  /**
   * Standard GitHub-style alert:
   *
   * > [!TIP]
   * > Content
   *
   * Preserves original Markdown tokens.
   */
  function installStandardAlerts(md) {
    md.core.ruler.after(
      "inline",
      "v5_standard_alert",
      function (state) {
        const tokens = state.tokens;

        for (
          let index = 0;
          index < tokens.length;
          index++
        ) {
          const opening = tokens[index];

          if (
            opening.type !== "blockquote_open"
          ) {
            continue;
          }

          const paragraphOpen =
            tokens[index + 1];

          const inline =
            tokens[index + 2];

          const paragraphClose =
            tokens[index + 3];

          if (
            !paragraphOpen ||
            !inline ||
            !paragraphClose ||
            paragraphOpen.type !==
              "paragraph_open" ||
            inline.type !== "inline" ||
            paragraphClose.type !==
              "paragraph_close"
          ) {
            continue;
          }

          const lines = inline.content.split(
            /\r?\n/
          );

          const type = getAlertType(
            lines[0]
          );

          if (!type) {
            continue;
          }

          const remainingLines =
            lines.slice(1);

          const remainingContent =
            remainingLines.join("\n");

          if (remainingContent.trim()) {
            inline.content = remainingContent;

            inline.children = [];

            state.md.inline.parse(
              remainingContent,
              state.md,
              state.env,
              inline.children
            );
          } else {
            tokens.splice(
              index + 1,
              3
            );
          }

          opening.type =
            "v5_alert_open";

          opening.meta = {
            type,
            source: "blockquote"
          };

          let depth = 1;

          for (
            let cursor = index + 1;
            cursor < tokens.length;
            cursor++
          ) {
            const token = tokens[cursor];

            if (
              token.type ===
              "blockquote_open"
            ) {
              depth++;
            }

            if (
              token.type ===
              "blockquote_close"
            ) {
              depth--;

              if (depth === 0) {
                token.type =
                  "v5_alert_close";

                break;
              }
            }
          }
        }
      }
    );
  }

  function installMarkdownAlerts(
    md,
    options = {}
  ) {
    if (
      !md ||
      !md.block ||
      !md.core
    ) {
      throw new Error(
        "A valid markdown-it instance is required."
      );
    }

    const language = normalizeLanguage(
      options.language
    );

    installContainerAlerts(md);
    installLegacyAlerts(md);
    installStandardAlerts(md);

    md.renderer.rules.v5_alert_open =
      function (tokens, index) {
        const type =
          tokens[index].meta?.type;

        if (!ALERT_TYPES[type]) {
          return "";
        }

        return renderAlertOpen(
          type,
          language,
          tokens[index].meta?.source
        );

      };

    md.renderer.rules.v5_alert_close =
      function () {
        return renderAlertClose();
      };

    return md;
  }

  global.V5MarkdownAlerts =
    Object.freeze({
      install: installMarkdownAlerts,
      types: ALERT_TYPES,
      getAlertType
    });

})(window);
