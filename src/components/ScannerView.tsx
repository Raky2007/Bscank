"use client";

import React, { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Camera, CameraOff, ImagePlus, Loader2 } from "@/components/Icons";
import { RecommendationsShelf } from "@/components/RecommendationsShelf";
import { normalizeIsbn } from "@/lib/isbn";

interface ScannerViewProps {
  onIsbnDetected: (isbn13: string) => void;
  isLoading: boolean;
  externalError?: string | null;
}

export function ScannerView({
  onIsbnDetected,
  isLoading,
  externalError,
}: ScannerViewProps) {
  const [manualIsbn, setManualIsbn] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [decodingImage, setDecodingImage] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);
  const lastScannedRef = useRef<{ isbn: string; at: number } | null>(null);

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
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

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

  const startCamera = async () => {
    if (cameraStarting || cameraActive) return;
    setCameraError(null);
    setLocalError(null);
    setCameraStarting(true);

    try {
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

      setCameraActive(true);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to access camera.";
      if (
        message.toLowerCase().includes("permission") ||
        message.toLowerCase().includes("notallowed")
      ) {
        setCameraError(
          "Camera permission was denied. Allow camera access or use Upload Photo / Manual ISBN below."
        );
      } else {
        setCameraError(
          "Camera unavailable on this device or connection (requires HTTPS on mobile). Use Upload Photo or Manual ISBN below."
        );
      }
      await stopCamera();
    } finally {
      setCameraStarting(false);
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
      setLocalError(
        "Could not read an ISBN barcode from that photo. Try a sharper image or enter the ISBN manually."
      );
    } finally {
      setDecodingImage(false);
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = manualIsbn.replace(/[-\s]/g, "").trim();
    const normalized = normalizeIsbn(cleaned);
    if (!normalized) {
      setLocalError("Enter a valid 10- or 13-digit ISBN (e.g. 9780735211292).");
      return;
    }
    setLocalError(null);
    onIsbnDetected(normalized.isbn13);
  };

  const activeError = localError || externalError;
  const bracketTone = cameraActive
    ? "border-terracotta drop-shadow-[0_1px_4px_rgba(20,20,20,0.45)]"
    : "border-terracotta/35";

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Viewfinder Card */}
      <section
        aria-label="Barcode viewfinder"
        className="relative flex aspect-[4/4.2] max-h-[420px] w-full flex-col items-center justify-center overflow-hidden rounded-modal border border-outline bg-surface-elevated p-6 text-center shadow-[0_20px_50px_-12px_rgba(20,20,20,0.08)] sm:aspect-[16/10] sm:p-8"
      >
        {/* Live scanner mounts inside this layer */}
        <div id="bookscanner-reader" className="absolute inset-0 h-full w-full" />
        <div id="bookscanner-file-decoder" className="hidden" />

        {/* 4 Curved Terracotta Corner Brackets */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-5 left-5 z-10 h-8 w-8 rounded-tl-2xl border-t-2 border-l-2 transition-colors duration-200 sm:top-6 sm:left-6 ${bracketTone}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-5 right-5 z-10 h-8 w-8 rounded-tr-2xl border-t-2 border-r-2 transition-colors duration-200 sm:top-6 sm:right-6 ${bracketTone}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-5 left-5 z-10 h-8 w-8 rounded-bl-2xl border-b-2 border-l-2 transition-colors duration-200 sm:bottom-6 sm:left-6 ${bracketTone}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute right-5 bottom-5 z-10 h-8 w-8 rounded-br-2xl border-r-2 border-b-2 transition-colors duration-200 sm:right-6 sm:bottom-6 ${bracketTone}`}
        />

        {/* Idle / Starting / Error Overlay */}
        {!cameraActive && (
          <div className="relative z-10 flex flex-col items-center">
            {cameraStarting ? (
              <div className="flex flex-col items-center gap-3 text-sm text-ink-muted">
                <Loader2 className="h-6 w-6 animate-spin text-terracotta" />
                <span>Starting camera…</span>
              </div>
            ) : (
              <>
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-terracotta-tint text-terracotta shadow-[0_6px_18px_-6px_rgba(217,93,57,0.22)]">
                  {cameraError ? (
                    <CameraOff className="h-6 w-6" aria-hidden="true" />
                  ) : (
                    <Camera className="h-6 w-6" aria-hidden="true" />
                  )}
                </div>

                <h1 className="mb-2 font-sans text-[20px] leading-7 font-semibold tracking-[-0.2px] text-balance text-ink">
                  {cameraError
                    ? "Camera unavailable"
                    : "Point at a book's ISBN barcode"}
                </h1>
                <p className="mb-6 max-w-sm text-[13px] leading-[19px] text-pretty text-ink-muted">
                  {cameraError ??
                    "Align the barcode inside the terracotta frame for instant lookup."}
                </p>

                <button
                  type="button"
                  onClick={startCamera}
                  disabled={isLoading || decodingImage}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-terracotta-deep px-7 text-[14px] font-medium text-white shadow-[0_10px_24px_-6px_rgba(192,72,37,0.28)] transition hover:opacity-95 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep disabled:opacity-50"
                >
                  <Camera className="h-[18px] w-[18px]" aria-hidden="true" />
                  <span>{cameraError ? "Retry Camera" : "Start Camera"}</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* Active Camera Stop Pill */}
        {cameraActive && (
          <button
            type="button"
            onClick={() => void stopCamera()}
            className="absolute right-4 bottom-4 z-20 rounded-full border border-white/20 bg-ink/75 px-4 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Stop Camera
          </button>
        )}
      </section>

      {/* Responsive Controls Row */}
      <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
          aria-label="Upload barcode photo"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading || decodingImage}
          className="inline-flex min-h-[52px] shrink-0 items-center justify-center gap-2 rounded-full border border-outline bg-surface-elevated px-6 text-[14px] font-medium text-ink shadow-[0_8px_24px_-8px_rgba(20,20,20,0.06)] transition hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep disabled:opacity-50"
        >
          {decodingImage ? (
            <Loader2
              className="h-[18px] w-[18px] animate-spin text-terracotta"
              aria-hidden="true"
            />
          ) : (
            <ImagePlus
              className="h-[18px] w-[18px] text-ink-muted"
              aria-hidden="true"
            />
          )}
          <span>{decodingImage ? "Reading…" : "Upload Photo"}</span>
        </button>

        <form
          onSubmit={handleManualSubmit}
          className="flex min-h-[52px] flex-1 items-center rounded-full border border-outline bg-surface-elevated pr-1.5 pl-5 shadow-[0_8px_24px_-8px_rgba(20,20,20,0.06)] transition-colors focus-within:border-terracotta/60"
        >
          <label htmlFor="isbn-input" className="sr-only">
            Enter ISBN-10 or ISBN-13
          </label>
          <input
            id="isbn-input"
            type="text"
            inputMode="numeric"
            value={manualIsbn}
            onChange={(e) => {
              setManualIsbn(e.target.value);
              if (localError) setLocalError(null);
            }}
            placeholder="Enter ISBN-10 or ISBN-13..."
            className="w-full min-w-0 border-0 bg-transparent p-0 text-[15px] tabular-nums text-ink placeholder:text-ink-muted focus:ring-0 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading || !manualIsbn.trim()}
            aria-label="Look up ISBN"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-terracotta-deep text-white shadow-[0_4px_12px_-2px_rgba(192,72,37,0.28)] transition hover:opacity-95 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep disabled:opacity-40"
          >
            {isLoading ? (
              <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        </form>
      </div>

      {/* Sample ISBN Row */}
      <div className="flex flex-col items-start justify-between gap-2 px-2 pt-1 sm:flex-row sm:items-center">
        <span className="text-[13px] text-ink-muted">
          Try a sample ISBN without a book:
        </span>
        <button
          type="button"
          onClick={() => {
            setManualIsbn("9780735211292");
            setLocalError(null);
            onIsbnDetected("9780735211292");
          }}
          disabled={isLoading}
          className="inline-flex items-center rounded-full border border-outline bg-surface-elevated px-3 py-1 text-[13px] font-medium tabular-nums text-terracotta-deep transition-colors hover:bg-terracotta-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep disabled:opacity-50"
        >
          9780735211292 (Atomic Habits)
        </button>
      </div>

      {/* Error Message */}
      {activeError && (
        <div
          role="alert"
          className="rounded-card border border-terracotta/30 bg-terracotta-tint px-4 py-3 text-xs leading-relaxed text-ink"
        >
          {activeError}
        </div>
      )}

      {/* Popular Recommendations Shelf */}
      <RecommendationsShelf
        onLookupIsbn={(isbn) => {
          setManualIsbn(isbn);
          setLocalError(null);
          onIsbnDetected(isbn);
        }}
        disabled={isLoading}
      />
    </div>
  );
}
