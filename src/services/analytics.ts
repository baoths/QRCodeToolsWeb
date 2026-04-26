type AnalyticsEvent =
  | "generate_success"
  | "decode_success"
  | "download_click"
  | "language_switch"
  | "theme_switch";

export const trackEvent = (event: AnalyticsEvent, metadata?: Record<string, unknown>): void => {
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.info("[analytics]", event, metadata ?? {});
  }
};
