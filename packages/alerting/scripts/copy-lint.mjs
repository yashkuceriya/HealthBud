#!/usr/bin/env node
/**
 * CI copy guard: banned clinical / diagnostic phrasing in tracked paths.
 * Approved: wellness observation, drift, informational framing.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const ROOT = join(import.meta.dirname, "../../..");
const BANNED = [
  /\bdiagnos(e|is|tic)\b/i,
  /\bdetect\s+disease\b/i,
  /\brule\s+out\b/i,
  /\bscreen\s+for\b/i,
];

const EXT = new Set([
  ".tsx",
  ".ts",
  ".md",
  ".json",
  ".mjs",
  ".css",
  ".html",
]);

const SKIP_DIRS = new Set([
  "node_modules",
  ".next",
  "dist",
  "generated",
  ".git",
]);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (SKIP_DIRS.has(name)) continue;
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out);
    else if (EXT.has(extname(name))) out.push(p);
  }
  return out;
}

let failed = false;
const targets = [
  join(ROOT, "apps/web/src"),
  join(ROOT, "packages/alerting/src"),
  join(ROOT, "docs"),
];

for (const base of targets) {
  try {
    if (!statSync(base).isDirectory()) continue;
  } catch {
    continue;
  }
  for (const file of walk(base)) {
    if (/brainlift.*\.md$/i.test(file) || /copy-guidelines\.md$/i.test(file)) {
      continue;
    }
    const text = readFileSync(file, "utf8");
    for (const pat of BANNED) {
      if (pat.test(text)) {
        console.error(`copy-lint: banned phrase in ${file} (pattern ${pat})`);
        failed = true;
      }
    }
  }
}

if (failed) {
  console.error("\nUse wellness-observation language per docs/copy-guidelines.md");
  process.exit(1);
}
console.log("copy-lint: OK");
