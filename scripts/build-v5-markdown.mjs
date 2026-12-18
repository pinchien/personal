import { build } from "esbuild";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  writeFile
} from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  ".."
);

const entryFile = path.join(
  root,
  "assets",
  "v5-markdown-vendor-entry.js"
);

const outputDir = path.join(
  root,
  "assets",
  "vendor"
);

const outputFile = path.join(
  outputDir,
  "v5-markdown-vendor.js"
);

const hashFile = path.join(
  outputDir,
  "v5-markdown-vendor.sha256"
);

async function main() {
  await mkdir(outputDir, { recursive: true });

  await build({
    entryPoints: [entryFile],
    outfile: outputFile,
    bundle: true,
    platform: "browser",
    format: "iife",
    globalName: "V5MarkdownVendor",
    target: ["es2020"],
    minify: true,
    sourcemap: false,
    legalComments: "none",
    logLevel: "info"
  });

  const content = await readFile(outputFile);

  const sha256 = createHash("sha256")
    .update(content)
    .digest("hex");

  await writeFile(
    hashFile,
    `${sha256}  v5-markdown-vendor.js\n`,
    "utf8"
  );

  console.log("V5 Markdown vendor bundle created.");
  console.log(`SHA-256: ${sha256}`);
}

main().catch((error) => {
  console.error("V5 Markdown build failed:");
  console.error(error);
  process.exitCode = 1;
});
