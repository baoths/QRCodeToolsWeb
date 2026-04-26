import { NavLink } from "react-router-dom";
import type { TranslateFn } from "../types";

interface NavTabsProps {
  t: TranslateFn;
}

const getClassName = ({ isActive }: { isActive: boolean }): string =>
  isActive ? "nav-tab is-active" : "nav-tab";

export const NavTabs = ({ t }: NavTabsProps) => (
  <nav className="tabs" aria-label="Main navigation">
    <NavLink to="/" className={getClassName} end>
      {t("nav.generate")}
    </NavLink>
    <NavLink to="/decode" className={getClassName}>
      {t("nav.decode")}
    </NavLink>
    <NavLink to="/history" className={getClassName}>
      {t("nav.history")}
    </NavLink>
    <NavLink to="/settings" className={getClassName}>
      {t("nav.settings")}
    </NavLink>
  </nav>
);
