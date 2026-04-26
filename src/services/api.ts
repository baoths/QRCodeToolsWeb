const env = import.meta.env;

const normalizeBase = (value: string | undefined): string => {
  if (!value) {
    return "";
  }

  return value.endsWith("/") ? value.slice(0, -1) : value;
};

const parseBool = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined) {
    return fallback;
  }

  return value.toLowerCase() === "true";
};

const parseNumber = (value: string | undefined, fallback: number): number => {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return parsed;
};

export const apiBaseUrl = normalizeBase(env.VITE_API_BASE_URL);

export const regionLookupEnabled = parseBool(env.VITE_ENABLE_REGION_LOOKUP, true);

export const regionLookupTimeoutMs = parseNumber(env.VITE_REGION_LOOKUP_TIMEOUT_MS, 1200);

export const defaultLanguageEnv = env.VITE_DEFAULT_LANGUAGE?.toLowerCase() === "vi" ? "vi" : "en";

export const buildApiUrl = (path: string): string => {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (!apiBaseUrl) {
    return normalizedPath;
  }

  return `${apiBaseUrl}${normalizedPath}`;
};
