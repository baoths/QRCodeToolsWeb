import { buildApiUrl, regionLookupEnabled, regionLookupTimeoutMs } from "./api";
import type { Language } from "../types";

const localeToRegion = (locale?: string): string | undefined => {
  if (!locale) {
    return undefined;
  }

  const localePart = locale.split(",")[0]?.split(";")[0]?.trim();

  if (!localePart) {
    return undefined;
  }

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

const timezoneLooksVietnam = (timezone?: string): boolean => timezone === "Asia/Ho_Chi_Minh";

export const getDefaultLanguage = (
  regionCode?: string | null,
  browserLocale?: string,
  timezone?: string
): Language => {
  const normalizedRegion = regionCode?.trim().toUpperCase();

  if (normalizedRegion) {
    return normalizedRegion === "VN" ? "vi" : "en";
  }

  const localeRegion = localeToRegion(browserLocale);

  if (localeRegion === "VN") {
    return "vi";
  }

  if (browserLocale?.toLowerCase().startsWith("vi")) {
    return "vi";
  }

  if (timezoneLooksVietnam(timezone)) {
    return "vi";
  }

  return "en";
};

export const lookupRegionCountryCode = async (): Promise<string | undefined> => {
  if (!regionLookupEnabled) {
    return undefined;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), regionLookupTimeoutMs);

  try {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const response = await fetch(buildApiUrl("/api/region"), {
      signal: controller.signal,
      headers: {
        "x-timezone": timezone || ""
      }
    });

    if (!response.ok) {
      return undefined;
    }

    const payload = (await response.json()) as { countryCode?: string | null };

    if (typeof payload.countryCode === "string" && payload.countryCode.length === 2) {
      return payload.countryCode.toUpperCase();
    }

    return undefined;
  } catch (_error) {
    return undefined;
  } finally {
    window.clearTimeout(timeoutId);
  }
};
