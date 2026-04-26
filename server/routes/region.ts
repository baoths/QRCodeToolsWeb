import { Request, Router } from "express";
import type { ServerConfig } from "../config";

const GEO_HEADERS = [
  "cf-ipcountry",
  "x-vercel-ip-country",
  "x-country-code",
  "x-geo-country",
  "x-appengine-country"
] as const;

const normalizeCountry = (value: unknown): string | undefined => {
  if (typeof value !== "string") {
    return undefined;
  }

  const cleaned = value.trim().toUpperCase();

  if (/^[A-Z]{2}$/.test(cleaned)) {
    return cleaned;
  }

  return undefined;
};

const localeToRegion = (locale: string): string | undefined => {
  const localeTrimmed = locale.trim();

  if (!localeTrimmed) {
    return undefined;
  }

  const localePart = localeTrimmed.split(",")[0]?.split(";")[0] ?? "";

  try {
    const intlLocale = new Intl.Locale(localePart);

    if (intlLocale.region) {
      return intlLocale.region.toUpperCase();
    }
  } catch (_error) {
    const match = localePart.match(/[-_]([a-zA-Z]{2})$/);

    if (match) {
      return match[1].toUpperCase();
    }
  }

  if (localePart.toLowerCase().startsWith("vi")) {
    return "VN";
  }

  return undefined;
};

const extractCountryFromHeaders = (req: Request): string | undefined => {
  for (const header of GEO_HEADERS) {
    const value = req.header(header);
    const country = normalizeCountry(value);

    if (country) {
      return country;
    }
  }

  return undefined;
};

export const createRegionRouter = (config: ServerConfig): Router => {
  const router = Router();

  router.get("/", (req, res) => {
    if (!config.enableRegionLookup) {
      res.status(200).json({
        countryCode: config.defaultLanguage === "vi" ? "VN" : "US",
        source: "disabled-default"
      });
      return;
    }

    const trustedHeaderCountry = extractCountryFromHeaders(req);

    if (trustedHeaderCountry) {
      res.status(200).json({
        countryCode: trustedHeaderCountry,
        source: "proxy-header"
      });
      return;
    }

    const localeCountry = localeToRegion(req.header("accept-language") ?? "");

    if (localeCountry) {
      res.status(200).json({
        countryCode: localeCountry,
        source: "accept-language"
      });
      return;
    }

    const timezoneHeader = req.header("x-timezone")?.trim();

    if (timezoneHeader === "Asia/Ho_Chi_Minh") {
      res.status(200).json({
        countryCode: "VN",
        source: "timezone-hint"
      });
      return;
    }

    res.status(200).json({
      countryCode: null,
      source: "unknown"
    });
  });

  return router;
};
