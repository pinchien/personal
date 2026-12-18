/**
 * Angel Chien V5
 * Phase 5C - B1-4D Integration Checks
 *
 * Run:
 * node --test tests/markdown/v5-integration-check.mjs
 *
 * Requirements:
 * - Node.js 24
 * - jsdom
 * - Built V5MarkdownVendor bundle
 *
 * This test does not modify production files.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../.."
);

const ID = "dQw4w9WgXcQ";

const scriptFiles = [
  "assets/vendor/v5-markdown-vendor.js",
  "assets/v5-markdown-extensions.js",
  "assets/v5-markdown-alerts.js",
  "assets/v5-markdown-renderer.js"
];

async function createEnvironment() {
  const dom = new JSDOM(
    "<!doctype html><html><body>" +
      '<main id="article"></main>' +
    "</body></html>",
    {
      url: "https://pinchien.github.io/personal/insights/#/transformation/1001",
      runScripts: "dangerously",
      pretendToBeVisual: true
    }
  );

  const { window } = dom;

  window.matchMedia = () => ({
    matches: true,
    addListener() {},
    removeListener() {}
  });

  window.HTMLElement.prototype.scrollIntoView =
    function () {};

  for (const relativePath of scriptFiles) {
    const code = await readFile(
      path.join(root, relativePath),
      "utf8"
    );

    const script = window.document.createElement("script");

    script.textContent = code;
  
    window.document.body.appendChild(script);
  }

  assert.ok(
    window.V5MarkdownVendor,
    "Vendor bundle missing"
  );

  assert.ok(
    window.V5MarkdownExtensions,
    "Extensions missing"
  );

  assert.ok(
    window.V5MarkdownAlerts,
    "Alerts missing"
  );

  assert.ok(
    window.V5MarkdownRenderer,
    "Renderer missing"
  );

  return {
    dom,
    window,
    renderer: window.V5MarkdownRenderer,
    extensions: window.V5MarkdownExtensions,
    container: window.document.getElementById("article")
  };
}

async function withEnvironment(callback) {
  const environment = await createEnvironment();

  try {
    await callback(environment);
  } finally {
    environment.dom.window.close();
  }
}

function parseHtml(window, html) {
  const template = window.document.createElement("template");
  template.innerHTML = html;
  return template.content;
}

test("BASIC-01: headings and formatting", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      "# Heading\n\n**Bold** and *italic*."
    );

    const root = parseHtml(window, html);

    assert.equal(
      root.querySelector("h1")?.textContent,
      "Heading"
    );

    assert.equal(
      root.querySelector("strong")?.textContent,
      "Bold"
    );

    assert.equal(
      root.querySelector("em")?.textContent,
      "italic"
    );
  });
});

test("BASIC-02: lists and tables", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      "- First\n- Second\n\n" +
      "| A | B |\n|---|---|\n| 1 | 2 |"
    );

    const root = parseHtml(window, html);

    assert.equal(
      root.querySelectorAll("li").length,
      2
    );

    assert.ok(root.querySelector("table"));
  });
});

test("EXT-01: emoji", async () => {
  await withEnvironment(({ renderer }) => {
    const html = renderer.render(":smile:");

    assert.ok(
      html.includes("😄") ||
      html.includes("😃") ||
      html.includes("😺") === false &&
      /[\u{1F600}-\u{1F64F}]/u.test(html),
      "Emoji shortcode was not converted"
    );
  });
});

test("ALERT-01: all five standard alerts", async () => {
  await withEnvironment(({ renderer, window }) => {
    const types = [
      "NOTE",
      "TIP",
      "IMPORTANT",
      "WARNING",
      "CAUTION"
    ];

    for (const type of types) {
      const html = renderer.render(
        `> [!${type}]\n> Alert content.`
      );

      const root = parseHtml(window, html);

      assert.ok(
        root.querySelector(
          `.insights-md-alert--${type.toLowerCase()}`
        ),
        `${type} alert missing`
      );

      assert.match(html, /Alert content/);
    }
  });
});

test("ALERT-02: legacy alert stops at blank line", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      "[!TIP]\nHelpful advice.\n\nNormal paragraph."
    );

    const root = parseHtml(window, html);

    const alert = root.querySelector(
      ".insights-md-alert--tip"
    );

    assert.ok(alert);
    assert.match(alert.textContent, /Helpful advice/);

    assert.doesNotMatch(
      alert.textContent,
      /Normal paragraph/
    );

    assert.match(html, /Normal paragraph/);
  });
});

test("ALERT-03: fenced alert marker remains code", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      "```\n[!TIP]\nNot an alert\n```"
    );

    const root = parseHtml(window, html);

    assert.equal(
      root.querySelectorAll(".insights-md-alert").length,
      0
    );

    assert.match(html, /\[!TIP\]/);
  });
});

test("FIGURE-01: image caption", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      "![Framework](../../assets/insights/images/framework.png)\n\n" +
      ":caption[Technology and business alignment]"
    );

    const root = parseHtml(window, html);
    const figure = root.querySelector("figure.v5-figure");

    assert.ok(figure, "Figure missing");
    assert.ok(figure.querySelector("img"));

    assert.match(
      figure.querySelector("figcaption")?.textContent ?? "",
      /Technology and business alignment/
    );
  });
});

test("FIGURE-02: caption without image is not figure", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      ":caption[Standalone text]"
    );

    const root = parseHtml(window, html);

    assert.equal(
      root.querySelectorAll("figure").length,
      0
    );
  });
});

test("DETAILS-01: details block", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      ":::details More information\n\n" +
      "Hidden content.\n\n:::"
    );

    const root = parseHtml(window, html);
    const details = root.querySelector("details.v5-details");

    assert.ok(details);
    assert.equal(
      details.querySelector("summary")?.textContent,
      "More information"
    );

    assert.match(details.textContent, /Hidden content/);
  });
});

test("DETAILS-02: nested details", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      ":::details Outer\n\n" +
      "Outer text.\n\n" +
      ":::details Inner\n\n" +
      "Inner text.\n\n" +
      ":::\n\n" +
      ":::"
    );

    const root = parseHtml(window, html);

    assert.equal(
      root.querySelectorAll("details.v5-details").length,
      2
    );
  });
});

test("DETAILS-03: unclosed details does not swallow article", async () => {
  await withEnvironment(({ renderer }) => {
    const html = renderer.render(
      ":::details Unclosed\n\nArticle text."
    );

    assert.match(html, /Article text/);
    assert.doesNotMatch(html, /<details\b/i);
  });
});

test("YT-01: supported YouTube formats", async () => {
  await withEnvironment(({ extensions }) => {
    const valid = [
      ID,
      `https://www.youtube.com/watch?v=${ID}`,
      `https://youtu.be/${ID}`,
      `https://www.youtube.com/shorts/${ID}`,
      `https://www.youtube.com/embed/${ID}`,
      `https://www.youtube.com/live/${ID}`,
      `https://m.youtube.com/watch?v=${ID}`
    ];

    for (const input of valid) {
      assert.equal(
        extensions.parseYouTubeVideoId(input),
        ID,
        `Failed: ${input}`
      );
    }
  });
});

test("YT-02: rejects unsafe YouTube URLs", async () => {
  await withEnvironment(({ extensions }) => {
    const invalid = [
      "javascript:alert(1)",
      `http://www.youtube.com/watch?v=${ID}`,
      `https://youtube.com.evil.com/watch?v=${ID}`,
      `https://www.youtube.com/watch?v=${ID}&v=aaaaaaaaaaa`,
      `https://user:pass@www.youtube.com/watch?v=${ID}`,
      `https://www.youtube.com:8443/watch?v=${ID}`,
      "https://youtu.be/invalid"
    ];

    for (const input of invalid) {
      assert.equal(
        extensions.parseYouTubeVideoId(input),
        null,
        `Unsafe URL accepted: ${input}`
      );
    }
  });
});

test("YT-03: renders click-to-load placeholder", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      `::youtube[https://www.youtube.com/watch?v=${ID}]`
    );

    const root = parseHtml(window, html);

    assert.ok(root.querySelector(".v5-youtube"));
    assert.ok(root.querySelector(".v5-youtube__play"));

    assert.equal(
      root.querySelectorAll("iframe").length,
      0
    );
  });
});

test("YT-04: clicking creates controlled iframe", async () => {
  await withEnvironment(({ renderer, window, container }) => {
    const cleanup = renderer.renderInto(
      container,
      `::youtube[${ID}]`
    );

    const button = container.querySelector(
      ".v5-youtube__play"
    );

    assert.ok(button);

    button.click();

    const iframe = container.querySelector("iframe");

    assert.ok(iframe);

    assert.equal(
      iframe.getAttribute("src"),
      `https://www.youtube-nocookie.com/embed/${ID}`
    );

    cleanup();
  });
});

test("MATH-01: inline and block KaTeX", async () => {
  await withEnvironment(({ renderer }) => {
    const html = renderer.render(
      "Inline $E=mc^2$\n\n" +
      "$$\nE=mc^2\n$$"
    );

    assert.match(html, /katex/);
    assert.match(html, /katex-display/);
  });
});

test("CODE-01: code is escaped, not executed", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      "```html\n<script>alert(1)</script>\n```"
    );

    const root = parseHtml(window, html);

    assert.equal(
      root.querySelectorAll("script").length,
      0
    );

    assert.match(
      root.querySelector("code")?.textContent ?? "",
      /<script>alert\(1\)<\/script>/
    );
  });
});

test("SEC-01: raw script cannot execute", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      '<script>alert("XSS")</script>'
    );

    const root = parseHtml(window, html);

    assert.equal(
      root.querySelectorAll("script").length,
      0
    );
  });
});

test("SEC-02: javascript links are blocked", async () => {
  await withEnvironment(({ renderer, window }) => {
    const html = renderer.render(
      "[Click](javascript:alert%281%29)"
    );

    const root = parseHtml(window, html);

    assert.equal(
      root.querySelectorAll('a[href^="javascript:"]').length,
      0
    );
  });
});

test("ROUTE-01: footnote navigation preserves hash", async () => {
  await withEnvironment(({ renderer, window, container }) => {
    const originalHash = window.location.hash;

    const cleanup = renderer.renderInto(
      container,
      "Reference.[^1]\n\n[^1]: Footnote content."
    );

    const anchor = container.querySelector(
      "[data-v5-footnote-target]"
    );

    assert.ok(anchor, "Footnote navigation missing");

    anchor.click();

    assert.equal(
      window.location.hash,
      originalHash
    );

    cleanup();
  });
});

test("LIFE-01: repeated rendering remains functional", async () => {
  await withEnvironment(({ renderer, window, container }) => {
    const firstCleanup = renderer.renderInto(
      container,
      `::youtube[${ID}]`
    );

    const secondCleanup = renderer.renderInto(
      container,
      `::youtube[${ID}]`
    );

    const button = container.querySelector(
      ".v5-youtube__play"
    );

    assert.ok(button);

    button.click();

    assert.equal(
      container.querySelectorAll("iframe").length,
      1
    );

    firstCleanup();
    secondCleanup();
  });
});
