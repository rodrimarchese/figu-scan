export type Sticker = {
  code: string;
  number: number;
};

export type ScanStatus = "idle" | "scanning" | "match" | "no-match" | "error";

export type ScanResult = {
  code: string | null;
  number: number | null;
  rawText: string;
};

export type HistoryEntry = {
  id: string;
  code: string;
  number: number;
  match: boolean;
  at: number;
};

export type MissingList = {
  raw: string;
  keys: Set<string>;
  parsedLines: number;
  ignoredLines: string[];
};
