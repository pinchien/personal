import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  readFile,
  readdir,
  stat
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const vendorDir = path.join(root, "assets", "vendor");

const requiredPackages = [
  "markdown-it",
  "markdown-it-footnote",
  "markdown-it-emoji",
  "markdown-it-task-lists",
  "@mdit/plugin-katex",
  "katex",
  "highlight.js",
  "dompurify",
  "esbuild"
];

async function readJson(relativePath) {
  return JSON.parse(
    await readFile(
      path.join(root, relativePath),
      "utf8"
    )
  );
}

async function requireNonEmpty(filePath) {
  const info = await stat(filePath);
  assert.ok(info.isFile(), `Not a file: ${filePath}`);
  assert.ok(info.size > 0, `Empty file: ${filePath}`);
}

async function checkDependencies() {
  const pkg = await readJson("package.json");
  const lock = await readJson("package-lock.json");

  assert.ok(
    lock.packages,
    "Invalid npm lockfile structure"
  );

  for (const name of requiredPackages) {
    const declared =
      pkg.dependencies?.[name] ??
      pkg.devDependencies?.[name];

    assert.ok(
      declared,
      `Missing package declaration: ${name}`
    );

    const installed =
      lock.packages[`node_modules/${name}`];

    assert.ok(
      installed,
      `Missing lockfile package: ${name}`
    );

    assert.equal(
      installed.version,
      declared,
      `Version mismatch: ${name}`
    );
  }

  console.log("Dependency versions verified.");
}

async function verifyHashManifest(manifestName) {
  const manifestPath = path.join(
    vendorDir,
    manifestName
  );

  const text = await readFile(
    manifestPath,
    "utf8"
  );

  const lines = text
    .split(/\r?\n/)
    .filter(Boolean);

  assert.ok(
    lines.length > 0,
    `Empty hash manifest: ${manifestName}`
  );

  for (const line of lines) {
    const match = line.match(
      /^([a-f0-9]{64})  (.+)$/
    );

    assert.ok(
      match,
      `Invalid SHA-256 line: ${line}`
    );

    const expectedHash = match[1];
    const relativePath = match[2];

    const filePath = path.resolve(
      vendorDir,
      relativePath
    );

    assert.ok(
      filePath.startsWith(vendorDir + path.sep),
      `Unsafe manifest path: ${relativePath}`
    );

    await requireNonEmpty(filePath);

    const content = await readFile(filePath);

    const actualHash = createHash("sha256")
      .update(content)
      .digest("hex");

    assert.equal(
      actualHash,
      expectedHash,
      `SHA-256 mismatch: ${relativePath}`
    );
  }

  console.log(`${manifestName} verified.`);
}

async function checkKatexFonts() {
  const cssPath = path.join(
    vendorDir,
    "katex",
    "katex.min.css"
  );

  await requireNonEmpty(cssPath);

  const css = await readFile(cssPath, "utf8");

  const fontDir = path.join(
    vendorDir,
    "katex",
    "fonts"
  );

  const files = await readdir(fontDir);

  assert.ok(
    files.length > 0,
    "No KaTeX fonts found"
  );

  const matches = [
    ...css.matchAll(
      /url\((?:["']?)([^)"']+)(?:["']?)\)/g
    )
  ];

  for (const match of matches) {
    const relativeUrl = match[1];

    if (
      relativeUrl.startsWith("data:") ||
      relativeUrl.startsWith("https:")
    ) {
      continue;
    }

    const filePath = path.resolve(
      path.dirname(cssPath),
      relativeUrl
    );

    await requireNonEmpty(filePath);
  }

  console.log("KaTeX CSS and fonts verified.");
}

async function checkHighlightCss() {
  await requireNonEmpty(
    path.join(
      vendorDir,
      "highlight",
      "highlight.css"
    )
  );

  console.log("highlight.js CSS verified.");
}

async function checkExternalDependencies() {
  const files = [
    path.join(
      vendorDir,
      "v5-markdown-vendor.js"
    ),
    path.join(
      vendorDir,
      "katex",
      "katex.min.css"
    ),
    path.join(
      vendorDir,
      "highlight",
      "highlight.css"
    )
  ];

  const forbidden = [
    /https?:\/\/(?:cdn\.)?jsdelivr\.net/i,
    /https?:\/\/unpkg\.com/i,
    /https?:\/\/cdnjs\.cloudflare\.com/i,
    /https?:\/\/fonts\.googleapis\.com/i
  ];

  for (const file of files) {
    const content = await readFile(
      file,
      "utf8"
    );

    for (const pattern of forbidden) {
      assert.doesNotMatch(
        content,
        pattern,
        `External CDN reference: ${file}`
      );
    }
  }

  console.log("External CDN check passed.");
}

async function main() {
  await checkDependencies();

  await verifyHashManifest(
    "v5-markdown-vendor.sha256"
  );

  await verifyHashManifest(
    "v5-markdown-assets.sha256"
  );

  await checkKatexFonts();
  await checkHighlightCss();
  await checkExternalDependencies();

  console.log(
    "All V5 Markdown build checks passed."
  );
}

main().catch(error => {
  console.error(
    "V5 Markdown build validation failed:"
  );

  console.error(error);
  process.exitCode = 1;
});
