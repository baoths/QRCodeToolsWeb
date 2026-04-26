import type { TranslateFn } from "../types";

interface FooterProps {
  t: TranslateFn;
}

export const Footer = ({ t }: FooterProps) => (
  <footer className="footer">
    <span>
      {t("footer.version")} 0.1.0
    </span>
    <span>{t("footer.privacy")}</span>
    <span>{t("footer.deploy")}</span>
  </footer>
);
