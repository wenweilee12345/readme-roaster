#!/usr/bin/env node
// README Roaster CLI
// Usage: readme-roaster [path-to-readme] [--json] [--no-color] [--min <score>]

import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { parseMarkdown } from "../src/parser.js";
import { runRules } from "../src/rules.js";
import {
  renderReport,
  jsonReport,
  scoreResults,
} from "../src/report.js";

const HELP = `
README Roaster - audit and roast a GitHub README.

Usage:
  readme-roaster [file]            Roast a README (default: README.md)
  readme-roaster --json            Output machine-readable JSON
  readme-roaster --no-color        Disable ANSI colors
  readme-roaster --min <score>     Exit non-zero if score < <score> (CI gate)
  readme-roaster -h, --help        Show this help

Examples:
  readme-roaster
  readme-roaster docs/README.md --json
  readme-roaster --min 80          # fail CI on a weak README
`;

function parseArgs(argv) {
  const opts = { file: null, json: false, color: true, min: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-h" || a === "--help") opts.help = true;
    else if (a === "--json") opts.json = true;
    else if (a === "--no-color") opts.color = false;
    else if (a === "--min") opts.min = Number(argv[++i]);
    else if (!a.startsWith("-")) opts.file = a;
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.help) {
    console.log(HELP);
    process.exit(0);
  }

  const file = resolve(opts.file || "README.md");

  if (!existsSync(file)) {
    console.error(`README Roaster: file not found -> ${file}`);
    console.error("Pass a path, e.g. `readme-roaster path/to/README.md`.");
    process.exit(2);
  }

  const markdown = await readFile(file, "utf8");
  const doc = parseMarkdown(markdown);
  const results = runRules(doc);
  const label = opts.file || "README.md";

  if (opts.json) {
    console.log(JSON.stringify(jsonReport({ file: label, results }), null, 2));
  } else {
    const noColor = !opts.color || Boolean(process.env.NO_COLOR);
    console.log(renderReport({ file: label, results, color: !noColor }));
  }

  const { score } = scoreResults(results);
  if (opts.min != null && !Number.isNaN(opts.min) && score < opts.min) {
    if (!opts.json) {
      console.error(
        `README Roaster: score ${score} is below the required ${opts.min}.`
      );
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("README Roaster crashed:", err.message);
  process.exit(2);
});
