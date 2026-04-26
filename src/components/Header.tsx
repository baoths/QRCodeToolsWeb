import type { Language, Theme, TranslateFn } from "../types";

interface HeaderProps {
  language: Language;
  onLanguageChange: (language: Language) => void;
  theme: Theme;
  onThemeToggle: () => void;
  t: TranslateFn;
}

export const Header = ({ language, onLanguageChange, theme, onThemeToggle, t }: HeaderProps) => (
  <header className="topbar">
    <div className="brand">
      <div className="brand-mark" aria-hidden="true">
        QR
      </div>
      <div>
        <h1>{t("app.title")}</h1>
        <p>{t("app.tagline")}</p>
      </div>
    </div>

    <div className="topbar-controls">
      <div className="control-group" role="group" aria-label={t("header.language")}>
        <span>{t("header.language")}</span>
        <div className="chip-group">
          <button
            type="button"
            className={language === "en" ? "chip is-active" : "chip"}
            onClick={() => onLanguageChange("en")}
          >
            EN
          </button>
          <button
            type="button"
            className={language === "vi" ? "chip is-active" : "chip"}
            onClick={() => onLanguageChange("vi")}
          >
            VI
          </button>
        </div>
      </div>

      <div className="control-group" role="group" aria-label={t("header.theme")}>
        <span>{t("header.theme")}</span>
        <button
          type="button"
          className="chip"
          onClick={onThemeToggle}
          aria-label={theme === "light" ? t("header.dark") : t("header.light")}
        >
          {theme === "light" ? t("header.dark") : t("header.light")}
        </button>
      </div>
    </div>
  </header>
);
