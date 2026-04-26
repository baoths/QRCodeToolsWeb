import type { HistoryDraft, HistoryEntry, Language, Theme } from "../types";
import { isLanguage } from "../i18n";

export const STORAGE_KEYS = {
  language: "qrcode_tools_lang",
  theme: "qrcode_tools_theme",
  history: "qrcode_tools_history"
} as const;

export const HISTORY_RETENTION_MS = 48 * 60 * 60 * 1000;
const HISTORY_MAX_ITEMS = 30;

const isTheme = (value: string): value is Theme => value === "light" || value === "dark";

const readStorage = (key: string): string | undefined => {
  try {
    const value = window.localStorage.getItem(key);
    return value ?? undefined;
  } catch (_error) {
    return undefined;
  }
};

const writeStorage = (key: string, value: string): void => {
  try {
    window.localStorage.setItem(key, value);
  } catch (_error) {
    // Ignore unavailable localStorage environments.
  }
};

const removeStorage = (key: string): void => {
  try {
    window.localStorage.removeItem(key);
  } catch (_error) {
    // Ignore unavailable localStorage environments.
  }
};

const isHistoryEntry = (value: unknown): value is HistoryEntry => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const entry = value as Partial<HistoryEntry>;

  return (
    typeof entry.id === "string" &&
    typeof entry.action === "string" &&
    typeof entry.payloadType === "string" &&
    typeof entry.preview === "string" &&
    typeof entry.timestamp === "number"
  );
};

export const getStoredLanguage = (): Language | undefined => {
  const value = readStorage(STORAGE_KEYS.language);

  if (value && isLanguage(value)) {
    return value;
  }

  return undefined;
};

export const setStoredLanguage = (language: Language): void => {
  writeStorage(STORAGE_KEYS.language, language);
};

export const getStoredTheme = (): Theme | undefined => {
  const value = readStorage(STORAGE_KEYS.theme);

  if (value && isTheme(value)) {
    return value;
  }

  return undefined;
};

export const setStoredTheme = (theme: Theme): void => {
  writeStorage(STORAGE_KEYS.theme, theme);
};

export const pruneHistoryEntries = (
  entries: HistoryEntry[],
  now = Date.now()
): HistoryEntry[] =>
  entries
    .filter((entry) => now - entry.timestamp <= HISTORY_RETENTION_MS)
    .sort((left, right) => right.timestamp - left.timestamp)
    .slice(0, HISTORY_MAX_ITEMS);

const readRawHistory = (): HistoryEntry[] => {
  const raw = readStorage(STORAGE_KEYS.history);

  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(isHistoryEntry);
  } catch (_error) {
    return [];
  }
};

const writeHistory = (entries: HistoryEntry[]): void => {
  if (!entries.length) {
    removeStorage(STORAGE_KEYS.history);
    return;
  }

  writeStorage(STORAGE_KEYS.history, JSON.stringify(entries));
};

export const loadHistoryEntries = (): HistoryEntry[] => {
  const rawEntries = readRawHistory();
  const prunedEntries = pruneHistoryEntries(rawEntries);

  if (prunedEntries.length !== rawEntries.length) {
    writeHistory(prunedEntries);
  }

  return prunedEntries;
};

export const appendHistoryEntry = (draft: HistoryDraft): HistoryEntry[] => {
  const entry: HistoryEntry = {
    ...draft,
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 9)}`,
    timestamp: Date.now()
  };

  const current = loadHistoryEntries();
  const next = pruneHistoryEntries([entry, ...current]);
  writeHistory(next);
  return next;
};

export const clearHistoryEntries = (): void => {
  removeStorage(STORAGE_KEYS.history);
};
