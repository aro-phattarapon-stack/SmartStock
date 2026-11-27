"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { formatNumber } from "@/lib/stock";
import type { ProductItem } from "@/types/inventory";

interface QuickAdjustModalProps {
  open: boolean;
  product: ProductItem | null;
  initialType: "IN" | "OUT" | "ADJUST";
  onClose: () => void;
  onSuccess: () => void;
}

export function QuickAdjustModal(props: QuickAdjustModalProps) {
  if (!props.open || !props.product) return null;
  return (
    <QuickAdjustDialog
      key={`${props.product.id}-${props.initialType}`}
      product={props.product}
      initialType={props.initialType}
      onClose={props.onClose}
      onSuccess={props.onSuccess}
    />
  );
}

function QuickAdjustDialog({
  product,
  initialType,
  onClose,
  onSuccess,
}: {
  product: ProductItem;
  initialType: "IN" | "OUT" | "ADJUST";
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [type, setType] = useState<"IN" | "OUT" | "ADJUST">(initialType);
  const [quantity, setQuantity] = useState(
    initialType === "ADJUST" ? String(product.quantity) : "1"
  );
  const [performedBy, setPerformedBy] = useState("");
  const [note, setNote] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const qtyNum = Number(quantity) || 0;
  const previewBalance =
    type === "IN"
      ? product.quantity + qtyNum
      : type === "OUT"
        ? product.quantity - qtyNum
        : qtyNum;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          type,
          quantity: qtyNum,
          performedBy: performedBy.trim() || undefined,
          note: note.trim() || undefined,
          referenceNo: referenceNo.trim() || undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "ไม่สามารถทำรายการได้");
        return;
      }

      onSuccess();
      onClose();
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#233B50]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-adjust-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-md flex-col rounded-[14px] border border-[#E2E9EF] bg-white p-6 shadow-xl">
        <div className="flex shrink-0 items-start justify-between border-b border-[#E2E9EF] pb-4">
          <div>
            <h2
              id="quick-adjust-title"
              className="text-[20px] font-semibold text-[#233B50]"
            >
              ปรับปรุงความเคลื่อนไหวสต็อก
            </h2>
            <p className="mt-1 text-[14px] text-[#6A7D8E]">
              {product.name}{" "}
              <span className="font-inter text-[12px]">({product.sku})</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-[#E2E9EF] text-[#6A7D8E] hover:bg-[#F8FAFC]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex-1 space-y-4 overflow-y-auto pr-1">
          <div className="flex rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] p-1">
            {(
              [
                { key: "IN", label: "รับเข้า" },
                { key: "OUT", label: "เบิกออก" },
                { key: "ADJUST", label: "ปรับยอดใหม่" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setType(opt.key);
                  setQuantity(
                    opt.key === "ADJUST" ? String(product.quantity) : "1"
                  );
                  setErrorMsg(null);
                }}
                className={`h-10 flex-1 rounded-[6px] text-[14px] font-medium transition-colors ${
                  type === opt.key
                    ? "bg-[#456985] text-white"
                    : "text-[#6A7D8E] hover:text-[#233B50]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between rounded-[10px] border border-[#E2E9EF] bg-[#F5F8FA] px-4 py-3 text-[14px]">
            <span className="text-[#6A7D8E]">คงเหลือปัจจุบัน</span>
            <span className="font-inter text-[17px] font-semibold tabular-nums text-[#233B50]">
              {formatNumber(product.quantity)} {product.unit}
            </span>
          </div>

          {errorMsg && (
            <div className="rounded-[8px] border border-[#AD5656]/30 bg-[#FAEEEE] px-3.5 py-2.5 text-[14px] text-[#AD5656]">
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="adjust-qty"
              className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
            >
              {type === "ADJUST"
                ? `ยอดคงเหลือใหม่ (${product.unit})`
                : `จำนวนที่${type === "IN" ? "รับเข้า" : "เบิกออก"} (${product.unit})`}
            </label>
            <input
              id="adjust-qty"
              type="number"
              min={type === "ADJUST" ? 0 : 1}
              step={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="font-inter h-12 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[16px] tabular-nums text-[#233B50]"
            />
          </div>

          <div>
            <label
              htmlFor="adjust-actor"
              className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
            >
              ผู้เบิก / ผู้ทำรายการ
            </label>
            <input
              id="adjust-actor"
              type="text"
              value={performedBy}
              onChange={(e) => setPerformedBy(e.target.value)}
              placeholder="เช่น ช่างเอก / แผนกบัญชี"
              className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[14px] text-[#233B50]"
            />
          </div>

          <div>
            <label
              htmlFor="adjust-ref"
              className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
            >
              เลขที่อ้างอิง (ไม่บังคับ)
            </label>
            <input
              id="adjust-ref"
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="เช่น PO-2026-01 หรือ REQ-005"
              className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[14px] text-[#233B50]"
            />
          </div>

          <div>
            <label
              htmlFor="adjust-note"
              className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
            >
              หมายเหตุ (ไม่บังคับ)
            </label>
            <input
              id="adjust-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ระบุรายละเอียดเพิ่มเติม"
              className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[14px] text-[#233B50]"
            />
          </div>

          <div className="flex items-center justify-between text-[14px] text-[#6A7D8E]">
            <span>ยอดคงเหลือหลังทำรายการ</span>
            <span
              className={`font-inter text-[16px] font-semibold tabular-nums ${
                previewBalance < 0 ? "text-[#AD5656]" : "text-[#233B50]"
              }`}
            >
              {formatNumber(previewBalance)} {product.unit}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E2E9EF] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-[8px] border border-[#E2E9EF] bg-white px-5 text-[15px] font-medium text-[#233B50] hover:bg-[#F8FAFC]"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving || previewBalance < 0}
              className="h-11 rounded-[8px] bg-[#456985] px-5 text-[15px] font-medium text-white hover:bg-[#385872] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "กำลังบันทึก..." : "ยืนยันทำรายการ"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
