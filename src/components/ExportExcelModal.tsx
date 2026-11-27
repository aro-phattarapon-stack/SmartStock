"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, X } from "lucide-react";

interface ExportExcelModalProps {
  open: boolean;
  onClose: () => void;
  currentFilters?: {
    q?: string;
    categoryId?: string;
    status?: string;
  };
}

export function ExportExcelModal({
  open,
  onClose,
  currentFilters,
}: ExportExcelModalProps) {
  const [target, setTarget] = useState<"products" | "transactions" | "both">(
    "products"
  );
  const [scope, setScope] = useState<"all" | "filtered">("all");
  const [txType, setTxType] = useState<string>("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [downloading, setDownloading] = useState(false);

  if (!open) return null;

  const hasActiveFilter = Boolean(
    currentFilters?.q ||
      (currentFilters?.categoryId && currentFilters.categoryId !== "ALL") ||
      (currentFilters?.status && currentFilters.status !== "ALL")
  );

  function handleExport() {
    setDownloading(true);
    const params = new URLSearchParams();
    params.set("target", target);

    if (target !== "transactions" && scope === "filtered" && currentFilters) {
      if (currentFilters.q) params.set("q", currentFilters.q);
      if (currentFilters.categoryId)
        params.set("categoryId", currentFilters.categoryId);
      if (currentFilters.status) params.set("status", currentFilters.status);
    }

    if (target !== "products") {
      if (txType !== "ALL") params.set("type", txType);
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
    }

    const url = `/api/excel/export?${params.toString()}`;
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => {
      setDownloading(false);
      onClose();
    }, 500);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#233B50]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-[14px] border border-[#E2E9EF] bg-white p-5 sm:p-6 shadow-xl">
        <div className="flex shrink-0 items-start justify-between border-b border-[#E2E9EF] pb-3.5">
          <div>
            <h2
              id="export-modal-title"
              className="text-[20px] font-semibold text-[#233B50]"
            >
              ส่งออกไฟล์ข้อมูล (.xlsx)
            </h2>
            <p className="mt-0.5 text-[13px] text-[#6A7D8E]">
              เลือกข้อมูลที่ต้องการส่งออกเป็นไฟล์ Excel
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างส่งออกไฟล์"
            className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E2E9EF] text-[#6A7D8E] hover:bg-[#F8FAFC] hover:text-[#233B50]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex-1 space-y-4 overflow-y-auto pr-1">
          <fieldset className="space-y-2">
            <legend className="text-[14px] font-medium text-[#233B50]">
              ประเภทข้อมูลที่ต้องการส่งออก
            </legend>

            <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[#E2E9EF] p-3 hover:bg-[#F8FAFC]">
              <input
                type="radio"
                name="export-target"
                value="products"
                checked={target === "products"}
                onChange={() => setTarget("products")}
                className="mt-1 h-4 w-4 accent-[#456985]"
              />
              <div>
                <div className="text-[14px] font-medium text-[#233B50]">
                  ข้อมูลสินค้าปัจจุบัน
                </div>
                <div className="text-[12px] text-[#6A7D8E]">
                  รหัสบาร์โค้ด, ชื่อสินค้า, หมวดหมู่, ตำแหน่งจัดเก็บ, คงเหลือ และสถานะ
                </div>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[#E2E9EF] p-3 hover:bg-[#F8FAFC]">
              <input
                type="radio"
                name="export-target"
                value="transactions"
                checked={target === "transactions"}
                onChange={() => setTarget("transactions")}
                className="mt-1 h-4 w-4 accent-[#456985]"
              />
              <div>
                <div className="text-[14px] font-medium text-[#233B50]">
                  ประวัติการทำรายการรับเข้า / เบิกออก
                </div>
                <div className="text-[12px] text-[#6A7D8E]">
                  บันทึกความเคลื่อนไหวสต็อกทั้งหมดพร้อมผู้ทำรายการและยอดก่อน-หลัง
                </div>
              </div>
            </label>

            <label className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-[#E2E9EF] p-3 hover:bg-[#F8FAFC]">
              <input
                type="radio"
                name="export-target"
                value="both"
                checked={target === "both"}
                onChange={() => setTarget("both")}
                className="mt-1 h-4 w-4 accent-[#456985]"
              />
              <div>
                <div className="text-[14px] font-medium text-[#233B50]">
                  ส่งออกทั้ง 2 รายการ (2 ชีตในไฟล์เดียว)
                </div>
                <div className="text-[12px] text-[#6A7D8E]">
                  รวมชีต &ldquo;ข้อมูลสินค้าปัจจุบัน&rdquo; และ &ldquo;ประวัติรายการเข้า-ออก&rdquo;
                </div>
              </div>
            </label>
          </fieldset>

          {target !== "transactions" && (
            <div className="rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-3.5">
              <div className="text-[13px] font-medium text-[#233B50]">
                ขอบเขตข้อมูลสินค้า
              </div>
              <div className="mt-2 flex flex-wrap gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#233B50]">
                  <input
                    type="radio"
                    name="export-scope"
                    checked={scope === "all"}
                    onChange={() => setScope("all")}
                    className="h-4 w-4 accent-[#456985]"
                  />
                  <span>สินค้าทั้งหมดในคลัง</span>
                </label>
                <label
                  className={`flex items-center gap-2 text-[13px] ${
                    hasActiveFilter
                      ? "cursor-pointer text-[#233B50]"
                      : "cursor-not-allowed text-[#738494]"
                  }`}
                >
                  <input
                    type="radio"
                    name="export-scope"
                    checked={scope === "filtered"}
                    disabled={!hasActiveFilter}
                    onChange={() => setScope("filtered")}
                    className="h-4 w-4 accent-[#456985]"
                  />
                  <span>เฉพาะรายการที่กำลังกรองอยู่</span>
                </label>
              </div>
            </div>
          )}

          {target !== "products" && (
            <div className="space-y-2.5 rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-3.5">
              <div className="text-[13px] font-medium text-[#233B50]">
                ตัวกรองประวัติรายการ
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="export-tx-type"
                    className="mb-1 block text-[12px] text-[#6A7D8E]"
                  >
                    ประเภทรายการ
                  </label>
                  <select
                    id="export-tx-type"
                    value={txType}
                    onChange={(e) => setTxType(e.target.value)}
                    className="h-10 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-2.5 text-[13px] text-[#233B50]"
                  >
                    <option value="ALL">ทั้งหมด</option>
                    <option value="IN">รับเข้า</option>
                    <option value="OUT">เบิกออก</option>
                    <option value="IMPORT">นำเข้าไฟล์</option>
                    <option value="ADJUST">ปรับยอด</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="export-from-date"
                    className="mb-1 block text-[12px] text-[#6A7D8E]"
                  >
                    ตั้งแต่วันที่
                  </label>
                  <input
                    id="export-from-date"
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="h-10 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-2.5 text-[13px] text-[#233B50]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="export-to-date"
                    className="mb-1 block text-[12px] text-[#6A7D8E]"
                  >
                    ถึงวันที่
                  </label>
                  <input
                    id="export-to-date"
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="h-10 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-2.5 text-[13px] text-[#233B50]"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex shrink-0 items-center justify-end gap-3 border-t border-[#E2E9EF] pt-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-[8px] border border-[#E2E9EF] bg-white px-4 text-[14px] font-medium text-[#233B50] hover:bg-[#F8FAFC]"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={handleExport}
            className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#456985] px-4 text-[14px] font-medium text-white hover:bg-[#385872] disabled:opacity-60"
          >
            {downloading ? (
              <FileSpreadsheet className="h-4 w-4 animate-pulse" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            <span>{downloading ? "กำลังส่งออก..." : "ดาวน์โหลด .xlsx"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
