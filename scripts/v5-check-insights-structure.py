from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[1]

insights_js = ROOT / "assets" / "insights.js"
insights_html = ROOT / "insights" / "index.html"
manifest_file = ROOT / "data" / "insights-manifest.json"

# Check required files
for path in [insights_js, insights_html, manifest_file]:
    assert path.exists(), f"Missing file: {path}"

js = insights_js.read_text(encoding="utf-8")
html = insights_html.read_text(encoding="utf-8")

# Check essential Insights functions
required_functions = [
    "function route(",
    "function variants(",
    "function topicsPage(",
    "function listPage(",
    "function articlePage(",
    "function render("
]

for function in required_functions:
    assert function in js, f"Missing function: {function}"

# Check bilingual support
assert "lang" in js
assert "zh" in js
assert "en" in js

# Check Hash routing
assert "location.hash" in js
assert "hashchange" in js

# Check Markdown rendering
assert "function markdown(" in js

# Check HTML script reference
assert "../assets/insights.js" in html

# Check generated article manifest
data = json.loads(manifest_file.read_text(encoding="utf-8"))
articles = data.get("articles", [])

assert isinstance(articles, list)

# Check article identity fields
for article in articles:
    for field in ["id", "code", "topic", "lang", "body"]:
        assert field in article, f"Missing {field}"

print("[PASS] Insights required files")
print("[PASS] Insights JavaScript structure")
print("[PASS] Bilingual and Hash routing references")
print("[PASS] Markdown renderer reference")
print("[PASS] Article manifest structure")
