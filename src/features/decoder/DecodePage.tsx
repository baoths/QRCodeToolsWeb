import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import jsQR from "jsqr";
import { trackEvent } from "../../services/analytics";
import type { HistoryDraft, ToastKind, TranslateFn } from "../../types";

interface DecodePageProps {
  t: TranslateFn;
  onAddHistory: (entry: HistoryDraft) => void;
  onToast: (kind: ToastKind, message: string) => void;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];

const trimPreview = (value: string): string => (value.length > 96 ? `${value.slice(0, 96)}...` : value);

const isSafeHttpUrl = (value: string): boolean => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch (_error) {
    return false;
  }
};

const decodeImageElement = (image: HTMLImageElement): string | undefined => {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    return undefined;
  }

  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  context.drawImage(image, 0, 0);

  const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
  const qr = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: "attemptBoth"
  });

  return qr?.data;
};

export const DecodePage = ({ t, onAddHistory, onToast }: DecodePageProps) => {
  const [decodedValue, setDecodedValue] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isDecoding, setIsDecoding] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const announceMessage = useMemo(() => {
    if (errorMessage) {
      return errorMessage;
    }

    if (decodedValue) {
      return t("toast.decodeSuccess");
    }

    return "";
  }, [decodedValue, errorMessage, t]);

  const stopCamera = useCallback(
    (silent = false) => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }

      setIsCameraActive(false);

      if (!silent) {
        onToast("info", t("toast.cameraStopped"));
      }
    },
    [onToast, t]
  );

  useEffect(
    () => () => {
      stopCamera(true);
    },
    [stopCamera]
  );

  const applyDecodedValue = useCallback(
    (value: string) => {
      setDecodedValue(value);
      setErrorMessage("");

      onAddHistory({
        action: "decode",
        payloadType: isSafeHttpUrl(value) ? "url" : "text",
        preview: trimPreview(value)
      });

      trackEvent("decode_success", {
        source: "image-or-camera"
      });

      onToast("success", t("toast.decodeSuccess"));
    },
    [onAddHistory, onToast, t]
  );

  const decodeFile = useCallback(
    async (file: File): Promise<void> => {
      setIsDecoding(true);
      setErrorMessage("");

      try {
        const objectUrl = URL.createObjectURL(file);

        const result = await new Promise<string | undefined>((resolve) => {
          const image = new Image();

          image.onload = () => {
            const decoded = decodeImageElement(image);
            resolve(decoded);
            URL.revokeObjectURL(objectUrl);
          };

          image.onerror = () => {
            resolve(undefined);
            URL.revokeObjectURL(objectUrl);
          };

          image.src = objectUrl;
        });

        if (!result) {
          setErrorMessage(t("decoder.failed"));
          return;
        }

        applyDecodedValue(result);
      } finally {
        setIsDecoding(false);
      }
    },
    [applyDecodedValue, t]
  );

  const handleFileSelect = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
      setErrorMessage(t("decoder.invalidFileType"));
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage(t("decoder.fileTooLarge"));
      return;
    }

    await decodeFile(file);
  };

  const scanVideoFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || !streamRef.current) {
      return;
    }

    const context = canvas.getContext("2d", { willReadFrequently: true });

    if (!context) {
      return;
    }

    if (video.readyState >= HTMLMediaElement.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
      const found = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: "attemptBoth"
      });

      if (found?.data) {
        applyDecodedValue(found.data);
        stopCamera(true);
        return;
      }
    }

    rafRef.current = window.requestAnimationFrame(scanVideoFrame);
  }, [applyDecodedValue, stopCamera]);

  const startCamera = async (): Promise<void> => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage(t("decoder.cameraUnsupported"));
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment"
        }
      });

      const video = videoRef.current;

      if (!video) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      video.srcObject = stream;
      await video.play();

      setDecodedValue("");
      setErrorMessage("");
      setIsCameraActive(true);
      onToast("info", t("toast.cameraStarted"));
      rafRef.current = window.requestAnimationFrame(scanVideoFrame);
    } catch (error) {
      const errorName = (error as DOMException).name;
      const permissionDenied = errorName === "NotAllowedError" || errorName === "SecurityError";

      setErrorMessage(permissionDenied ? t("decoder.permissionDenied") : t("decoder.cameraUnsupported"));

      if (permissionDenied) {
        onToast("warning", t("toast.cameraDenied"));
      }
    }
  };

  return (
    <section className="page-grid">
      <article className="panel">
        <header className="panel-head">
          <h2>{t("decoder.title")}</h2>
          <p>{t("decoder.description")}</p>
        </header>

        <div className="field">
          <label htmlFor="qrUpload">{t("decoder.uploadLabel")}</label>
          <input
            id="qrUpload"
            className="file-input"
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            onChange={(event) => {
              void handleFileSelect(event);
            }}
          />
          <p className="field-hint">{t("decoder.uploadHint")}</p>
        </div>

        <div className="button-row">
          {!isCameraActive ? (
            <button type="button" className="btn btn-primary" onClick={() => void startCamera()}>
              {t("common.enableCamera")}
            </button>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={() => stopCamera()}>
              {t("common.stopCamera")}
            </button>
          )}
        </div>

        <p className="field-hint">{t("decoder.cameraHint")}</p>

        {isCameraActive ? (
          <div className="camera-panel">
            <video ref={videoRef} className="camera-video" autoPlay muted playsInline />
            <canvas ref={canvasRef} className="hidden-canvas" />
          </div>
        ) : null}

        {isDecoding ? <p className="status-pill">{t("common.decoding")}</p> : null}

        {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
      </article>

      <article className="panel">
        <header className="panel-head">
          <h2>{t("decoder.result")}</h2>
          <p>{t("decoder.externalLinkNotice")}</p>
        </header>

        <div className="decode-result" aria-live="polite">
          {decodedValue ? <pre>{decodedValue}</pre> : <p className="preview-empty">{t("decoder.empty")}</p>}
        </div>

        {decodedValue && isSafeHttpUrl(decodedValue) ? (
          <div className="button-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                window.open(decodedValue, "_blank", "noopener,noreferrer");
              }}
            >
              {t("common.openLink")}
            </button>
          </div>
        ) : null}
      </article>

      <p className="sr-only" aria-live="polite">
        {announceMessage}
      </p>
    </section>
  );
};
