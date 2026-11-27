"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ScanLine, VideoOff } from "lucide-react";

interface BarcodeScannerBoxProps {
  active: boolean;
  onScan: (decodedText: string) => void;
  onErrorChange?: (errorMsg: string | null) => void;
  compact?: boolean;
}

export function BarcodeScannerBox({
  active,
  onScan,
  onErrorChange,
  compact = true,
}: BarcodeScannerBoxProps) {
  const rawId = useId().replace(/:/g, "");
  const elementId = `smartstock-qr-reader-${rawId}`;
  const lastScanRef = useRef<{ code: string; time: number }>({
    code: "",
    time: 0,
  });
  const onScanRef = useRef(onScan);
  const onErrorRef = useRef(onErrorChange);
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    onScanRef.current = onScan;
    onErrorRef.current = onErrorChange;
  }, [onScan, onErrorChange]);

  useEffect(() => {
    if (!active) {
      onErrorRef.current?.(null);
      return;
    }

    let isMounted = true;
    let scannerInstance: {
      stop: () => Promise<void>;
      clear: () => void;
    } | null = null;

    async function startScanner() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!isMounted) return;
        setCameraError(null);
        onErrorRef.current?.(null);

        const scanner = new Html5Qrcode(elementId);
        scannerInstance = scanner;

        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: compact
              ? { width: 108, height: 108 }
              : { width: 220, height: 220 },
          },
          (decodedText) => {
            const now = Date.now();
            const trimmed = decodedText.trim();
            // Cooldown 2 seconds for same code to prevent duplicate scans
            if (
              trimmed &&
              (lastScanRef.current.code !== trimmed ||
                now - lastScanRef.current.time > 2000)
            ) {
              lastScanRef.current = { code: trimmed, time: now };
              onScanRef.current(trimmed);
            }
          },
          () => {
            // Ignore frame-by-frame decode misses
          }
        );
      } catch (err) {
        if (!isMounted) return;
        const message =
          err instanceof Error ? err.message.toLowerCase() : String(err);
        let friendly = "กล้องไม่พร้อมใช้งานในขณะนี้ กรุณากรอกรหัสสินค้าด้วยตนเอง";
        if (
          message.includes("permission") ||
          message.includes("notallowed") ||
          message.includes("denied")
        ) {
          friendly =
            "ไม่ได้รับสิทธิ์เข้าถึงกล้อง กรุณาอนุญาตการใช้กล้องในเบราว์เซอร์ หรือกรอกรหัสสินค้าเอง";
        } else if (
          message.includes("notfound") ||
          message.includes("no device")
        ) {
          friendly = "ไม่พบอุปกรณ์กล้องบนเครื่องนี้ กรุณากรอกรหัสสินค้าด้วยตนเอง";
        }
        setCameraError(friendly);
        onErrorRef.current?.(friendly);
      }
    }

    startScanner();

    return () => {
      isMounted = false;
      if (scannerInstance) {
        scannerInstance
          .stop()
          .then(() => scannerInstance?.clear())
          .catch(() => {
            try {
              scannerInstance?.clear();
            } catch {
              // ignore cleanup errors
            }
          });
      }
    };
  }, [active, elementId, compact]);

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden rounded-[10px] border border-[#E2E9EF] bg-[#F3F7FA] ${
        compact
          ? active
            ? "h-[140px] w-full sm:w-[140px] shrink-0"
            : "h-[84px] w-[84px] shrink-0"
          : "h-[240px] w-full"
      }`}
    >
      {active ? (
        <>
          <div id={elementId} className="h-full w-full" />
          {cameraError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F3F7FA] p-3 text-center">
              <VideoOff className="mb-1.5 h-6 w-6 text-[#AD5656]" />
              <span className="text-[12px] leading-snug text-[#AD5656]">
                เปิดกล้องไม่สำเร็จ
              </span>
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 p-1.5 text-center">
          <ScanLine
            className="h-6 w-6 text-[#456985]"
            strokeWidth={1.7}
            aria-hidden="true"
          />
          <span className="font-inter text-[11px] font-medium text-[#6A7D8E]">
            QR / Barcode
          </span>
        </div>
      )}
    </div>
  );
}
