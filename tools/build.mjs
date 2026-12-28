import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { build, context } from "esbuild";

// Version each local script and stylesheet so a new release never asks a
// browser to reuse an old module under the same cached URL.
function updateVersions() {
  const page = readFileSync("index.html", "utf8");
  const links = /((?:href|src)=")((?:styles|scripts)\/[^"?]+\.(?:css|js))(?:\?v=[^"]+)?"/g;
  const next = page.replace(links, (_, prefix, path) => {
    const hash = createHash("sha256").update(readFileSync(path)).digest("hex");
    return `${prefix}${path}?v=${hash.slice(0, 12)}"`;
  });
  if (next !== page) writeFileSync("index.html", next);
}

const options = {
  entryPoints: ["src/simulation/browser.ts"],
  bundle: true,
  format: "iife",
  target: "es2022",
  outfile: "scripts/generated/simulation.js",
  minify: true,
  logLevel: "info",
  plugins: [{
    name: "asset-versions",
    setup(builder) {
      builder.onEnd(result => {
        if (!result.errors.length) updateVersions();
      });
    }
  }]
};

if (process.argv.includes("--watch")) {
  const watcher = await context(options);
  await watcher.watch();
} else {
  await build(options);
}
