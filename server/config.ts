export interface ServerConfig {
  port: number;
  nodeEnv: string;
  defaultLanguage: "en" | "vi";
  enableRegionLookup: boolean;
  regionLookupTimeoutMs: number;
  corsOrigin?: string;
  logLevel: string;
}

const normalizeLanguage = (value?: string): "en" | "vi" => {
  if (value?.toLowerCase() === "vi") {
    return "vi";
  }

  return "en";
};

const normalizeBoolean = (value: string | undefined, fallback = true): boolean => {
  if (value === undefined) {
    return fallback;
  }

  return value.toLowerCase() === "true";
};

const normalizeNumber = (value: string | undefined, fallback: number): number => {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return parsed;
};

export const serverConfig: ServerConfig = {
  port: normalizeNumber(process.env.PORT, 8787),
  nodeEnv: process.env.NODE_ENV || "development",
  defaultLanguage: normalizeLanguage(process.env.DEFAULT_LANGUAGE),
  enableRegionLookup: normalizeBoolean(process.env.ENABLE_REGION_LOOKUP, true),
  regionLookupTimeoutMs: normalizeNumber(process.env.REGION_LOOKUP_TIMEOUT_MS, 1200),
  corsOrigin: process.env.CORS_ORIGIN,
  logLevel: process.env.LOG_LEVEL || "info"
};
