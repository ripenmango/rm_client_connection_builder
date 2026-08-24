#!/usr/bin/env node
/**
 * Renames the CSS file Vite's library-mode build emits for the
 * web-component build to a fixed, app-specific name. Identical rationale
 * and mechanism to rm_workflow_client's script of the same name -- see
 * that file's comment for why (Vite 5.4.x always emits "style.css" in
 * lib-mode, unconfigurable on this Vite major).
 *
 * Run automatically via the build:webcomponent npm script, after
 * `vite build`. Not meant to be run standalone.
 */
import { readdirSync, renameSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "dist-webcomponent");
const FIXED_NAME = "rm-connection-builder.css";

if (!existsSync(outDir)) {
  console.error(`[rename-webcomponent-css] ${outDir} does not exist -- did the build run first?`);
  process.exit(1);
}

const cssFiles = readdirSync(outDir).filter((f) => f.endsWith(".css"));

if (cssFiles.length === 0) {
  console.error(`[rename-webcomponent-css] No .css file found in ${outDir}.`);
  process.exit(1);
}
if (cssFiles.length > 1) {
  console.error(`[rename-webcomponent-css] Expected exactly one .css file, found: ${cssFiles.join(", ")}. Leaving as-is -- update this script if multiple CSS files are now expected.`);
  process.exit(1);
}

const [current] = cssFiles;
if (current !== FIXED_NAME) {
  renameSync(join(outDir, current), join(outDir, FIXED_NAME));
  console.log(`[rename-webcomponent-css] Renamed ${current} -> ${FIXED_NAME}`);
} else {
  console.log(`[rename-webcomponent-css] Already named ${FIXED_NAME}, nothing to do.`);
}
