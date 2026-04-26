import type { Language, Theme, ToastKind, TranslateFn } from "../../types";

interface SettingsPageProps {
  language: Language;
  theme: Theme;
  onLanguageChange: (language: Language) => void;
  onThemeChange: (theme: Theme) => void;
  onClearHistory: () => void;
  onToast: (kind: ToastKind, message: string) => void;
  t: TranslateFn;
}

export const SettingsPage = ({
  language,
  theme,
  onLanguageChange,
  onThemeChange,
  onClearHistory,
  onToast,
  t
}: SettingsPageProps) => {
  const clearHistory = (): void => {
    const confirmed = window.confirm(t("settings.clearConfirm"));

    if (!confirmed) {
      return;
    }

    onClearHistory();
    onToast("success", t("toast.historyCleared"));
  };

  return (
    <section className="panel panel-wide">
      <header className="panel-head">
        <h2>{t("settings.title")}</h2>
        <p>{t("settings.description")}</p>
      </header>

      <div className="settings-grid">
        <div className="setting-block">
          <h3>{t("settings.language")}</h3>
          <div className="button-row">
            <button
              type="button"
              className={language === "en" ? "btn btn-primary" : "btn btn-secondary"}
              onClick={() => {
                onLanguageChange("en");
              }}
            >
              {t("language.english")}
            </button>
            <button
              type="button"
              className={language === "vi" ? "btn btn-primary" : "btn btn-secondary"}
              onClick={() => {
                onLanguageChange("vi");
              }}
            >
              {t("language.vietnamese")}
            </button>
          </div>
        </div>

        <div className="setting-block">
          <h3>{t("settings.theme")}</h3>
          <div className="button-row">
            <button
              type="button"
              className={theme === "light" ? "btn btn-primary" : "btn btn-secondary"}
              onClick={() => {
                onThemeChange("light");
              }}
            >
              {t("header.light")}
            </button>
            <button
              type="button"
              className={theme === "dark" ? "btn btn-primary" : "btn btn-secondary"}
              onClick={() => {
                onThemeChange("dark");
              }}
            >
              {t("header.dark")}
            </button>
          </div>
        </div>
      </div>

      <div className="setting-block">
        <h3>{t("settings.clearHistory")}</h3>
        <p>{t("settings.retention")}</p>
        <button type="button" className="btn btn-danger" onClick={clearHistory}>
          {t("settings.clearHistory")}
        </button>
      </div>
    </section>
  );
};
