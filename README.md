# README Roaster

> Audits a GitHub README for clarity, install steps, examples, badges, and missing screenshots — then roasts it to your face.

![CI](https://img.shields.io/github/actions/workflow/status/wenweilee12345/readme-roaster/ci.yml?branch=main)
![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)

README Roaster is a tiny, **zero-dependency** CLI that reads a Markdown README,
checks it against the things adopters actually look for, and hands back a score
out of 100, a letter grade, and a blunt roast of everything you forgot.

It dogfoods itself: every push roasts this very README in CI and fails the build
if it drops below a B.

![demo](docs/demo.svg)

## Why

Most READMEs fail strangers at the first 10 seconds: no description, no install
command, no example, no proof it works. README Roaster turns that gut-check into
a repeatable, scriptable audit you can wire into CI.

## Installation

Run it directly with `npx` (no install):

```bash
npx readme-roaster README.md
```

Or install it globally:

```bash
npm install -g readme-roaster
```

Or clone and run from source (zero dependencies, Node 18+):

```bash
git clone https://github.com/wenweilee12345/readme-roaster.git
cd readme-roaster
node bin/cli.js README.md
```

## Usage

```bash
# Roast the README in the current directory
readme-roaster

# Roast a specific file
readme-roaster docs/README.md

# Machine-readable output for tooling
readme-roaster --json

# CI gate: exit non-zero if the score is below 80
readme-roaster --min 80
```

### Example output

```text
README Roaster
   auditing: README.md

PASS  Has a clear title (10/10)
      Title "README Roaster" - present and accounted for.
PASS  Has a one-line description (12/12)
      Nice - there's a real sentence explaining what this does.
PASS  Has install / setup steps (18/18)
      Install steps with a copy-paste command. This is the bare minimum done right.
WARN  Has a screenshot or demo (0/15)
      No screenshot of the CLI in action. A terminal GIF would sell this in 2 seconds.
      -> Add a screenshot or terminal recording showing the tool running.

------------------------------------------------
Score: 88/100  [B]  #################---
Solid. A little polish from greatness.
```

## What it checks

| Rule | Weight | Looks for |
|------|-------:|-----------|
| Title | 10 | A single top-level `#` heading near the top |
| Description | 12 | A real sentence under the title |
| Install steps | 18 | An install/setup heading **and** a copy-paste command |
| Usage examples | 20 | A usage/example heading **and** code blocks |
| Badges | 10 | shields.io / status / version badges |
| Screenshot or demo | 15 | A non-badge image or recording |
| License | 8 | A license section or recognized SPDX name |
| Clarity & structure | 7 | Sensible length and enough sections to scan |

Scores are weighted and normalized to **0-100**, then mapped to a letter grade
(A >= 90, B >= 80, C >= 70, D >= 60, F otherwise).

## Use as a library

```js
import { audit } from "readme-roaster";
import { readFileSync } from "node:fs";

const { score, grade, results } = audit(readFileSync("README.md", "utf8"));
console.log(`${score}/100 (${grade})`);
```

## Use in CI

```yaml
# .github/workflows/readme.yml
- run: npx readme-roaster README.md --min 80
```

## Development

```bash
npm test            # run the test suite (node --test)
npm run roast       # roast this project's own README
```

## Contributing

Issues and PRs welcome. New rules live in [`src/rules.js`](src/rules.js) — each
rule is a pure function returning a score, a roast, and a tip.

## License

[MIT](LICENSE)
