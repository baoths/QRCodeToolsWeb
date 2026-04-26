import { useCallback, useEffect, useMemo, useState } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Footer } from "./components/Footer";
import { Header } from "./components/Header";
import { NavTabs } from "./components/NavTabs";
import { ToastStack } from "./components/ToastStack";
import { translate } from "./i18n";
import { DecodePage } from "./features/decoder/DecodePage";
import { GeneratePage } from "./features/generator/GeneratePage";
import { HistoryPage } from "./features/history/HistoryPage";
import { SettingsPage } from "./features/settings/SettingsPage";
import { trackEvent } from "./services/analytics";
import { getDefaultLanguage, lookupRegionCountryCode } from "./services/region";
import {
  appendHistoryEntry,
  clearHistoryEntries,
  getStoredLanguage,
  getStoredTheme,
  loadHistoryEntries,
  setStoredLanguage,
  setStoredTheme
} from "./services/storage";
import type { HistoryDraft, HistoryEntry, Language, Theme, ToastKind, ToastMessage } from "./types";

const getSystemTheme = (): Theme => {
  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }

  return "light";
};

const pushUniqueToast = (current: ToastMessage[], toast: ToastMessage): ToastMessage[] => {
  if (current.some((entry) => entry.message === toast.message && entry.kind === toast.kind)) {
    return current;
  }

  return [...current, toast].slice(-5);
};

export const App = () => {
  const [theme, setTheme] = useState<Theme>(() => getStoredTheme() ?? getSystemTheme());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistoryEntries());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const storedLanguage = useMemo(() => getStoredLanguage(), []);
  const [language, setLanguageState] = useState<Language>(() => {
    if (storedLanguage) {
      return storedLanguage;
    }

    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return getDefaultLanguage(undefined, navigator.language, timezone);
  });
  const [manualLanguageSelection, setManualLanguageSelection] = useState(Boolean(storedLanguage));

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    setStoredTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (storedLanguage || manualLanguageSelection) {
      return;
    }

    let isActive = true;

    lookupRegionCountryCode().then((countryCode) => {
      if (!isActive || !countryCode) {
        return;
      }

      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const nextLanguage = getDefaultLanguage(countryCode, navigator.language, timezone);
      setLanguageState(nextLanguage);
    });

    return () => {
      isActive = false;
    };
  }, [manualLanguageSelection, storedLanguage]);

  const t = useCallback((key: string): string => translate(language, key), [language]);

  const setLanguage = useCallback(
    (nextLanguage: Language) => {
      setManualLanguageSelection(true);
      setLanguageState(nextLanguage);
      setStoredLanguage(nextLanguage);
      trackEvent("language_switch", { language: nextLanguage });
    },
    [setManualLanguageSelection]
  );

  const toggleTheme = useCallback(() => {
    setTheme((previous) => {
      const next = previous === "light" ? "dark" : "light";
      trackEvent("theme_switch", { theme: next });
      return next;
    });
  }, []);

  const setThemeMode = useCallback((nextTheme: Theme) => {
    setTheme(nextTheme);
    trackEvent("theme_switch", { theme: nextTheme });
  }, []);

  const pushToast = useCallback((kind: ToastKind, message: string) => {
    const toast: ToastMessage = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2, 9)}`,
      kind,
      message
    };

    setToasts((current) => pushUniqueToast(current, toast));

    window.setTimeout(() => {
      setToasts((current) => current.filter((entry) => entry.id !== toast.id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const addHistoryEntry = useCallback((draft: HistoryDraft) => {
    const next = appendHistoryEntry(draft);
    setHistory(next);
  }, []);

  const clearHistory = useCallback(() => {
    clearHistoryEntries();
    setHistory([]);
  }, []);

  return (
    <HashRouter>
      <div className="app-shell">
        <div className="app-glow app-glow-a" aria-hidden="true" />
        <div className="app-glow app-glow-b" aria-hidden="true" />

        <Header
          language={language}
          onLanguageChange={setLanguage}
          theme={theme}
          onThemeToggle={toggleTheme}
          t={t}
        />

        <NavTabs t={t} />

        <main className="content-wrap">
          <Routes>
            <Route
              path="/"
              element={<GeneratePage t={t} onAddHistory={addHistoryEntry} onToast={pushToast} />}
            />
            <Route
              path="/decode"
              element={<DecodePage t={t} onAddHistory={addHistoryEntry} onToast={pushToast} />}
            />
            <Route
              path="/history"
              element={<HistoryPage entries={history} onClearHistory={clearHistory} t={t} />}
            />
            <Route
              path="/settings"
              element={
                <SettingsPage
                  language={language}
                  theme={theme}
                  onLanguageChange={setLanguage}
                  onThemeChange={setThemeMode}
                  onClearHistory={clearHistory}
                  onToast={pushToast}
                  t={t}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <Footer t={t} />
        <ToastStack toasts={toasts} onDismiss={dismissToast} dismissLabel={t("common.dismiss")} />
      </div>
    </HashRouter>
  );
};
