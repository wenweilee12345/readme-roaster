// Turns rule results into a score, a grade, and pretty terminal output.

const COLORS = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  gray: "\x1b[90m",
};

const paint = (color, text, useColor) =>
  useColor ? `${COLORS[color]}${text}${COLORS.reset}` : text;

/**
 * Compute the weighted score (0..100) and a letter grade.
 * @param {Array} results rule results from runRules()
 */
export function scoreResults(results) {
  const totalWeight = results.reduce((s, r) => s + r.weight, 0);
  const earned = results.reduce((s, r) => s + r.weight * r.score, 0);
  const score = Math.round((earned / totalWeight) * 100);
  return { score, grade: gradeFor(score) };
}

function gradeFor(score) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

function verdict(score) {
  if (score >= 90) return "Chef's kiss. Ship it.";
  if (score >= 80) return "Solid. A little polish from greatness.";
  if (score >= 70) return "Serviceable, but a stranger would hesitate.";
  if (score >= 60) return "It compiles, the README doesn't. Needs work.";
  return "This README needs a roast and a rewrite.";
}

/**
 * Render a full terminal report.
 * @param {object} opts
 * @param {string} opts.file path being audited
 * @param {Array} opts.results rule results
 * @param {boolean} [opts.color=true]
 */
export function renderReport({ file, results, color = true }) {
  const { score, grade } = scoreResults(results);
  const c = (col, t) => paint(col, t, color);
  const gradeColor = score >= 80 ? "green" : score >= 60 ? "yellow" : "red";

  const out = [];
  out.push("");
  out.push(c("bold", "README Roaster"));
  out.push(c("gray", `   auditing: ${file}`));
  out.push("");

  for (const r of results) {
    const icon = r.passed
      ? c("green", "PASS")
      : r.score > 0
        ? c("yellow", "WARN")
        : c("red", "FAIL");
    const pts = `${Math.round(r.weight * r.score)}/${r.weight}`;
    out.push(`${icon}  ${c("bold", r.label)} ${c("gray", `(${pts})`)}`);
    out.push(`      ${r.roast}`);
    if (!r.passed) out.push(`      ${c("cyan", "-> " + r.tip)}`);
    out.push("");
  }

  const bar = renderBar(score, color);
  out.push(c("bold", "-".repeat(48)));
  out.push(
    `${c("bold", "Score:")} ${c(gradeColor, `${score}/100`)}  ${c(
      gradeColor,
      `[${grade}]`
    )}  ${bar}`
  );
  out.push(c("dim", verdict(score)));
  out.push("");

  return out.join("\n");
}

function renderBar(score, color) {
  const width = 20;
  const filled = Math.round((score / 100) * width);
  const bar = "#".repeat(filled) + "-".repeat(width - filled);
  const col = score >= 80 ? "green" : score >= 60 ? "yellow" : "red";
  return paint(col, bar, color);
}

/** Machine-readable report for `--json`. */
export function jsonReport({ file, results }) {
  const { score, grade } = scoreResults(results);
  return {
    file,
    score,
    grade,
    verdict: verdict(score),
    rules: results.map((r) => ({
      id: r.id,
      label: r.label,
      passed: r.passed,
      weight: r.weight,
      earned: Math.round(r.weight * r.score),
      roast: r.roast,
      tip: r.passed ? null : r.tip,
    })),
  };
}
