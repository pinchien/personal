import {
  mkdir,
  copyFile,
  readdir,
  readFile,
  stat,
  writeFile
} from "node:fs/promises";

import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const nodeModules = path.join(root, "node_modules");

const vendorDir = path.join(root, "assets", "vendor");

const katexSource = path.join(
  nodeModules,
  "katex",
  "dist"
);

const highlightSource = path.join(
  nodeModules,
  "highlight.js",
  "styles"
);

const katexTarget = path.join(vendorDir, "katex");

const highlightTarget = path.join(
  vendorDir,
  "highlight"
);

async function ensureFile(filePath) {
  const info = await stat(filePath);

  if (!info.isFile()) {
    throw new Error(`Not a file: ${filePath}`);
  }
}

async function copyKatex() {
  await mkdir(
    path.join(katexTarget, "fonts"),
    { recursive: true }
  );

  const sourceCss = path.join(
    katexSource,
    "katex.min.css"
  );

  const targetCss = path.join(
    katexTarget,
    "katex.min.css"
  );

  await ensureFile(sourceCss);
  await copyFile(sourceCss, targetCss);

  const sourceFonts = path.join(
    katexSource,
    "fonts"
  );

  const files = await readdir(sourceFonts);

  const fontFiles = files.filter(
    name => /\.(woff2?|ttf)$/i.test(name)
  );

  if (fontFiles.length === 0) {
    throw new Error("No KaTeX font files found.");
  }

  for (const name of fontFiles) {
    await copyFile(
      path.join(sourceFonts, name),
      path.join(katexTarget, "fonts", name)
    );
  }

  console.log(
    `KaTeX CSS and ${fontFiles.length} font files copied.`
  );
}

async function copyHighlight() {
  await mkdir(highlightTarget, {
    recursive: true
  });

  const source = path.join(
    highlightSource,
    "github.min.css"
  );

  const target = path.join(
    highlightTarget,
    "highlight.css"
  );

  await ensureFile(source);
  await copyFile(source, target);

  console.log("highlight.js CSS copied.");
}

async function collectFiles(directory) {
  const result = [];

  const entries = await readdir(
    directory,
    { withFileTypes: true }
  );

  for (const entry of entries) {
    const fullPath = path.join(
      directory,
      entry.name
    );

    if (entry.isDirectory()) {
      result.push(
        ...(await collectFiles(fullPath))
      );
    } else if (entry.isFile()) {
      result.push(fullPath);
    }
  }

  return result;
}

async function generateHashes() {
  const files = [
    ...(await collectFiles(katexTarget)),
    ...(await collectFiles(highlightTarget))
  ].sort();

  const lines = [];

  for (const file of files) {
    const content = await readFile(file);

    const hash = createHash("sha256")
      .update(content)
      .digest("hex");

    const relativePath = path
      .relative(vendorDir, file)
      .split(path.sep)
      .join("/");

    lines.push(`${hash}  ${relativePath}`);
  }

  const hashFile = path.join(
    vendorDir,
    "v5-markdown-assets.sha256"
  );

  await writeFile(
    hashFile,
    lines.join("\n") + "\n",
    "utf8"
  );

  console.log(
    `SHA-256 manifest created for ${files.length} assets.`
  );
}

async function main() {
  await mkdir(vendorDir, {
    recursive: true
  });

  await copyKatex();
  await copyHighlight();
  await generateHashes();

  console.log(
    "V5 Markdown assets build completed successfully."
  );
}

main().catch(error => {
  console.error(
    "V5 Markdown assets build failed:"
  );

  console.error(error);
  process.exitCode = 1;
});
