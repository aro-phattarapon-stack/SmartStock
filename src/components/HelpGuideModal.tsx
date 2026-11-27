"use client";

import { X, ScanLine, FileSpreadsheet, ArrowDownUp, History } from "lucide-react";

interface HelpGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function HelpGuideModal({ open, onClose }: HelpGuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#233B50]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-guide-title"
    >
      <div className="w-full max-w-2xl rounded-[14px] border border-[#E2E9EF] bg-white p-6">
        <div className="flex items-start justify-between border-b border-[#E2E9EF] pb-4">
          <div>
            <h2
              id="help-guide-title"
              className="text-[21px] font-semibold text-[#233B50]"
            >
              คู่มือการใช้งาน SmartStock
            </h2>
            <p className="mt-1 text-[14px] text-[#6A7D8E]">
              สรุปขั้นตอนหลักในการจัดการสต็อกสินค้าและไฟล์ Excel
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดคู่มือการใช้งาน"
            className="flex h-11 w-11 items-center justify-center rounded-[8px] border border-[#E2E9EF] text-[#6A7D8E] hover:bg-[#F8FAFC] hover:text-[#233B50]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-[15px] text-[#233B50]">
          <div className="flex gap-3 rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-4">
            <ScanLine className="mt-0.5 h-5 w-5 shrink-0 text-[#456985]" />
            <div>
              <h3 className="font-semibold">1. สแกนหรือกรอกรหัสเพื่อรับเข้า-เบิกออก</h3>
              <p className="mt-1 text-[14px] text-[#6A7D8E]">
                ใช้กล่อง &ldquo;เติมสต็อกอย่างรวดเร็ว&rdquo; หรือเมนู รับเข้า / เบิกออกสินค้า
                สามารถเปิดกล้องสแกน QR Code / Barcode หรือยิงด้วยเครื่องสแกน USB แล้วกดค้นหา
                ระบบจะแสดงข้อมูลสินค้าก่อนยืนยันจำนวนทุกครั้งเพื่อป้องกันการบันทึกผิดพลาด
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-4">
            <ArrowDownUp className="mt-0.5 h-5 w-5 shrink-0 text-[#456985]" />
            <div>
              <h3 className="font-semibold">2. เกณฑ์สถานะสินค้า</h3>
              <p className="mt-1 text-[14px] text-[#6A7D8E]">
                ระบบคำนวณสถานะอัตโนมัติ: <strong className="text-[#39745D]">ปกติ</strong>{" "}
                (มากกว่าจุดแจ้งเตือน), <strong className="text-[#9C6A25]">ใกล้หมด</strong>{" "}
                (มากกว่า 0 แต่ไม่เกินจุดแจ้งเตือน), และ{" "}
                <strong className="text-[#AD5656]">หมดสต็อก</strong> (คงเหลือ = 0)
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-4">
            <FileSpreadsheet className="mt-0.5 h-5 w-5 shrink-0 text-[#456985]" />
            <div>
              <h3 className="font-semibold">3. นำเข้าและส่งออกไฟล์ .xlsx</h3>
              <p className="mt-1 text-[14px] text-[#6A7D8E]">
                ดาวน์โหลดไฟล์แม่แบบจากปุ่ม &ldquo;ตัวอย่างไฟล์ .xlsx&rdquo; กรอกข้อมูลสินค้าแล้วกด
                &ldquo;นำเข้าไฟล์&rdquo; เพื่อตรวจสอบความถูกต้องก่อนอัปเดตฐานข้อมูล
                และกด &ldquo;ส่งออกไฟล์&rdquo; เพื่อเลือกส่งออกข้อมูลสินค้าปัจจุบันหรือประวัติการรับเข้า-เบิกออก
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-4">
            <History className="mt-0.5 h-5 w-5 shrink-0 text-[#456985]" />
            <div>
              <h3 className="font-semibold">4. ประวัติการเปลี่ยนแปลงและรายงาน</h3>
              <p className="mt-1 text-[14px] text-[#6A7D8E]">
                ทุกการรับเข้า เบิกออก ปรับยอด และนำเข้าไฟล์ จะถูกบันทึกในหน้า &ldquo;ประวัติรายการ&rdquo;
                พร้อมยอดก่อน-หลังทำรายการแบบตรวจสอบย้อนหลังได้
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-[8px] bg-[#456985] px-5 text-[15px] font-medium text-white hover:bg-[#385872]"
          >
            เข้าใจแล้ว
          </button>
        </div>
      </div>
    </div>
  );
}
