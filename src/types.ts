export type Language = "en" | "vi";

export type Theme = "light" | "dark";

export type PayloadType = "text" | "url" | "email" | "phone" | "wifi";

export type HistoryAction = "generate" | "decode";

export interface HistoryDraft {
  action: HistoryAction;
  payloadType: string;
  preview: string;
  details?: Record<string, string | number | boolean>;
}

export interface HistoryEntry extends HistoryDraft {
  id: string;
  timestamp: number;
}

export type ToastKind = "success" | "info" | "warning" | "error";

export interface ToastMessage {
  id: string;
  kind: ToastKind;
  message: string;
}

export type TranslateFn = (key: string) => string;
