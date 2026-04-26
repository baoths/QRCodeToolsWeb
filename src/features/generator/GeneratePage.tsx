import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { trackEvent } from "../../services/analytics";
import type { HistoryDraft, PayloadType, ToastKind, TranslateFn } from "../../types";

type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";

interface GeneratePageProps {
  t: TranslateFn;
  onAddHistory: (entry: HistoryDraft) => void;
  onToast: (kind: ToastKind, message: string) => void;
}

interface WifiForm {
  ssid: string;
  password: string;
  encryption: "WPA" | "WEP" | "nopass";
}

const SIZE_OPTIONS = [180, 220, 260, 320];
const CORRECTION_LEVELS: ErrorCorrectionLevel[] = ["L", "M", "Q", "H"];

const trimPreview = (value: string): string => (value.length > 96 ? `${value.slice(0, 96)}...` : value);

const escapeWifiValue = (value: string): string => value.replace(/([\\;,:\"])/g, "\\$1");

const isLikelyUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch (_error) {
    return false;
  }
};

const isLikelyEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const isLikelyPhone = (value: string): boolean => /^\+?[0-9()\-\s]{6,20}$/.test(value.trim());

const createDownload = (href: string, fileName: string): void => {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = fileName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
};

export const GeneratePage = ({ t, onAddHistory, onToast }: GeneratePageProps) => {
  const [payloadType, setPayloadType] = useState<PayloadType>("text");
  const [payloadInput, setPayloadInput] = useState("");
  const [wifiForm, setWifiForm] = useState<WifiForm>({ ssid: "", password: "", encryption: "WPA" });
  const [size, setSize] = useState<number>(260);
  const [correction, setCorrection] = useState<ErrorCorrectionLevel>("M");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrSvgMarkup, setQrSvgMarkup] = useState("");
  const [validationError, setValidationError] = useState("");

  const payloadValue = useMemo(() => {
    if (payloadType === "wifi") {
      const ssid = escapeWifiValue(wifiForm.ssid.trim());
      const password = escapeWifiValue(wifiForm.password.trim());
      return `WIFI:T:${wifiForm.encryption};S:${ssid};P:${password};;`;
    }

    return payloadInput.trim();
  }, [payloadInput, payloadType, wifiForm]);

  const payloadValidation = useMemo(() => {
    if (payloadType === "wifi") {
      if (!wifiForm.ssid.trim()) {
        return t("generator.validation.wifiSsid");
      }

      return "";
    }

    const value = payloadInput.trim();

    if (!value) {
      return t("generator.validation.required");
    }

    if (payloadType === "url" && !isLikelyUrl(value)) {
      return t("generator.validation.invalidUrl");
    }

    if (payloadType === "email" && !isLikelyEmail(value)) {
      return t("generator.validation.invalidEmail");
    }

    if (payloadType === "phone" && !isLikelyPhone(value)) {
      return t("generator.validation.invalidPhone");
    }

    return "";
  }, [payloadInput, payloadType, t, wifiForm]);

  useEffect(() => {
    if (!payloadValue || payloadValidation) {
      setQrDataUrl("");
      setQrSvgMarkup("");
      setValidationError(payloadValidation);
      return;
    }

    let cancelled = false;

    const timer = window.setTimeout(() => {
      Promise.all([
        QRCode.toDataURL(payloadValue, {
          width: size,
          errorCorrectionLevel: correction,
          margin: 1,
          color: {
            dark: "#062f2b",
            light: "#ffffff"
          }
        }),
        QRCode.toString(payloadValue, {
          type: "svg",
          width: size,
          errorCorrectionLevel: correction,
          margin: 1,
          color: {
            dark: "#062f2b",
            light: "#ffffff"
          }
        })
      ])
        .then(([dataUrl, svgMarkup]) => {
          if (cancelled) {
            return;
          }

          setQrDataUrl(dataUrl);
          setQrSvgMarkup(svgMarkup);
          setValidationError("");
        })
        .catch(() => {
          if (!cancelled) {
            setValidationError(t("generator.validation.required"));
          }
        });
    }, 130);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [correction, payloadValidation, payloadValue, size, t]);

  const commitGenerate = (): void => {
    if (!payloadValue || payloadValidation || !qrDataUrl) {
      setValidationError(payloadValidation || t("generator.validation.required"));
      return;
    }

    onAddHistory({
      action: "generate",
      payloadType,
      preview: trimPreview(payloadValue),
      details: {
        size,
        correction
      }
    });

    trackEvent("generate_success", { payloadType, size, correction });
    onToast("success", t("toast.generateSuccess"));
  };

  const resetForm = (): void => {
    setPayloadInput("");
    setWifiForm({ ssid: "", password: "", encryption: "WPA" });
    setValidationError("");
  };

  const handleDownloadPng = (): void => {
    if (!qrDataUrl) {
      return;
    }

    createDownload(qrDataUrl, "qrcode-tools.png");
    trackEvent("download_click", { type: "png" });
    onToast("info", t("toast.downloadReady"));
  };

  const handleDownloadSvg = (): void => {
    if (!qrSvgMarkup) {
      return;
    }

    const blob = new Blob([qrSvgMarkup], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    createDownload(url, "qrcode-tools.svg");
    URL.revokeObjectURL(url);
    trackEvent("download_click", { type: "svg" });
    onToast("info", t("toast.downloadReady"));
  };

  const handleCopyImage = async (): Promise<void> => {
    if (!qrDataUrl) {
      return;
    }

    if (!(navigator.clipboard && typeof ClipboardItem !== "undefined")) {
      onToast("warning", t("toast.copyFail"));
      return;
    }

    try {
      const blob = await (await fetch(qrDataUrl)).blob();
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob
        })
      ]);
      onToast("success", t("toast.copySuccess"));
    } catch (_error) {
      onToast("warning", t("toast.copyFail"));
    }
  };

  const handleShare = async (): Promise<void> => {
    if (!qrDataUrl) {
      return;
    }

    if (typeof navigator.share !== "function") {
      onToast("warning", t("toast.shareUnavailable"));
      return;
    }

    try {
      const blob = await (await fetch(qrDataUrl)).blob();
      const file = new File([blob], "qrcode-tools.png", { type: "image/png" });

      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "QRCodeTools",
          text: payloadValue,
          files: [file]
        });
      } else {
        await navigator.share({
          title: "QRCodeTools",
          text: payloadValue
        });
      }

      onToast("success", t("toast.shareSuccess"));
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        onToast("warning", t("toast.shareFailed"));
      }
    }
  };

  const payloadInputKey = `generator.payloadPlaceholder.${payloadType}`;

  return (
    <section className="page-grid">
      <article className="panel">
        <header className="panel-head">
          <h2>{t("generator.title")}</h2>
          <p>{t("generator.description")}</p>
        </header>

        <div className="field">
          <label htmlFor="payloadType">{t("generator.payloadType")}</label>
          <select
            id="payloadType"
            className="select"
            value={payloadType}
            onChange={(event) => setPayloadType(event.target.value as PayloadType)}
          >
            <option value="text">{t("generator.mode.text")}</option>
            <option value="url">{t("generator.mode.url")}</option>
            <option value="email">{t("generator.mode.email")}</option>
            <option value="phone">{t("generator.mode.phone")}</option>
            <option value="wifi">{t("generator.mode.wifi")}</option>
          </select>
        </div>

        {payloadType === "wifi" ? (
          <>
            <div className="field">
              <label htmlFor="wifiSsid">{t("generator.wifi.ssid")}</label>
              <input
                id="wifiSsid"
                className="text-input"
                value={wifiForm.ssid}
                onChange={(event) => setWifiForm((current) => ({ ...current, ssid: event.target.value }))}
              />
            </div>

            <div className="field">
              <label htmlFor="wifiPassword">{t("generator.wifi.password")}</label>
              <input
                id="wifiPassword"
                className="text-input"
                value={wifiForm.password}
                onChange={(event) =>
                  setWifiForm((current) => ({ ...current, password: event.target.value }))
                }
              />
            </div>

            <div className="field">
              <label htmlFor="wifiEncryption">{t("generator.wifi.encryption")}</label>
              <select
                id="wifiEncryption"
                className="select"
                value={wifiForm.encryption}
                onChange={(event) =>
                  setWifiForm((current) => ({
                    ...current,
                    encryption: event.target.value as WifiForm["encryption"]
                  }))
                }
              >
                <option value="WPA">{t("generator.wifi.encryption.wpa")}</option>
                <option value="WEP">{t("generator.wifi.encryption.wep")}</option>
                <option value="nopass">{t("generator.wifi.encryption.open")}</option>
              </select>
            </div>
          </>
        ) : (
          <div className="field">
            <label htmlFor="payloadInput">{t("generator.payloadInput")}</label>
            <textarea
              id="payloadInput"
              className="text-area"
              rows={4}
              value={payloadInput}
              onChange={(event) => setPayloadInput(event.target.value)}
              placeholder={t(payloadInputKey)}
            />
          </div>
        )}

        <div className="field-row">
          <div className="field">
            <label htmlFor="qrSize">{t("generator.qrSize")}</label>
            <select
              id="qrSize"
              className="select"
              value={String(size)}
              onChange={(event) => setSize(Number(event.target.value))}
            >
              {SIZE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}px
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="correction">{t("generator.correction")}</label>
            <select
              id="correction"
              className="select"
              value={correction}
              onChange={(event) => setCorrection(event.target.value as ErrorCorrectionLevel)}
            >
              {CORRECTION_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </div>
        </div>

        {validationError ? <p className="form-error">{validationError}</p> : null}

        <div className="button-row">
          <button type="button" className="btn btn-primary" onClick={commitGenerate}>
            {t("common.generate")}
          </button>
          <button type="button" className="btn btn-secondary" onClick={resetForm}>
            {t("common.reset")}
          </button>
        </div>
      </article>

      <article className="panel">
        <header className="panel-head">
          <h2>{t("generator.preview")}</h2>
          <p>{t("generator.metadata")}</p>
        </header>

        <div className="preview-frame" aria-live="polite">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={t("generator.previewAlt")} className="qr-image" />
          ) : (
            <p className="preview-empty">{t("generator.previewEmpty")}</p>
          )}
        </div>

        <dl className="metadata-list">
          <div>
            <dt>{t("generator.metadata.type")}</dt>
            <dd>{t(`generator.mode.${payloadType}`)}</dd>
          </div>
          <div>
            <dt>{t("generator.metadata.size")}</dt>
            <dd>{size}px</dd>
          </div>
          <div>
            <dt>{t("generator.metadata.correction")}</dt>
            <dd>{correction}</dd>
          </div>
        </dl>

        <div className="button-row button-row-wrap">
          <button type="button" className="btn btn-secondary" onClick={handleDownloadPng} disabled={!qrDataUrl}>
            {t("generator.downloadPng")}
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleDownloadSvg} disabled={!qrSvgMarkup}>
            {t("generator.downloadSvg")}
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleCopyImage} disabled={!qrDataUrl}>
            {t("generator.copyImage")}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => void handleShare()} disabled={!qrDataUrl}>
            {t("generator.shareImage")}
          </button>
        </div>
      </article>
    </section>
  );
};
