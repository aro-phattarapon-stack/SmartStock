"use client";

import { useState } from "react";
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  QrCode,
  Search,
} from "lucide-react";
import { BarcodeScannerBox } from "@/components/BarcodeScannerBox";
import { StatusBadge } from "@/components/StatusBadge";
import { formatNumber } from "@/lib/stock";
import type { ProductItem } from "@/types/inventory";

interface QuickStockCardProps {
  onStockUpdated: () => void;
}

export function QuickStockCard({ onStockUpdated }: QuickStockCardProps) {
  const [mode, setMode] = useState<"IN" | "OUT">("IN");
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [foundProduct, setFoundProduct] = useState<ProductItem | null>(null);
  const [matches, setMatches] = useState<ProductItem[]>([]);
  const [qtyInput, setQtyInput] = useState("1");
  const [performedBy, setPerformedBy] = useState("");
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isIn = mode === "IN";

  async function lookupCode(rawCode: string) {
    const code = rawCode.trim();
    if (!code) {
      setErrorMsg("กรุณากรอกรหัสบาร์โค้ดก่อนค้นหา");
      return;
    }

    setSearching(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setMatches([]);

    try {
      const res = await fetch(
        `/api/products/lookup?code=${encodeURIComponent(code)}`
      );
      const data = await res.json();

      if (!res.ok) {
        setFoundProduct(null);
        setErrorMsg(data.error ?? `ไม่พบสินค้า "${code}"`);
        return;
      }

      if (data.product) {
        setFoundProduct(data.product);
        setCodeInput(data.product.sku);
        setQtyInput("1");
        setCameraActive(false);
      } else if (Array.isArray(data.matches) && data.matches.length > 0) {
        setFoundProduct(null);
        setMatches(data.matches);
      }
    } catch {
      setErrorMsg("ไม่สามารถค้นหาสินค้าได้ กรุณาลองใหม่อีกครั้ง");
    } finally {
      setSearching(false);
    }
  }

  async function handleConfirmSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!foundProduct || submitting) return;

    const qty = Number(qtyInput);
    if (!Number.isInteger(qty) || qty <= 0) {
      setErrorMsg(
        `กรุณาระบุจำนวน${isIn ? "รับเข้า" : "เบิกออก"}เป็นจำนวนเต็มมากกว่า 0`
      );
      return;
    }

    if (!isIn && qty > foundProduct.quantity) {
      setErrorMsg(
        `เบิกสินค้าเกินจำนวนคงเหลือ (คงเหลือ ${formatNumber(foundProduct.quantity)} ${foundProduct.unit})`
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: foundProduct.id,
          type: mode,
          quantity: qty,
          performedBy: performedBy.trim() || undefined,
          note:
            note.trim() ||
            (isIn ? "เติมสต็อกอย่างรวดเร็ว" : "เบิกสต็อกอย่างรวดเร็ว"),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(
          data.error ?? `${isIn ? "รับเข้า" : "เบิกออก"}สินค้าไม่สำเร็จ`
        );
        return;
      }

      setFoundProduct(data.product);
      setSuccessMsg(
        `${isIn ? "รับเข้า" : "เบิกออก"} "${data.product.name}" ${isIn ? "+" : "-"}${formatNumber(qty)} ${data.product.unit} เรียบร้อย (คงเหลือ ${formatNumber(data.product.quantity)})`
      );
      setQtyInput("1");
      setPerformedBy("");
      setNote("");
      onStockUpdated();
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการบันทึกข้อมูล");
    } finally {
      setSubmitting(false);
    }
  }

  const parsedQty = Number(qtyInput) || 0;
  const exceedsStock = Boolean(
    !isIn && foundProduct && parsedQty > foundProduct.quantity
  );

  return (
    <section
      aria-labelledby="quick-stock-heading"
      className="min-w-0 rounded-[12px] border border-[#E2E9EF] bg-white p-3.5 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#EDF3F7] text-[#456985]">
            <QrCode className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2
              id="quick-stock-heading"
              className="truncate text-[16px] sm:text-[17px] font-semibold leading-snug text-[#233B50]"
            >
              จัดการสต็อกอย่างรวดเร็ว
            </h2>
            <p className="truncate text-[12px] text-[#6A7D8E]">
              สแกน QR Code หรือกรอกรหัสบาร์โค้ด
            </p>
          </div>
        </div>

        {/* Mode toggle: รับเข้า / เบิกออก */}
        <div
          role="group"
          aria-label="เลือกรูปแบบรายการสต็อก"
          className="inline-flex rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] p-0.5"
        >
          <button
            type="button"
            onClick={() => {
              setMode("IN");
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            aria-pressed={isIn}
            className={`h-8 rounded-[6px] px-3 text-[13px] font-medium transition-colors ${
              isIn
                ? "bg-[#456985] text-white"
                : "text-[#6A7D8E] hover:text-[#233B50]"
            }`}
          >
            รับเข้า
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("OUT");
              setErrorMsg(null);
              setSuccessMsg(null);
            }}
            aria-pressed={!isIn}
            className={`h-8 rounded-[6px] px-3 text-[13px] font-medium transition-colors ${
              !isIn
                ? "bg-[#243E56] text-white"
                : "text-[#6A7D8E] hover:text-[#233B50]"
            }`}
          >
            เบิกออก
          </button>
        </div>
      </div>

      {/* Scanner area */}
      <div
        className={`mt-3.5 flex gap-3 ${
          cameraActive ? "flex-col sm:flex-row sm:items-center" : "flex-row items-center"
        }`}
      >
        <BarcodeScannerBox
          active={cameraActive}
          compact
          onScan={(code) => {
            setCodeInput(code);
            lookupCode(code);
          }}
          onErrorChange={setCameraError}
        />

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
          <div>
            <div className="text-[14px] font-semibold text-[#233B50]">
              {isIn ? "พร้อมรับสินค้าเข้าคลัง" : "พร้อมเบิกสินค้าออกจากคลัง"}
            </div>
            <p className="text-[12px] leading-snug text-[#6A7D8E]">
              ใช้กล้องหรือเครื่องสแกนเพื่อค้นหาสินค้า
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setCameraError(null);
              setErrorMsg(null);
              setCameraActive((prev) => !prev);
            }}
            className="inline-flex h-[38px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#456985] px-3.5 text-[14px] font-medium text-white transition-colors hover:bg-[#385872]"
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-4 w-4" aria-hidden="true" />
                <span>ปิดกล้องสแกน</span>
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>เปิดกล้องสแกน</span>
              </>
            )}
          </button>
        </div>
      </div>

      {cameraError && (
        <div className="mt-2.5 flex items-start gap-2 rounded-[8px] border border-[#9C6A25]/30 bg-[#FBF3E6] px-3 py-2 text-[12px] text-[#9C6A25]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Manual SKU search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookupCode(codeInput);
        }}
        className="mt-3 flex gap-2"
      >
        <div className="relative min-w-0 flex-1">
          <label htmlFor="quick-stock-code" className="sr-only">
            กรอกรหัสบาร์โค้ด
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#738494]"
            aria-hidden="true"
          />
          <input
            id="quick-stock-code"
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="กรอกรหัสบาร์โค้ด เช่น 8850001001"
            className="h-[40px] w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] pl-9 pr-3 text-[13px] text-[#233B50] placeholder:text-[#738494]"
          />
        </div>

        <button
          type="submit"
          disabled={searching}
          className="h-[40px] shrink-0 rounded-[8px] bg-[#EDF3F7] px-4 text-[14px] font-medium text-[#456985] transition-colors hover:bg-[#dfe9f0] disabled:opacity-60"
        >
          {searching ? "กำลังหา..." : "ค้นหา"}
        </button>
      </form>

      {errorMsg && (
        <div className="mt-3 flex items-start gap-2 rounded-[8px] border border-[#AD5656]/30 bg-[#FAEEEE] px-3.5 py-2.5 text-[13px] text-[#AD5656]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="mt-3 flex items-start gap-2 rounded-[8px] border border-[#39745D]/30 bg-[#EEF6F1] px-3.5 py-2.5 text-[13px] text-[#39745D]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Multiple partial matches */}
      {matches.length > 0 && !foundProduct && (
        <div className="mt-3 rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-3">
          <div className="mb-2 text-[13px] font-medium text-[#6A7D8E]">
            พบสินค้าที่ใกล้เคียง {matches.length} รายการ — เลือกสินค้าที่ต้องการ:
          </div>
          <div className="space-y-1.5">
            {matches.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setFoundProduct(item);
                  setCodeInput(item.sku);
                  setMatches([]);
                }}
                className="flex w-full items-center justify-between rounded-[8px] border border-[#E2E9EF] bg-white px-3 py-2 text-left hover:border-[#456985]"
              >
                <div>
                  <div className="text-[14px] font-medium text-[#233B50]">
                    {item.name}
                  </div>
                  <div className="font-inter text-[12px] text-[#738494]">
                    {item.sku}
                  </div>
                </div>
                <span className="font-inter text-[14px] font-semibold tabular-nums text-[#233B50]">
                  {formatNumber(item.quantity)} {item.unit}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation step before mutating stock */}
      {foundProduct && (
        <form
          onSubmit={handleConfirmSubmit}
          className="mt-4 rounded-[12px] border border-[#456985]/30 bg-[#F8FAFC] p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[15px] font-semibold text-[#233B50]">
                {foundProduct.name}
              </div>
              <div className="font-inter mt-0.5 text-[12px] font-medium text-[#6A7D8E]">
                {foundProduct.sku} · {foundProduct.category.name}
                {foundProduct.location ? ` · ${foundProduct.location}` : ""}
              </div>
            </div>
            <StatusBadge status={foundProduct.status} />
          </div>

          <div className="flex items-center justify-between rounded-[8px] border border-[#E2E9EF] bg-white px-3 py-2 text-[13px]">
            <span className="text-[#6A7D8E]">ยอดคงเหลือปัจจุบัน</span>
            <span className="font-inter text-[15px] font-semibold tabular-nums text-[#233B50]">
              {formatNumber(foundProduct.quantity)} {foundProduct.unit}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="quick-stock-qty"
                className="mb-1 block text-[13px] font-medium text-[#233B50]"
              >
                จำนวนที่{isIn ? "รับเข้า" : "เบิกออก"} ({foundProduct.unit})
              </label>
              <input
                id="quick-stock-qty"
                type="number"
                min={1}
                max={isIn ? undefined : foundProduct.quantity}
                step={1}
                required
                value={qtyInput}
                onChange={(e) => setQtyInput(e.target.value)}
                className="font-inter h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-3 text-[15px] tabular-nums text-[#233B50]"
              />
            </div>

            <div>
              <label
                htmlFor="quick-stock-actor"
                className="mb-1 block text-[13px] font-medium text-[#233B50]"
              >
                ผู้เบิก / ผู้ทำรายการ
              </label>
              <input
                id="quick-stock-actor"
                type="text"
                value={performedBy}
                onChange={(e) => setPerformedBy(e.target.value)}
                placeholder="เช่น ช่างเอก / แผนกบัญชี"
                className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-3 text-[14px] text-[#233B50]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="quick-stock-note"
              className="mb-1 block text-[13px] font-medium text-[#233B50]"
            >
              หมายเหตุ (ไม่บังคับ)
            </label>
            <input
              id="quick-stock-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isIn ? "เช่น รับเข้าจากซัพพลายเออร์" : "เช่น เบิกใช้แผนกบัญชี"
              }
              className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-3 text-[14px] text-[#233B50]"
            />
          </div>

          {exceedsStock && (
            <div className="text-[12px] font-medium text-[#AD5656]">
              จำนวนที่เบิกมากกว่ายอดคงเหลือปัจจุบัน ({formatNumber(foundProduct.quantity)} {foundProduct.unit})
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setFoundProduct(null);
                setErrorMsg(null);
              }}
              className="h-10 rounded-[8px] border border-[#E2E9EF] bg-white px-3.5 text-[14px] font-medium text-[#233B50] hover:bg-[#F4F7FA]"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={
                submitting ||
                exceedsStock ||
                (!isIn && foundProduct.quantity <= 0)
              }
              className="h-10 rounded-[8px] bg-[#456985] px-4 text-[14px] font-medium text-white hover:bg-[#385872] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "กำลังบันทึก..."
                : isIn
                  ? "ยืนยันรับเข้าสต็อก"
                  : "ยืนยันเบิกออกสต็อก"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
