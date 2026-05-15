import type { ScanResult } from "../types";

// Words that should never be treated as a sticker code, even though they match [A-Z]{3}.
const BLOCKLIST = new Set([
  "FIF",
  "FIFA",
  "FWC",
  "TM",
  "SPA",
  "INC",
  "LTD",
  "WWW",
  "COM",
  "AND",
  "THE",
  "FOR",
  "ALL",
]);

// Allow FWC since it's a valid code in the album. Remove from blocklist.
BLOCKLIST.delete("FWC");

function cleanText(input: string): string {
  return input
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, " ")
    .replace(/[^A-Za-z0-9\s\-:.]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractStickerInfo(rawText: string): ScanResult {
  const text = cleanText(rawText);

  // Strong combined pattern first: CODE then number with optional separator.
  // e.g. "MEX 13", "MEX13", "MEX-13"
  const combined = text.match(/\b([A-Za-z]{3})\s*[-\s]?\s*(\d{1,2})\b/);

  let code: string | null = null;
  let number: number | null = null;

  if (combined) {
    const candidateCode = combined[1].toUpperCase();
    const candidateNumber = parseInt(combined[2], 10);
    if (!BLOCKLIST.has(candidateCode) && candidateNumber >= 1 && candidateNumber <= 99) {
      code = candidateCode;
      number = candidateNumber;
    }
  }

  // Fallback: look for separate occurrences.
  if (!code) {
    const codes = [...text.matchAll(/\b([A-Za-z]{3})\b/g)]
      .map((m) => m[1].toUpperCase())
      .filter((c) => !BLOCKLIST.has(c));
    if (codes.length > 0) {
      code = codes[0];
    }
  }

  if (number === null) {
    const numbers = [...text.matchAll(/\b(\d{1,2})\b/g)]
      .map((m) => parseInt(m[1], 10))
      .filter((n) => n >= 1 && n <= 99);
    if (numbers.length > 0) {
      number = numbers[0];
    }
  }

  return { code, number, rawText };
}
