// Each rule inspects the parsed README and returns a result:
//   { id, label, weight, score (0..1), passed, roast, tip }
// The weighted sum of all rule scores produces the final grade.

const has = (arr, re) => arr.some((x) => re.test(x));

/** Title present as a top-level (#) heading near the top. */
function ruleTitle(doc) {
  const h1 = doc.headings.find((h) => h.level === 1);
  const passed = Boolean(h1) && h1.line <= 5;
  return {
    id: "title",
    label: "Has a clear title",
    weight: 10,
    score: passed ? 1 : h1 ? 0.5 : 0,
    passed,
    roast: passed
      ? `Title "${h1.text}" — present and accounted for.`
      : h1
        ? `Your H1 "${h1.text}" is buried ${h1.line} lines down. Lead with it.`
        : "No top-level (#) title. A reader's first question — 'what is this?' — goes unanswered.",
    tip: "Start the file with a single `# Project Name` on line 1.",
  };
}

/** A description/tagline within the first few lines after the title. */
function ruleDescription(doc) {
  const firstHeadingLine = doc.headings.length ? doc.headings[0].line : 0;
  const body = doc.lines
    .slice(firstHeadingLine, firstHeadingLine + 6)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && !l.startsWith("```"));
  const prose = body.find((l) => l.split(/\s+/).length >= 6);
  const passed = Boolean(prose);
  return {
    id: "description",
    label: "Has a one-line description",
    weight: 12,
    score: passed ? 1 : 0,
    passed,
    roast: passed
      ? "Nice — there's a real sentence explaining what this does."
      : "No description under the title. 'It's a tool' is not a value proposition.",
    tip: "Add one sentence under the title: what it does and who it's for.",
  };
}

/** Installation section + a code block to copy. */
function ruleInstall(doc) {
  const hasHeading = has(
    doc.headings.map((h) => h.text),
    /install|setup|getting started|quick ?start/i
  );
  const installBlock = doc.codeBlocks.find((b) =>
    /npm |yarn |pnpm |pip |brew |go get|cargo |apt |git clone|docker /i.test(
      b.content
    )
  );
  const passed = hasHeading && Boolean(installBlock);
  return {
    id: "install",
    label: "Has install / setup steps",
    weight: 18,
    score: passed ? 1 : hasHeading || installBlock ? 0.5 : 0,
    passed,
    roast: passed
      ? "Install steps with a copy-paste command. This is the bare minimum done right."
      : hasHeading
        ? "You have an Install heading but no actual command under it. Tease."
        : installBlock
          ? "There's an install command floating around but no heading to find it."
          : "No install instructions. Users will clone, stare, and leave.",
    tip: "Add an `## Installation` section with a fenced code block, e.g. `npm install your-pkg`.",
  };
}

/** Usage / examples section with a code block. */
function ruleExamples(doc) {
  const hasHeading = has(
    doc.headings.map((h) => h.text),
    /usage|example|how to|quick ?start|getting started/i
  );
  const codeCount = doc.codeBlocks.length;
  const passed = hasHeading && codeCount >= 1;
  return {
    id: "examples",
    label: "Has usage examples",
    weight: 20,
    score: passed ? 1 : codeCount >= 1 ? 0.5 : 0,
    passed,
    roast: passed
      ? `Usage section + ${codeCount} code block${codeCount === 1 ? "" : "s"}. Readers can actually start.`
      : codeCount >= 1
        ? "Code blocks exist but no Usage/Examples heading frames them. Add context."
        : "Zero examples. 'Read the source' is not documentation.",
    tip: "Add a `## Usage` section showing the most common real-world example.",
  };
}

/** Status / shields badges near the top. */
function ruleBadges(doc) {
  const count = doc.badges.length;
  const passed = count >= 1;
  return {
    id: "badges",
    label: "Has badges",
    weight: 10,
    score: passed ? Math.min(1, count / 2) : 0,
    passed,
    roast: passed
      ? `${count} badge${count === 1 ? "" : "s"} — build/version signals at a glance. Tidy.`
      : "No badges. A little build/version/license bling builds instant trust.",
    tip: "Add shields.io badges for build status, version, and license under the title.",
  };
}

/** Screenshots / demo imagery (non-badge images). */
function ruleScreenshots(doc) {
  const shots = doc.images.filter((img) => !isLikelyBadge(img.url));
  const passed = shots.length >= 1;
  const isCLI = /\bcli\b|command.?line|terminal/i.test(doc.raw);
  return {
    id: "screenshots",
    label: "Has a screenshot or demo",
    weight: 15,
    score: passed ? 1 : 0,
    passed,
    roast: passed
      ? `${shots.length} screenshot/demo image${shots.length === 1 ? "" : "s"}. Show, don't tell. Good.`
      : isCLI
        ? "No screenshot of the CLI in action. A terminal GIF would sell this in 2 seconds."
        : "No screenshots or demo imagery. Walls of text don't convert.",
    tip: "Add a screenshot or terminal recording (e.g. an asciinema/GIF) showing the tool running.",
  };
}

/** License mention. */
function ruleLicense(doc) {
  const passed =
    has(doc.headings.map((h) => h.text), /license/i) ||
    /\b(MIT|Apache|GPL|BSD|ISC|MPL|Unlicense)\b/.test(doc.raw);
  return {
    id: "license",
    label: "States a license",
    weight: 8,
    score: passed ? 1 : 0,
    passed,
    roast: passed
      ? "License is stated. Lawyers and adopters both relax."
      : "No license mentioned. Legally, nobody can safely use this.",
    tip: "Add a `## License` section naming the license (e.g. MIT).",
  };
}

/** Overall clarity: length + structure balance. */
function ruleClarity(doc) {
  const words = doc.wordCount;
  const sections = doc.headings.length;
  const tooShort = words < 60;
  const tooLong = words > 4000;
  const noStructure = sections < 3;
  const passed = !tooShort && !tooLong && !noStructure;
  let roast;
  if (tooShort) roast = `Only ~${words} words. This README is a sticky note.`;
  else if (tooLong)
    roast = `~${words} words across ${sections} sections — it's a novel. Trim or split into docs.`;
  else if (noStructure)
    roast = `Just ${sections} heading(s). Readers can't scan a wall — add structure.`;
  else
    roast = `~${words} words across ${sections} sections — well-proportioned and scannable.`;
  return {
    id: "clarity",
    label: "Clear, scannable structure",
    weight: 7,
    score: passed ? 1 : 0.4,
    passed,
    roast,
    tip: "Aim for 150–1500 words with at least 3–4 clear `##` sections.",
  };
}

function isLikelyBadge(url) {
  return /shields\.io|badge|travis|circleci|codecov|coveralls|badgen|snyk|actions\/workflows/i.test(
    url
  );
}

export const RULES = [
  ruleTitle,
  ruleDescription,
  ruleInstall,
  ruleExamples,
  ruleBadges,
  ruleScreenshots,
  ruleLicense,
  ruleClarity,
];

/** Run every rule against a parsed document. */
export function runRules(doc) {
  return RULES.map((rule) => rule(doc));
}
