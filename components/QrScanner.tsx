"use client";

import { useEffect, useRef, useState } from "react";
import QrScannerLib from "qr-scanner";

type QrScannerProps = {
  onScan: (value: string) => void;
  onClose: () => void;
};

function getCameraErrorMessage(error: unknown) {
  if (!(error instanceof Error)) {
    return "Kamera acilamadi. Kamera iznini kontrol edin ve yeniden deneyin.";
  }

  const errorName = error.name.toLowerCase();
  const errorMessage = error.message.toLowerCase();

  if (
    errorName.includes("abort") ||
    errorMessage.includes("aborted") ||
    errorMessage.includes("operation was aborted")
  ) {
    return "Kamera baslatilamadi. Sayfayi Safari veya Chrome'da acip kamera iznini vererek tekrar deneyin.";
  }

  if (
    errorName.includes("notallowed") ||
    errorName.includes("permission") ||
    errorMessage.includes("permission") ||
    errorMessage.includes("denied")
  ) {
    return "Kamera izni verilmedi. Tarayici ayarlarindan kamera iznini acip tekrar deneyin.";
  }

  if (
    errorName.includes("notfound") ||
    errorName.includes("overconstrained") ||
    errorMessage.includes("not found")
  ) {
    return "Kamera bulunamadi. Kamerasi olan bir cihazla tekrar deneyin.";
  }

  if (errorName.includes("notreadable")) {
    return "Kamera su anda kullanilamiyor. Kamerayi kullanan diger uygulamalari kapatip tekrar deneyin.";
  }

  return "Kamera acilamadi. Kamera iznini kontrol edin ve yeniden deneyin.";
}

export default function QrScanner({ onScan, onClose }: QrScannerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scannerRef = useRef<QrScannerLib | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const videoElement = videoRef.current;

    if (!videoElement) {
      return;
    }

    const showEnvironmentError = (message: string) => {
      Promise.resolve().then(() => {
        if (!cancelled) {
          setErrorMessage(message);
        }
      });
    };

    let cancelled = false;

    if (!window.isSecureContext) {
      showEnvironmentError(
        "QR tarama sadece guvenli baglantida acilir. Sayfayi HTTPS uzerinden acin."
      );
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      showEnvironmentError(
        "Bu tarayici kamera erisimini desteklemiyor. Linki Safari veya Chrome'da acin."
      );
      return;
    }

    const scanner = new QrScannerLib(
      videoElement,
      (result) => {
        if (cancelled) return;
        const value = typeof result === "string" ? result : result.data;
        setErrorMessage(null);
        onScan(value.trim());
      },
      {
        preferredCamera: "environment",
        highlightScanRegion: true,
        highlightCodeOutline: true,
        returnDetailedScanResult: true,
      }
    );

    scannerRef.current = scanner;

    scanner
      .start()
      .catch((error: unknown) => {
        if (cancelled) return;

        setErrorMessage(getCameraErrorMessage(error));
      });

    return () => {
      cancelled = true;
      scanner.destroy();
      scannerRef.current = null;
    };
  }, [onScan]);

  return (
    <div className="qr-scanner-backdrop" role="presentation" onClick={onClose}>
      <div
        className="qr-scanner-modal"
        role="dialog"
        aria-modal="true"
        aria-label="QR kod tarama"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="qr-scanner-close"
          aria-label="QR taramayı kapat"
          onClick={onClose}
        >
          ×
        </button>
        <div className="qr-scanner-frame">
          <video
            ref={videoRef}
            className="qr-reader"
            muted
            playsInline
            autoPlay
          />
        </div>
        {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
      </div>
    </div>
  );
}
