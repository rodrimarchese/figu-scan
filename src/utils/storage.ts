import type { HistoryEntry } from "../types";

const KEYS = {
  list: "figuscan.list",
  history: "figuscan.history",
  sample: "figuscan.sample",
  apiKey: "figuscan.apiKey",
  model: "figuscan.model",
  interval: "figuscan.interval",
};

export const storage = {
  loadList(): string {
    return localStorage.getItem(KEYS.list) ?? "";
  },
  saveList(raw: string) {
    localStorage.setItem(KEYS.list, raw);
  },
  loadHistory(): HistoryEntry[] {
    try {
      const raw = localStorage.getItem(KEYS.history);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },
  saveHistory(history: HistoryEntry[]) {
    localStorage.setItem(KEYS.history, JSON.stringify(history.slice(0, 30)));
  },
  loadSample(): string | null {
    return localStorage.getItem(KEYS.sample);
  },
  saveSample(dataUrl: string | null) {
    if (dataUrl) localStorage.setItem(KEYS.sample, dataUrl);
    else localStorage.removeItem(KEYS.sample);
  },
  loadApiKey(): string {
    return localStorage.getItem(KEYS.apiKey) ?? "";
  },
  saveApiKey(key: string) {
    if (key) localStorage.setItem(KEYS.apiKey, key);
    else localStorage.removeItem(KEYS.apiKey);
  },
  loadModel(): string {
    return localStorage.getItem(KEYS.model) ?? "";
  },
  saveModel(model: string) {
    if (model) localStorage.setItem(KEYS.model, model);
    else localStorage.removeItem(KEYS.model);
  },
  loadInterval(): number {
    const v = parseInt(localStorage.getItem(KEYS.interval) ?? "", 10);
    return Number.isFinite(v) && v >= 300 ? v : 1500;
  },
  saveInterval(ms: number) {
    localStorage.setItem(KEYS.interval, String(ms));
  },
};
