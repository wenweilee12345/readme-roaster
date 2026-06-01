// A tiny, zero-dependency Markdown parser.
// It does not aim to be CommonMark-compliant — it extracts just the
// structural signals the roaster's rules care about.

/**
 * Parse a Markdown string into a lightweight structure.
 *
 * @param {string} markdown raw README contents
 * @returns {{
 *   headings: {level: number, text: string, line: number}[],
 *   codeBlocks: {lang: string, content: string, line: number}[],
 *   links: {text: string, url: string}[],
 *   images: {alt: string, url: string}[],
 *   badges: {alt: string, url: string}[],
 *   lines: string[],
 *   wordCount: number,
 *   raw: string
 * }}
 */
export function parseMarkdown(markdown) {
  const raw = markdown.replace(/\r\n/g, "\n");
  const lines = raw.split("\n");

  const headings = [];
  const codeBlocks = [];
  const links = [];
  const images = [];

  let inFence = false;
  let fenceLang = "";
  let fenceStart = 0;
  let fenceBuffer = [];

  lines.forEach((line, idx) => {
    const fenceMatch = line.match(/^\s*```(.*)$/);
    if (fenceMatch) {
      if (!inFence) {
        inFence = true;
        fenceLang = fenceMatch[1].trim();
        fenceStart = idx + 1;
        fenceBuffer = [];
      } else {
        inFence = false;
        codeBlocks.push({
          lang: fenceLang,
          content: fenceBuffer.join("\n"),
          line: fenceStart,
        });
      }
      return;
    }

    if (inFence) {
      fenceBuffer.push(line);
      return;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      headings.push({
        level: heading[1].length,
        text: heading[2].trim().replace(/#+\s*$/, "").trim(),
        line: idx + 1,
      });
    }
  });

  // Images: ![alt](url)  — must be checked before links.
  const imageRe = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let m;
  while ((m = imageRe.exec(raw)) !== null) {
    images.push({ alt: m[1].trim(), url: m[2].trim() });
  }

  // Links: [text](url) — skip image links (preceded by '!').
  const linkRe = /(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  while ((m = linkRe.exec(raw)) !== null) {
    if (m[1] === "!") continue; // it's an image
    links.push({ text: m[2].trim(), url: m[3].trim() });
  }

  const badges = images.filter((img) => isBadge(img.url));

  const wordCount = raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`~\-\[\]()!]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;

  return {
    headings,
    codeBlocks,
    links,
    images,
    badges,
    lines,
    wordCount,
    raw,
  };
}

const BADGE_HOSTS = [
  "img.shields.io",
  "shields.io",
  "badge.fury.io",
  "travis-ci",
  "circleci.com",
  "codecov.io",
  "coveralls.io",
  "github.com/.*/actions/workflows", // GH Actions status badges
  "githubusercontent.com/.*badge",
  "badgen.net",
  "snyk.io",
  "npmjs",
];

/** Heuristic: does this image URL look like a status/shields-style badge? */
export function isBadge(url) {
  return BADGE_HOSTS.some((host) => new RegExp(host, "i").test(url));
}
