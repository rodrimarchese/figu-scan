import type { MissingList } from "../types";

const IGNORED_PATTERNS = [
  /^figuritas app/i,
  /^usa\b/i,
  /^me faltan/i,
  /^descarga/i,
  /^https?:\/\//i,
];

const stripEmojis = (s: string): string =>
  // Remove most emoji ranges + variation selectors + ZWJ + regional indicators.
  s.replace(
    /[\u{1F1E6}-\u{1F1FF}\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu,
    ""
  );

export function parseMissingList(raw: string): MissingList {
  const keys = new Set<string>();
  const ignored: string[] = [];
  let parsedLines = 0;

  const lines = raw.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (IGNORED_PATTERNS.some((p) => p.test(line))) {
      continue;
    }

    const cleaned = stripEmojis(line).replace(/\s+/g, " ").trim();

    // Expected: "CODE: 1, 2, 3"
    const match = cleaned.match(/^([A-Za-z]{3})\s*:\s*(.+)$/);
    if (!match) {
      ignored.push(line);
      continue;
    }

    const code = match[1].toUpperCase();
    const numbersPart = match[2];
    const numbers = numbersPart
      .split(/[,\s]+/)
      .map((n) => n.trim())
      .filter(Boolean)
      .map((n) => parseInt(n, 10))
      .filter((n) => Number.isFinite(n) && n > 0);

    if (numbers.length === 0) {
      ignored.push(line);
      continue;
    }

    for (const n of numbers) {
      keys.add(`${code}-${n}`);
    }
    parsedLines += 1;
  }

  return { raw, keys, parsedLines, ignoredLines: ignored };
}

export function makeKey(code: string, number: number): string {
  return `${code.toUpperCase()}-${number}`;
}
