#!/usr/bin/env python3
"""
Angel Chien V5
Insights Structure Validation
Phase 5C - C6-Fix-1

Validates:
- Insights V3 architecture
- Phase 5A / 5B integration
- Phase 5C Markdown integration
- Script loading order
- Required CSS references
- Published article filtering
- Required build files

This is a static structure check.

It does not replace:
- JavaScript syntax validation
- Markdown integration tests
- Browser acceptance testing
- Security scanning
"""

from html.parser import HTMLParser
from pathlib import Path
import re
import sys


ROOT = Path(__file__).resolve().parents[1]

INSIGHTS_JS = ROOT / "assets" / "insights.js"
INSIGHTS_HTML = ROOT / "insights" / "index.html"

ASSETS = ROOT / "assets"
SCRIPTS = ROOT / "scripts"

ERRORS = []


class InsightsHTMLParser(HTMLParser):
    """Collect script and stylesheet references."""

    def __init__(self):
        super().__init__()
        self.scripts = []
        self.stylesheets = []

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)

        if tag == "script":
            source = attributes.get("src")

            if source:
                self.scripts.append(source)

        elif tag == "link":
            if attributes.get("rel") == "stylesheet":
                href = attributes.get("href")

                if href:
                    self.stylesheets.append(href)


def check(condition, message):
    if condition:
        print(f"PASS: {message}")
    else:
        ERRORS.append(message)
        print(f"FAIL: {message}")


def read_required_file(path):
    if not path.is_file():
        ERRORS.append(
            f"Required file missing: {path.relative_to(ROOT)}"
        )
        return ""

    return path.read_text(encoding="utf-8")


def contains_pattern(text, pattern):
    return re.search(
        pattern,
        text,
        flags=re.MULTILINE
    ) is not None


def check_required_files():
    print("\n=== Required Files ===")

    required = [
        "index.html",
        "insights/index.html",

        "assets/insights.js",
        "assets/insights.css",

        "assets/v5-insights-premium.css",

        "assets/v5-featured-insights.js",
        "assets/v5-reading-progress.js",
        "assets/v5-article-toc.js",
        "assets/v5-back-to-top.js",

        "assets/v5-markdown-vendor-entry.js",
        "assets/v5-markdown-extensions.js",
        "assets/v5-markdown-alerts.js",
        "assets/v5-markdown-renderer.js",
        "assets/v5-markdown-content.css",

        "assets/article-views.js",

        "scripts/build_insights.py",
        "scripts/build-v5-markdown.mjs",
        "scripts/build-v5-markdown-assets.mjs",
        "scripts/check-v5-markdown-build.mjs",

        "tests/markdown/v5-integration-check.mjs",

        "package.json",
        "package-lock.json",
    ]

    for relative in required:
        path = ROOT / relative

        check(
            path.is_file(),
            f"Required file exists: {relative}"
        )


def check_insights_core(js):
    print("\n=== Insights V3 Core ===")

    checks = [
        (
            "topics",
            r"\bconst\s+topics\s*="
        ),
        (
            "language switching",
            r"langBtn\.addEventListener"
        ),
        (
            "Hash routing",
            r"hashchange"
        ),
        (
            "route function",
            r"function\s+route\s*\("
        ),
        (
            "article variants",
            r"function\s+variants\s*\("
        ),
        (
            "topics page",
            r"function\s+topicsPage\s*\("
        ),
        (
            "article list",
            r"function\s+listPage\s*\("
        ),
        (
            "article page",
            r"function\s+articlePage\s*\("
        ),
        (
            "main render lifecycle",
            r"function\s+render\s*\("
        ),
        (
            "Insights manifest",
            r"insights-manifest\.json"
        ),
    ]

    for name, pattern in checks:
        check(
            contains_pattern(js, pattern),
            f"Insights core: {name}"
        )


def check_phase5a(js):
    print("\n=== Phase 5A ===")

    checks = [
        (
            "Featured Insights",
            "V5FeaturedInsights"
        ),
        (
            "Featured selection",
            "selectFeatured"
        ),
        (
            "Featured rendering",
            "renderFeatured"
        ),
        (
            "Reading Progress",
            "V5ReadingProgress"
        ),
        (
            "Reading Progress start",
            "startProgress"
        ),
        (
            "Reading Progress cleanup",
            "stopProgress"
        ),
    ]

    for name, marker in checks:
        check(
            marker in js,
            f"Phase 5A: {name}"
        )


def check_phase5b(js):
    print("\n=== Phase 5B ===")

    checks = [
        (
            "Article TOC",
            "V5ArticleTOC"
        ),
        (
            "TOC heading extraction",
            "extractHeadings"
        ),
        (
            "TOC rendering",
            "renderTOC"
        ),
        (
            "TOC event binding",
            "bindTOC"
        ),
        (
            "Back to Top",
            "V5BackToTop"
        ),
        (
            "Back to Top creation",
            "createButton"
        ),
        (
            "Back to Top cleanup",
            "removeButton"
        ),
        (
            "Native Share",
            "navigator.share"
        ),
        (
            "Related Articles",
            "relatedArticles"
        ),
    ]

    for name, marker in checks:
        check(
            marker in js,
            f"Phase 5B: {name}"
        )


