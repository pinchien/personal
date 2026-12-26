#!/usr/bin/env python3
"""
Angel Chien Insights V3 + V5 Phase 5C
Step C5-1: Public / Preview Manifest Builder

Modes:
    public  - Published articles only (default)
    preview - Published and draft articles

Preserves:
    - Frontmatter metadata
    - Git first-added upload date
    - uploaded_at fallback
    - Article code sorting
    - English / Traditional Chinese variants
    - Duplicate language validation

Security:
    - Public output excludes drafts
    - Preview output uses a separate location
    - No arbitrary output paths
    - No sensitive metadata printed
"""

import argparse
import datetime as dt
import json
import re
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]

CONTENT = ROOT / "content"

PUBLIC_OUTPUT = (
    ROOT / "data" / "insights-manifest.json"
)

PREVIEW_OUTPUT = (
    ROOT / "tests" / "output" /
    "insights-preview-manifest.json"
)

TOPICS = {
    "leadership",
    "transformation",
    "ai",
    "governance",
}

LANGUAGES = {"en", "zh"}

STATUSES = {"draft", "published"}

REQUIRED_FIELDS = [
    "id",
    "code",
    "topic",
    "lang",
    "title",
    "summary",
    "author",
    "status",
]


def parse_arguments():
    parser = argparse.ArgumentParser(
        description="Build Insights Markdown manifest"
    )

    parser.add_argument(
        "--mode",
        choices=["public", "preview"],
        default="public",
        help="Build mode (default: public)",
    )

    return parser.parse_args()


def parse_frontmatter(path):
    text = path.read_text(encoding="utf-8")

    if text.startswith("\ufeff"):
        text = text.lstrip("\ufeff")

    normalized = text.replace(
        "\r\n", "\n"
    ).replace("\r", "\n")

    if not normalized.startswith("---\n"):
        raise ValueError(
            f"{path}: missing frontmatter"
        )

    parts = normalized.split("---\n", 2)

    if len(parts) != 3:
        raise ValueError(
            f"{path}: malformed frontmatter"
        )

    _, header, body = parts

    metadata = {}

    for line in header.splitlines():
        if not line.strip():
            continue

        if ":" not in line:
            raise ValueError(
                f"{path}: malformed metadata"
            )

        key, value = line.split(":", 1)

        key = key.strip()

        value = (
            value.strip()
            .strip('"')
            .strip("'")
        )

        if not key:
            raise ValueError(
                f"{path}: empty metadata key"
            )

        if key in metadata:
            raise ValueError(
                f"{path}: duplicate metadata key: {key}"
            )

        metadata[key] = value

    return metadata, body.strip()


def validate_metadata(path, metadata):
    for field in REQUIRED_FIELDS:
        if not metadata.get(field):
            raise ValueError(
                f"{path}: missing {field}"
            )

    if metadata["topic"] not in TOPICS:
        raise ValueError(
            f"{path}: invalid topic"
        )

    if metadata["lang"] not in LANGUAGES:
        raise ValueError(
            f"{path}: invalid language"
        )

    if metadata["status"] not in STATUSES:
        raise ValueError(
            f"{path}: invalid status"
        )

    try:
        code = int(metadata["code"])
    except ValueError as error:
        raise ValueError(
            f"{path}: invalid article code"
        ) from error

    if code < 0:
        raise ValueError(
            f"{path}: code must be non-negative"
        )

    if not re.fullmatch(
        r"[A-Za-z0-9_-]+",
        metadata["id"]
    ):
        raise ValueError(
            f"{path}: invalid article ID"
        )

    published_at = metadata.get(
        "published_at", ""
    )

    if (
        metadata["status"] == "published"
        and not published_at
    ):
        raise ValueError(
            f"{path}: published article needs published_at"
        )

    if published_at:
        dt.date.fromisoformat(
            published_at
        )

    uploaded_at = metadata.get(
        "uploaded_at", ""
    )

    if uploaded_at:
        dt.date.fromisoformat(
            uploaded_at
        )

    return code


def get_git_upload_date(path):
    """
    Use the first Git commit that added the file.

    GitHub Actions must use fetch-depth: 0.
    """

    try:
        relative_path = str(
            path.relative_to(ROOT)
        )

        result = subprocess.run(
            [
                "git",
                "log",
                "--follow",
                "--diff-filter=A",
                "--format=%as",
                "--",
                relative_path,
            ],
            cwd=ROOT,
            capture_output=True,
            text=True,
            check=True,
        )

        dates = [
            value.strip()
            for value in result.stdout.splitlines()
            if value.strip()
        ]

        return dates[-1] if dates else ""

    except (
        subprocess.SubprocessError,
        ValueError,
        OSError,
    ):
        return ""


def parse_article(path):
    metadata, body = parse_frontmatter(
        path
    )

    code = validate_metadata(
        path,
        metadata
    )

    uploaded_at = get_git_upload_date(
        path
    )

    if not uploaded_at:
        uploaded_at = metadata.get(
            "uploaded_at", ""
        )

    if uploaded_at:
        dt.date.fromisoformat(
            uploaded_at
        )

    return {
        **metadata,
        "code": code,
        "uploaded_at": uploaded_at,
        "body": body,
    }


def validate_duplicates(rows):
    seen = set()

    for article in rows:
        key = (
            article["topic"],
            article["id"],
            article["lang"],
        )

        if key in seen:
            raise ValueError(
                f"Duplicate article language: {key}"
            )

        seen.add(key)


def sort_articles(rows):
    def sort_key(article):
        uploaded_at = article.get(
            "uploaded_at", ""
        )

        date_number = (
            dt.date.fromisoformat(
                uploaded_at
            ).toordinal()
            if uploaded_at
            else 0
        )

        return (
            -article["code"],
            -date_number,
            article["id"],
            article["lang"],
        )

    rows.sort(key=sort_key)

    return rows


def build_manifest(mode):
    paths = sorted(
        CONTENT.glob("**/*.md")
    )

    # Validate every source file, including drafts.
    all_articles = [
        parse_article(path)
        for path in paths
    ]

        validate_duplicates(
        all_articles
    )

    if mode == "public":
        today = dt.datetime.now(
            dt.timezone.utc
        ).date()

        articles = [
            article
            for article in all_articles
            if (
                article["status"] == "published"
                and dt.date.fromisoformat(
                    article["published_at"]
                ) <= today
            )
        ]

        output = PUBLIC_OUTPUT

    else:
        articles = all_articles

        output = PREVIEW_OUTPUT

    sort_articles(articles)

    manifest = {
        "schema": 1,
        "articles": articles,
    }

    if mode == "public":
        if any(
            article["status"] != "published"
            for article in manifest["articles"]
        ):
            raise RuntimeError(
                "Public manifest contains draft content"
            )

    output.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    # Write a complete new manifest.
    temporary_output = output.with_name(
        output.name + ".tmp"
    )

    temporary_output.write_text(
        json.dumps(
            manifest,
            ensure_ascii=False,
            indent=2,
        ) + "\n",
        encoding="utf-8",
    )

    temporary_output.replace(
        output
    )

    print(
        f"Mode: {mode}"
    )

    print(
        f"Validated source variants: {len(all_articles)}"
    )

    print(
        f"Output variants: {len(articles)}"
    )

    print(
        f"Manifest: {output.relative_to(ROOT)}"
    )


def main():
    args = parse_arguments()

    build_manifest(
        args.mode
    )


if __name__ == "__main__":
    main()
