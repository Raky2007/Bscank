"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Camera,
  CameraOff,
  ChevronRight,
  ImagePlus,
  Loader2,
  Star,
} from "@/components/Icons";
import { normalizeIsbn } from "@/lib/isbn";
import type { SavedBook } from "@/types/book";

export type ScanMode = "barcode" | "cover";

interface ScannerViewProps {
  mode: ScanMode;
  onModeChange: (mode: ScanMode) => void;
  onIsbnDetected: (isbn13: string) => void;
  onCoverCaptured: (imageBase64: string, mimeType: string) => void;
  lastMatch?: SavedBook;
  onSelectLastMatch?: (book: SavedBook) => void;
  isLoading: boolean;
  externalError?: string | null;
}

const MAX_COVER_WIDTH = 800;

function resizeImageToJpeg(
  source: HTMLVideoElement | HTMLImageElement,
  naturalWidth: number,
  naturalHeight: number
): string {
  const scale =
    naturalWidth > MAX_COVER_WIDTH ? MAX_COVER_WIDTH / naturalWidth : 1;
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize canvas context.");
  }
  ctx.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", 0.75);
}

async function fileToResizedJpeg(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not load selected image."));
      img.src = objectUrl;
    });
    return resizeImageToJpeg(
      img,
      img.naturalWidth || img.width,
      img.naturalHeight || img.height
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ScannerView({
  mode,
  onModeChange,
  onIsbnDetected,
  onCoverCaptured,
  lastMatch,
  onSelectLastMatch,
  isLoading,
  externalError,
}: ScannerViewProps) {
  const [localError, setLocalError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [decodingImage, setDecodingImage] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const coverVideoRef = useRef<HTMLVideoElement | null>(null);
  const coverStreamRef = useRef<MediaStream | null>(null);
  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);
  const lastScannedRef = useRef<{ isbn: string; at: number } | null>(null);

  const isCover = mode === "cover";

  const stopCamera = async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (instance) {
      try {
        await instance.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        instance.clear();
      } catch {
        // Ignore cleanup errors
      }
    }

    if (coverStreamRef.current) {
      for (const track of coverStreamRef.current.getTracks()) {
        track.stop();
      }
      coverStreamRef.current = null;
    }
    if (coverVideoRef.current) {
      coverVideoRef.current.srcObject = null;
    }

    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  const handleModeChange = (nextMode: ScanMode) => {
    if (nextMode === mode) return;
    setLocalError(null);
    setCameraError(null);
    void stopCamera();
    onModeChange(nextMode);
  };

  const handleDecodedText = (rawText: string) => {
    const normalized = normalizeIsbn(rawText);
    if (!normalized) return;

    const now = Date.now();
    if (
      lastScannedRef.current &&
      lastScannedRef.current.isbn === normalized.isbn13 &&
      now - lastScannedRef.current.at < 2500
    ) {
      return;
    }
    lastScannedRef.current = { isbn: normalized.isbn13, at: now };

    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(60);
    }

    setLocalError(null);
    void stopCamera();
    onIsbnDetected(normalized.isbn13);
  };

  const handleCameraError = (err: unknown) => {
    const message =
      err instanceof Error ? err.message : "Unable to access camera.";
    if (
      message.toLowerCase().includes("permission") ||
      message.toLowerCase().includes("notallowed")
    ) {
      setCameraError(
        "Camera permission was denied. Allow access or upload a photo below."
      );
    } else {
      setCameraError(
        "Camera unavailable on this connection (HTTPS required on mobile). Upload a photo below."
      );
    }
  };

  const startBarcodeCamera = async () => {
    const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import(
      "html5-qrcode"
    );

    const reader = new Html5Qrcode("bookscanner-reader", {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.CODE_128,
      ],
      verbose: false,
    });

    scannerRef.current = reader;

    await reader.start(
      { facingMode: "environment" },
      {
        fps: 10,
        qrbox: { width: 250, height: 120 },
        aspectRatio: 4 / 3,
      },
      (decodedText) => {
        handleDecodedText(decodedText);
      },
      () => {
        // Ignore per-frame decode misses
      }
    );
  };

  const startCoverCamera = async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      throw new Error("Camera unavailable on this browser.");
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false,
    });
    coverStreamRef.current = stream;
    if (coverVideoRef.current) {
      coverVideoRef.current.srcObject = stream;
      await coverVideoRef.current.play();
    }
  };

  const startCamera = async () => {
    if (cameraStarting || cameraActive) return;
    setCameraError(null);
    setLocalError(null);
    setCameraStarting(true);

    try {
      if (isCover) {
        await startCoverCamera();
      } else {
        await startBarcodeCamera();
      }
      setCameraActive(true);
    } catch (err) {
      handleCameraError(err);
      await stopCamera();
    } finally {
      setCameraStarting(false);
    }
  };

  const captureCoverFrame = () => {
    const video = coverVideoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setLocalError("Camera is still warming up. Please try again.");
      return;
    }

    try {
      const dataUrl = resizeImageToJpeg(
        video,
        video.videoWidth,
        video.videoHeight
      );
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(60);
      }
      void stopCamera();
      onCoverCaptured(dataUrl, "image/jpeg");
    } catch {
      setLocalError("Failed to capture cover photo. Try uploading one instead.");
    }
  };

  const handleImageUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setLocalError(null);
    setDecodingImage(true);

    try {
      await stopCamera();

      if (isCover) {
        const dataUrl = await fileToResizedJpeg(file);
        onCoverCaptured(dataUrl, "image/jpeg");
        return;
      }

      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import(
        "html5-qrcode"
      );
      const fileScanner = new Html5Qrcode("bookscanner-file-decoder", {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.CODE_128,
        ],
        verbose: false,
      });

      const decoded = await fileScanner.scanFile(file, false);
      fileScanner.clear();

      const normalized = normalizeIsbn(decoded);
      if (!normalized) {
        setLocalError(
          `Detected barcode (${decoded}), but it is not a valid ISBN-10 or ISBN-13.`
        );
        return;
      }

      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        navigator.vibrate(60);
      }
      onIsbnDetected(normalized.isbn13);
    } catch {
      if (isCover) {
        setLocalError(
          "Could not process that image. Please try another front-cover photo."
        );
      } else {
        setLocalError(
          "Could not read an ISBN barcode from that photo. For older books, switch to Book Cover mode."
        );
      }
    } finally {
      setDecodingImage(false);
    }
  };

  const activeError = localError || externalError;
  const bracketTone = cameraActive
    ? "border-terracotta drop-shadow-[0_1px_4px_rgba(20,20,20,0.45)]"
    : "border-terracotta/40";

  return (
    <div
      id="scanner-studio"
      className="flex scroll-mt-24 flex-col gap-4 rounded-modal border border-outline bg-surface-elevated p-5 shadow-[0_24px_60px_-16px_rgba(20,20,20,0.10)] sm:p-7"
    >
      {/* Dual-Mode Toggle */}
      <div
        role="group"
        aria-label="Scan mode"
        className="mx-auto inline-flex items-center rounded-full border border-outline bg-surface-subtle p-1"
      >
        <button
          type="button"
          aria-pressed={!isCover}
          onClick={() => handleModeChange("barcode")}
          className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
            !isCover
              ? "bg-surface-elevated text-ink shadow-[0_2px_8px_-2px_rgba(20,20,20,0.08)]"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          ISBN Barcode
        </button>
        <button
          type="button"
          aria-pressed={isCover}
          onClick={() => handleModeChange("cover")}
          className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
            isCover
              ? "bg-surface-elevated text-ink shadow-[0_2px_8px_-2px_rgba(20,20,20,0.08)]"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          Book Cover
        </button>
      </div>

      {/* Viewfinder Frame */}
      <div className="relative flex min-h-[250px] flex-col items-center justify-center overflow-hidden rounded-card border border-outline bg-surface px-5 py-7 text-center">
        <div
          id="bookscanner-reader"
          className={`absolute inset-0 h-full w-full ${isCover ? "hidden" : ""}`}
        />
        <div id="bookscanner-file-decoder" className="hidden" />

        <video
          ref={coverVideoRef}
          playsInline
          muted
          className={`absolute inset-0 h-full w-full rounded-card object-cover ${
            isCover && cameraActive ? "block" : "hidden"
          }`}
        />

        {/* Active-only scan sweep line */}
        {(cameraActive || isLoading || decodingImage) && (
          <span
            aria-hidden="true"
            className="anim-scan-line pointer-events-none absolute inset-x-8 top-6 z-10 h-[2px] rounded-full bg-gradient-to-r from-transparent via-terracotta to-transparent"
          />
        )}

        {/* 4 Curved Terracotta Corner Brackets */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-4 left-4 z-10 h-6 w-6 rounded-tl-xl border-t-2 border-l-2 transition-colors duration-200 ${bracketTone}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-4 right-4 z-10 h-6 w-6 rounded-tr-xl border-t-2 border-r-2 transition-colors duration-200 ${bracketTone}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-4 left-4 z-10 h-6 w-6 rounded-bl-xl border-b-2 border-l-2 transition-colors duration-200 ${bracketTone}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute right-4 bottom-4 z-10 h-6 w-6 rounded-br-xl border-r-2 border-b-2 transition-colors duration-200 ${bracketTone}`}
        />

        {!cameraActive && (
          <div className="relative z-10 flex flex-col items-center">
            {cameraStarting ? (
              <div className="flex flex-col items-center gap-2.5 text-sm text-ink-muted">
                <Loader2 className="h-6 w-6 animate-spin text-terracotta" />
                <span>Starting camera…</span>
              </div>
            ) : (
              <>
                <div
                  key={mode}
                  className="anim-fade-up flex flex-col items-center"
                >
                  <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-full bg-terracotta-tint text-terracotta shadow-[0_6px_18px_-6px_rgba(217,93,57,0.22)]">
                    {cameraError ? (
                      <CameraOff className="h-5 w-5" aria-hidden="true" />
                    ) : isCover ? (
                      <BookOpen className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      <Camera className="h-5 w-5" aria-hidden="true" />
                    )}
                  </div>

                  <h2 className="text-[17px] font-semibold tracking-tight text-ink">
                    {cameraError
                      ? "Camera unavailable"
                      : isCover
                        ? "Snap the front cover"
                        : "Align the ISBN barcode"}
                  </h2>
                  <p className="mt-1 max-w-[260px] text-[12px] leading-relaxed text-ink-muted">
                    {cameraError
                      ? cameraError
                      : isCover
                        ? "Ideal for older or worn editions with no visible barcode."
                        : "Point at the back barcode or upload a photo below."}
                  </p>
                </div>
              </>
            )}
          </div>
        )}

        {cameraActive && (
          <div className="absolute right-3 bottom-3 left-3 z-20 flex items-center justify-center gap-2">
            {isCover && (
              <button
                type="button"
                onClick={captureCoverFrame}
                disabled={isLoading}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-terracotta-deep px-5 text-xs font-semibold text-white shadow-lg transition hover:opacity-95 active:scale-95"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Capture Cover</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void stopCamera()}
              className="min-h-[38px] rounded-full border border-white/20 bg-ink/80 px-4 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-ink"
            >
              Stop
            </button>
          </div>
        )}
      </div>

      {/* Stacked Full-Pill CTAs */}
      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={startCamera}
          disabled={isLoading || decodingImage || cameraActive}
          className="pressable inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-terracotta-deep px-6 text-[14px] font-medium text-white shadow-[0_10px_24px_-6px_rgba(192,72,37,0.28)] hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep disabled:opacity-50"
        >
          <Camera className="h-[18px] w-[18px]" aria-hidden="true" />
          <span>
            {cameraError
              ? "Retry Camera"
              : isCover
                ? "Scan Book Cover"
                : "Start Live Camera"}
          </span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture={isCover ? "environment" : undefined}
          onChange={handleImageUpload}
          className="hidden"
          aria-label={isCover ? "Upload cover photo" : "Upload barcode photo"}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading || decodingImage}
          className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-outline bg-surface px-6 text-[13px] font-medium text-ink transition hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep disabled:opacity-50"
        >
          {decodingImage ? (
            <Loader2
              className="h-4 w-4 animate-spin text-terracotta"
              aria-hidden="true"
            />
          ) : (
            <ImagePlus
              className="h-4 w-4 text-ink-muted"
              aria-hidden="true"
            />
          )}
          <span>
            {decodingImage
              ? isCover
                ? "Preparing…"
                : "Reading…"
              : isCover
                ? "Upload Cover Photo"
                : "Upload Cover / Barcode Photo"}
          </span>
        </button>
      </div>

      {/* Inline Error */}
      {activeError && (
        <div
          role="alert"
          className="rounded-2xl border border-terracotta/30 bg-terracotta-tint px-3.5 py-2.5 text-xs leading-relaxed text-ink"
        >
          {activeError}
        </div>
      )}

      {/* Last Match Strip */}
      {lastMatch && onSelectLastMatch && (
        <button
          type="button"
          onClick={() => onSelectLastMatch(lastMatch)}
          className="flex items-center gap-3 rounded-card border border-outline bg-surface p-3 text-left transition-colors hover:bg-surface-subtle/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
        >
          <div className="h-12 w-9 shrink-0 overflow-hidden rounded-lg border border-outline bg-surface-subtle">
            {lastMatch.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={lastMatch.coverUrl}
                alt={lastMatch.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-ink-muted/40">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-flex rounded-full bg-sage-tint px-2 py-0.5 text-[10px] font-semibold text-sage-ink">
              Last Match
            </span>
            <p className="mt-0.5 truncate font-serif text-sm font-semibold text-ink">
              {lastMatch.title}
            </p>
            <p className="flex items-center gap-1 truncate text-[11px] text-ink-muted">
              <span>{lastMatch.authors[0] ?? "Unknown"}</span>
              {lastMatch.rating && (
                <span className="inline-flex items-center gap-0.5 tabular-nums text-ink">
                  · {lastMatch.rating.toFixed(1)}
                  <Star
                    className="h-2.5 w-2.5 fill-terracotta text-terracotta"
                    aria-hidden="true"
                  />
                </span>
              )}
            </p>
          </div>
          <ChevronRight
            className="h-4 w-4 shrink-0 text-ink-muted"
            aria-hidden="true"
          />
        </button>
      )}
    </div>
  );
}