def check_phase5c(js):
    print("\n=== Phase 5C ===")

    checks = [
        (
            "Unified Markdown Renderer",
            "V5MarkdownRenderer"
        ),
        (
            "Markdown renderInto",
            "renderInto"
        ),
        (
            "Markdown cleanup",
            "markdownCleanup"
        ),
        (
            "Article cleanup",
            "cleanupArticle"
        ),
        (
            "Markdown preparation",
            "prepareMarkdownBody"
        ),
        (
            "Markdown rendering integration",
            "renderArticleMarkdown"
        ),
        (
            "Published article filter",
            "isPublished"
        ),
        (
            "Published article collection",
            "publishedArticles"
        ),
    ]

    for name, marker in checks:
        check(
            marker in js,
            f"Phase 5C: {name}"
        )

    # The old lightweight parser must not be
    # required by the new architecture.
    check(
        not contains_pattern(
            js,
            r"function\s+markdown\s*\("
        ),
        "Legacy Markdown parser removed"
    )

    check(
        contains_pattern(
            js,
            r"status\s*===\s*[\"']published[\"']"
        ),
        "Published status explicitly checked"
    )


def check_html_structure(html):
    print("\n=== HTML Structure ===")

    check(
        contains_pattern(
            html,
            r'<main\b[^>]*\bid=["\']main["\']'
        ),
        "Insights main container exists"
    )

    check(
        contains_pattern(
            html,
            r'\bid=["\']langBtn["\']'
        ),
        "Language button exists"
    )

    check(
        contains_pattern(
            html,
            r'\bid=["\']homeLink["\']'
        ),
        "Home link exists"
    )


def check_script_order(parser):
    print("\n=== JavaScript Loading Order ===")

    expected = [
        "../assets/vendor/v5-markdown-vendor.js",

        "../assets/v5-markdown-extensions.js",
        "../assets/v5-markdown-alerts.js",
        "../assets/v5-markdown-renderer.js",

        "../assets/v5-featured-insights.js",
        "../assets/v5-reading-progress.js",
        "../assets/v5-article-toc.js",
        "../assets/v5-back-to-top.js",

        "../assets/insights.js",
        "../assets/article-views.js",
    ]

    actual = parser.scripts

    for source in expected:
        check(
            source in actual,
            f"Script loaded: {source}"
        )

    positions = [
        actual.index(source)
        for source in expected
        if source in actual
    ]

    check(
        len(positions) == len(expected)
        and positions == sorted(positions),
        "Scripts follow the required loading order"
    )

    check(
        "../assets/markdown-alerts.js" not in actual,
        "Legacy Markdown Alerts is not loaded"
    )


def check_stylesheets(parser):
    print("\n=== CSS Loading ===")

    expected = [
        "../assets/insights.css",
        "../assets/v5-insights-premium.css",

        "../assets/vendor/katex/katex.min.css",
        "../assets/vendor/highlight/highlight.css",

        "../assets/v5-markdown-content.css",
    ]

    for stylesheet in expected:
        check(
            stylesheet in parser.stylesheets,
            f"Stylesheet referenced: {stylesheet}"
        )


def check_markdown_modules():
    print("\n=== Markdown Modules ===")

    extensions = read_required_file(
        ASSETS / "v5-markdown-extensions.js"
    )

    alerts = read_required_file(
        ASSETS / "v5-markdown-alerts.js"
    )

    renderer = read_required_file(
        ASSETS / "v5-markdown-renderer.js"
    )

    module_checks = [
        (
            "Extensions global API",
            "V5MarkdownExtensions" in extensions
        ),
        (
            "YouTube URL parser",
            "parseYouTubeVideoId" in extensions
        ),
        (
            "YouTube cleanup",
            "initializeYouTubeEmbeds" in extensions
        ),
        (
            "Caption extension",
            "v5_caption" in extensions
        ),
        (
            "Details extension",
            "v5_details" in extensions
        ),
        (
            "Alerts global API",
            "V5MarkdownAlerts" in alerts
        ),
        (
            "Renderer global API",
            "V5MarkdownRenderer" in renderer
        ),
        (
            "DOMPurify integration",
            "sanitize" in renderer
        ),
        (
            "Renderer cleanup",
            "cleanupFootnotes" in renderer
        ),
        (
            "Renderer YouTube cleanup",
            "cleanupYouTube" in renderer
        ),
    ]

    for name, result in module_checks:
        check(
            result,
            f"Markdown module: {name}"
        )


def main():
    print("Angel Chien V5 Insights Structure Validation")
    print("=" * 48)

    js = read_required_file(INSIGHTS_JS)
    html = read_required_file(INSIGHTS_HTML)

    parser = InsightsHTMLParser()
    parser.feed(html)

    check_required_files()

    if js:
        check_insights_core(js)
        check_phase5a(js)
        check_phase5b(js)
        check_phase5c(js)

    if html:
        check_html_structure(html)
        check_script_order(parser)
        check_stylesheets(parser)

    check_markdown_modules()

    print("\n" + "=" * 48)

    if ERRORS:
        print(
            f"FAILED: {len(ERRORS)} structure check(s)"
        )

        for error in ERRORS:
            print(f" - {error}")

        return 1

    print("SUCCESS: All V5 structure checks passed.")

    return 0


if __name__ == "__main__":
    sys.exit(main())
