import en from "./en.json";
import vi from "./vi.json";
import type { Language } from "../types";

export type TranslationKey = keyof typeof en;

type Dictionary = typeof en;

const dictionaries: Record<Language, Dictionary> = {
  en,
  vi
};

export const isLanguage = (value: string): value is Language => value === "en" || value === "vi";

export const translate = (language: Language, key: string): string => {
  const dictionary = dictionaries[language];
  const current = dictionary[key as TranslationKey];

  if (current) {
    return current;
  }

  const fallback = dictionaries.en[key as TranslationKey];

  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.warn(`[i18n] missing translation key: ${key} (language: ${language})`);
  }

  return fallback || key;
};
