import json
from datetime import date
from pathlib import Path

manifest = Path("data/insights-manifest.json")

with manifest.open(encoding="utf-8") as f:
    data = json.load(f)

articles = data["articles"]

# Validate metadata and date formats
for article in articles:
    assert isinstance(article["code"], int), "Invalid article code"

    assert article["topic"] in {
        "transformation",
        "leadership",
        "ai",
        "governance"
    }, "Invalid topic"

    assert article["lang"] in {"en", "zh"}, "Invalid language"

    assert article["status"] in {
        "draft",
        "published"
    }, "Invalid status"

    uploaded = article.get("uploaded_at", "")
    if uploaded:
        date.fromisoformat(uploaded)

    published = article.get("published_at", "")
    if article["status"] == "published":
        assert published, "Published article missing date"

    if published:
        date.fromisoformat(published)

# Validate sorting: code descending, then upload date descending
def sort_key(article):
    uploaded = article.get("uploaded_at", "")
    upload_ordinal = (
        date.fromisoformat(uploaded).toordinal()
        if uploaded else 0
    )

    return (
        -article["code"],
        -upload_ordinal,
        article["id"],
        article["lang"]
    )

expected = sorted(articles, key=sort_key)

assert articles == expected, "Insights article sorting is incorrect"

print(f"[PASS] Validated {len(articles)} article language records")
print("[PASS] Article sorting and dates are correct")
