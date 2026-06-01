import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMarkdown, isBadge } from "../src/parser.js";
import { runRules } from "../src/rules.js";
import { audit, scoreResults } from "../src/index.js";

const GOOD = `# Awesome Tool

A fast CLI that audits your README and tells you what's missing.

![build](https://img.shields.io/badge/build-passing-green)
![demo](./docs/demo.png)

## Installation

\`\`\`bash
npm install awesome-tool
\`\`\`

## Usage

\`\`\`bash
awesome-tool README.md
\`\`\`

## License

MIT
`;

const BAD = `it's a thing

some text here
`;

test("parser extracts headings, code blocks, images and badges", () => {
  const doc = parseMarkdown(GOOD);
  assert.equal(doc.headings[0].level, 1);
  assert.equal(doc.headings[0].text, "Awesome Tool");
  assert.ok(doc.codeBlocks.length >= 2);
  assert.ok(doc.badges.length >= 1);
  // demo.png is an image but NOT a badge
  assert.ok(doc.images.some((i) => /demo\.png/.test(i.url)));
});

test("isBadge recognizes shields.io but not random images", () => {
  assert.equal(isBadge("https://img.shields.io/badge/x-y-green"), true);
  assert.equal(isBadge("./screenshot.png"), false);
});

test("a strong README scores high and passes key rules", () => {
  const { score, results } = audit(GOOD);
  assert.ok(score >= 85, `expected >=85, got ${score}`);
  const byId = Object.fromEntries(results.map((r) => [r.id, r]));
  assert.equal(byId.title.passed, true);
  assert.equal(byId.install.passed, true);
  assert.equal(byId.examples.passed, true);
  assert.equal(byId.license.passed, true);
});

test("a weak README scores low and reports failures", () => {
  const { score, results } = audit(BAD);
  assert.ok(score < 40, `expected <40, got ${score}`);
  const failed = results.filter((r) => !r.passed).map((r) => r.id);
  assert.ok(failed.includes("title"));
  assert.ok(failed.includes("install"));
});

test("scoreResults stays within 0..100", () => {
  const doc = parseMarkdown(GOOD);
  const { score, grade } = scoreResults(runRules(doc));
  assert.ok(score >= 0 && score <= 100);
  assert.ok(["A", "B", "C", "D", "F"].includes(grade));
});
