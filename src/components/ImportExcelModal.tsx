"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Upload,
  X,
} from "lucide-react";

interface PreviewRow {
  rowNumber: number;
  sku: string;
  name: string;
  categoryName: string;
  quantity: number;
  unit: string;
  minStockLevel: number;
  location: string;
  action: "CREATE" | "UPDATE";
  previousQuantity: number | null;
  errors: string[];
}

interface PreviewResponse {
  summary: {
    totalRows: number;
    validCount: number;
    errorCount: number;
    createCount: number;
    updateCount: number;
  };
  rows: PreviewRow[];
}

interface ImportExcelModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ImportExcelModal({
  open,
  onClose,
  onSuccess,
}: ImportExcelModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!open) return null;

  function resetState() {
    setSelectedFile(null);
    setPreview(null);
    setErrorMsg(null);
    setSuccessMsg(null);
  }

  function handleClose() {
    if (loading) return;
    resetState();
    onClose();
  }

  async function handleFileSelect(file: File | null) {
    setSelectedFile(file);
    setPreview(null);
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!file) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mode", "preview");

      const res = await fetch("/api/excel/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "ไม่สามารถตรวจสอบไฟล์ได้");
        if (data.rows) setPreview(data);
        return;
      }

      setPreview(data);
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการอัปโหลดไฟล์เพื่อตรวจสอบ");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmImport() {
    if (!selectedFile || !preview || preview.summary.errorCount > 0 || loading) {
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("mode", "confirm");

      const res = await fetch("/api/excel/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "นำเข้าข้อมูลไม่สำเร็จ");
        return;
      }

      setSuccessMsg(
        `นำเข้าสำเร็จ ${data.totalImported} รายการ (เพิ่มใหม่ ${data.createdCount}, อัปเดต ${data.updatedCount})`
      );
      onSuccess();
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการบันทึกข้อมูลนำเข้า");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#233B50]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-[14px] border border-[#E2E9EF] bg-white p-6">
        <div className="flex items-start justify-between border-b border-[#E2E9EF] pb-4">
          <div>
            <h2
              id="import-modal-title"
              className="text-[21px] font-semibold text-[#233B50]"
            >
              นำเข้าข้อมูลสินค้า (.xlsx)
            </h2>
            <p className="mt-1 text-[14px] text-[#6A7D8E]">
              เพิ่มสินค้าใหม่หรืออัปเดตข้อมูลและยอดคงเหลือตามรหัสสินค้า (SKU)
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="ปิดหน้าต่างนำเข้าไฟล์"
            className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-[#E2E9EF] text-[#6A7D8E] hover:bg-[#F8FAFC] hover:text-[#233B50]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex-1 overflow-y-auto space-y-4">
          <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#456985]/40 bg-[#F3F7FA] p-6 text-center">
            <FileSpreadsheet className="h-9 w-9 text-[#456985]" />
            <p className="mt-2 text-[15px] font-medium text-[#233B50]">
              {selectedFile
                ? `ไฟล์ที่เลือก: ${selectedFile.name}`
                : "เลือกไฟล์ Excel (.xlsx) เพื่อตรวจสอบข้อมูลก่อนนำเข้า"}
            </p>
            <p className="mt-1 text-[13px] text-[#6A7D8E]">
              คอลัมน์: รหัสบาร์โค้ด, ชื่อสินค้า, หมวดหมู่, จำนวนคงเหลือ, หน่วยนับ, จุดสั่งซื้อขั้นต่ำ, ตำแหน่งจัดเก็บ
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-[8px] bg-[#456985] px-4 text-[14px] font-medium text-white hover:bg-[#385872]">
                <Upload className="h-4 w-4" />
                <span>{selectedFile ? "เปลี่ยนไฟล์ .xlsx" : "เลือกไฟล์ .xlsx"}</span>
                <input
                  type="file"
                  accept=".xlsx"
                  className="sr-only"
                  onChange={(e) =>
                    handleFileSelect(e.target.files?.[0] ?? null)
                  }
                />
              </label>
              <a
                href="/api/excel/template"
                className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-[#E2E9EF] bg-white px-4 text-[14px] font-medium text-[#233B50] hover:bg-[#F8FAFC]"
              >
                ดาวน์โหลดไฟล์ตัวอย่าง
              </a>
            </div>
          </div>

          {loading && (
            <div className="rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-4 text-center text-[14px] text-[#456985]">
              กำลังประมวลผลไฟล์ .xlsx...
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-[10px] border border-[#AD5656]/30 bg-[#FAEEEE] p-4 text-[14px] text-[#AD5656]">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2.5 rounded-[10px] border border-[#39745D]/30 bg-[#EEF6F1] p-4 text-[14px] text-[#39745D]">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {preview && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-3">
                  <div className="text-[13px] text-[#6A7D8E]">แถวทั้งหมด</div>
                  <div className="font-inter mt-0.5 text-[20px] font-semibold text-[#233B50]">
                    {preview.summary.totalRows}
                  </div>
                </div>
                <div className="rounded-[10px] border border-[#E2E9EF] bg-[#EEF6F1] p-3">
                  <div className="text-[13px] text-[#39745D]">เพิ่มสินค้าใหม่</div>
                  <div className="font-inter mt-0.5 text-[20px] font-semibold text-[#39745D]">
                    {preview.summary.createCount}
                  </div>
                </div>
                <div className="rounded-[10px] border border-[#E2E9EF] bg-[#EDF3F7] p-3">
                  <div className="text-[13px] text-[#456985]">อัปเดตสินค้าเดิม</div>
                  <div className="font-inter mt-0.5 text-[20px] font-semibold text-[#456985]">
                    {preview.summary.updateCount}
                  </div>
                </div>
                <div className="rounded-[10px] border border-[#E2E9EF] bg-[#FAEEEE] p-3">
                  <div className="text-[13px] text-[#AD5656]">พบข้อผิดพลาด</div>
                  <div className="font-inter mt-0.5 text-[20px] font-semibold text-[#AD5656]">
                    {preview.summary.errorCount}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-[10px] border border-[#E2E9EF]">
                <table className="w-full text-left text-[14px]">
                  <thead className="bg-[#F6F8FA] text-[#6A7D8E]">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">แถว</th>
                      <th className="px-3 py-2.5 font-medium">รหัสบาร์โค้ด</th>
                      <th className="px-3 py-2.5 font-medium">ชื่อสินค้า</th>
                      <th className="px-3 py-2.5 font-medium">หมวดหมู่</th>
                      <th className="px-3 py-2.5 font-medium">ตำแหน่งจัดเก็บ</th>
                      <th className="px-3 py-2.5 font-medium">จำนวน</th>
                      <th className="px-3 py-2.5 font-medium">การดำเนินการ</th>
                      <th className="px-3 py-2.5 font-medium">สถานะตรวจสอบ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E9EF]">
                    {preview.rows.map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={row.errors.length > 0 ? "bg-[#FAEEEE]/50" : ""}
                      >
                        <td className="font-inter px-3 py-2.5 text-[#6A7D8E]">
                          {row.rowNumber}
                        </td>
                        <td className="font-inter px-3 py-2.5 font-medium text-[#233B50]">
                          {row.sku || "-"}
                        </td>
                        <td className="px-3 py-2.5 text-[#233B50]">
                          {row.name || "-"}
                        </td>
                        <td className="px-3 py-2.5 text-[#6A7D8E]">
                          {row.categoryName || "-"}
                        </td>
                        <td className="px-3 py-2.5 text-[#6A7D8E]">
                          {row.location || "-"}
                        </td>
                        <td className="font-inter px-3 py-2.5 tabular-nums text-[#233B50]">
                          {row.action === "UPDATE" &&
                          row.previousQuantity !== null
                            ? `${row.previousQuantity} → ${row.quantity} ${row.unit}`
                            : `${row.quantity} ${row.unit}`}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-flex rounded-[6px] px-2 py-0.5 text-[12px] font-medium ${
                              row.action === "CREATE"
                                ? "bg-[#EEF6F1] text-[#39745D]"
                                : "bg-[#EDF3F7] text-[#456985]"
                            }`}
                          >
                            {row.action === "CREATE" ? "เพิ่มใหม่" : "อัปเดต"}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          {row.errors.length === 0 ? (
                            <span className="text-[13px] font-medium text-[#39745D]">
                              พร้อมนำเข้า
                            </span>
                          ) : (
                            <span className="text-[13px] text-[#AD5656]">
                              {row.errors.join(", ")}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-end gap-3 border-t border-[#E2E9EF] pt-4">
          <button
            type="button"
            onClick={handleClose}
            className="h-11 rounded-[8px] border border-[#E2E9EF] bg-white px-5 text-[15px] font-medium text-[#233B50] hover:bg-[#F8FAFC]"
          >
            {successMsg ? "ปิดหน้าต่าง" : "ยกเลิก"}
          </button>
          {!successMsg && (
            <button
              type="button"
              disabled={
                loading || !preview || preview.summary.errorCount > 0
              }
              onClick={handleConfirmImport}
              className="h-11 rounded-[8px] bg-[#456985] px-5 text-[15px] font-medium text-white hover:bg-[#385872] disabled:cursor-not-allowed disabled:opacity-50"
            >
              ยืนยันนำเข้าข้อมูล
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
