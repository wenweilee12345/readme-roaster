// Public programmatic API for README Roaster.

import { parseMarkdown } from "./parser.js";
import { runRules } from "./rules.js";
import { scoreResults, renderReport, jsonReport } from "./report.js";

export { parseMarkdown, runRules, scoreResults, renderReport, jsonReport };

/**
 * Audit a README string and return structured results.
 * @param {string} markdown raw README contents
 * @param {string} [file="README.md"] label for reporting
 */
export function audit(markdown, file = "README.md") {
  const doc = parseMarkdown(markdown);
  const results = runRules(doc);
  const { score, grade } = scoreResults(results);
  return { file, doc, results, score, grade };
}
