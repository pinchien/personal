/**
 * Angel Chien V5
 * Phase 5C - Markdown Alerts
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
 * Requires markdown-it instance.
 * No DOM observer or global text replacement.
 */

(function (global) {
  "use strict";

  const ALERT_TYPES = Object.freeze({
    NOTE: {
      label: "Note",
      zh: "注意",
      color: "#0969da"
    },
    TIP: {
      label: "Tip",
      zh: "建議",
      color: "#1a7f37"
    },
    IMPORTANT: {
      label: "Important",
      zh: "重要",
      color: "#8250df"
    },
    WARNING: {
      label: "Warning",
      zh: "警告",
      color: "#9a6700"
    },
    CAUTION: {
      label: "Caution",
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
    if (typeof value !== "string") return null;

    const match = value.trim().match(TYPE_PATTERN);

    return match
      ? match[1].toUpperCase()
      : null;
  }

  function getLabel(type, language) {
    const config = ALERT_TYPES[type];

    if (!config) return "";

    return language === "zh"
      ? config.zh
      : config.label;
  }

  function makeAlertOpen(type, language) {
    const label = escapeHtml(
      getLabel(type, language)
    );

    const safeType = type.toLowerCase();

    return [
      '<aside class="insights-md-alert ',
      'insights-md-alert--',
      safeType,
      '" data-alert-type="',
      safeType,
      '" role="note">',
      '<div class="insights-md-alert__title">',
      label,
      "</div>",
      '<div class="insights-md-alert__body">'
    ].join("");
  }

  function makeAlertClose() {
    return "</div></aside>";
  }

  function isWhitespaceToken(token) {
    return (
      token &&
      token.type === "inline" &&
      token.content.trim() === ""
    );
  }

  function installStandardAlerts(md, language) {
    md.core.ruler.after(
      "inline",
      "v5_standard_alerts",
      function (state) {
        const tokens = state.tokens;

        for (let i = 0; i < tokens.length; i++) {
          const token = tokens[i];

          if (
            !token ||
            token.type !== "blockquote_open"
          ) {
            continue;
          }

          const paragraphOpen = tokens[i + 1];
          const inline = tokens[i + 2];
          const paragraphClose = tokens[i + 3];

          if (
            !paragraphOpen ||
            !inline ||
            !paragraphClose ||
            paragraphOpen.type !== "paragraph_open" ||
            inline.type !== "inline" ||
            paragraphClose.type !== "paragraph_close"
          ) {
            continue;
          }

          const lines = inline.content.split(/\r?\n/);

          const type = getAlertType(lines[0]);

          if (!type) continue;

          const remaining = lines.slice(1).join("\n");

          if (remaining.trim()) {
            inline.content = remaining;
            inline.children = [];

            state.md.inline.parse(
              remaining,
              state.md,
              state.env,
              inline.children
            );
          } else {
            tokens.splice(i + 1, 3);
          }

          const opening = new state.Token(
            "html_block",
            "",
            0
          );

          opening.content = makeAlertOpen(
            type,
            language
          );

          tokens[i] = opening;

          let depth = 1;

          for (let j = i + 1; j < tokens.length; j++) {
            if (
              tokens[j].type === "blockquote_open"
            ) {
              depth++;
            }

            if (
              tokens[j].type === "blockquote_close"
            ) {
              depth--;

              if (depth === 0) {
                const closing = new state.Token(
                  "html_block",
                  "",
                  0
                );

                closing.content = makeAlertClose();

                tokens[j] = closing;
                break;
              }
            }
          }
        }
      }
    );
  }

  function installLegacyAlerts(md, language) {
    md.block.ruler.before(
      "paragraph",
      "v5_legacy_alerts",
      function (state, startLine, endLine, silent) {
        const start =
          state.bMarks[startLine] +
          state.tShift[startLine];

        const end = state.eMarks[startLine];

        const marker = state.src
          .slice(start, end)
          .trim();

        const type = getAlertType(marker);

        if (!type) return false;

        let closingLine = startLine + 1;

        while (closingLine < endLine) {
          if (state.isEmpty(closingLine)) {
            break;
          }

          closingLine++;
        }

        if (closingLine === startLine + 1) {
          return false;
        }

        if (silent) return true;

        const opening = state.push(
          "v5_alert_open",
          "",
          1
        );

        opening.meta = { type };

        state.md.block.tokenize(
          state,
          startLine + 1,
          closingLine
        );

        state.push(
          "v5_alert_close",
          "",
          -1
        );

        state.line = closingLine;

        return true;
      }
    );

    md.renderer.rules.v5_alert_open =
      function (tokens, index) {
        return makeAlertOpen(
          tokens[index].meta.type,
          language
        );
      };

    md.renderer.rules.v5_alert_close =
      function () {
        return makeAlertClose();
      };
  }

  function installMarkdownAlerts(
    md,
    options = {}
  ) {
    if (!md || !md.block || !md.core) {
      throw new Error(
        "A valid markdown-it instance is required."
      );
    }

    const language =
      options.language === "zh"
        ? "zh"
        : "en";

    installLegacyAlerts(md, language);
    installStandardAlerts(md, language);

    return md;
  }

  global.V5MarkdownAlerts = Object.freeze({
    install: installMarkdownAlerts,
    types: ALERT_TYPES
  });

})(window);
