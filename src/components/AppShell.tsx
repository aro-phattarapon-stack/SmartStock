"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  BarChart3,
  Box,
  ChevronDown,
  Download,
  ExternalLink,
  FileSpreadsheet,
  HelpCircle,
  History,
  LayoutGrid,
  Menu,
  Package,
  Printer,
  Settings,
  Upload,
  X,
} from "lucide-react";
import { ImportExcelModal } from "@/components/ImportExcelModal";
import { ExportExcelModal } from "@/components/ExportExcelModal";
import { HelpGuideModal } from "@/components/HelpGuideModal";
import { BarcodePrintModal } from "@/components/BarcodePrintModal";

interface AppShellProps {
  children: ReactNode;
  warehouseName?: string;
  onDataChanged?: () => void;
  exportFilters?: {
    q?: string;
    categoryId?: string;
    status?: string;
  };
}

const WORKSPACE_NAV = [
  { href: "/", label: "ภาพรวมคลังสินค้า", icon: LayoutGrid },
  { href: "/products", label: "รายการสินค้า", icon: Package },
  { href: "/stock-in", label: "รับเข้าสินค้า", icon: ArrowDownToLine },
  { href: "/stock-out", label: "เบิกออกสินค้า", icon: ArrowUpFromLine },
  { href: "/history", label: "ประวัติรายการ", icon: History },
  { href: "/reports", label: "รายงาน", icon: BarChart3 },
];

export function AppShell({
  children,
  warehouseName = "คลังสินค้าหลัก",
  onDataChanged,
  exportFilters,
}: AppShellProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  function renderSidebarContent(isMobile = false) {
    return (
      <div className="flex h-full flex-col justify-between bg-white px-3 py-4">
        <div>
          <div className="px-3 pb-2 text-[12px] font-medium text-[#738494]">
            พื้นที่ทำงาน
          </div>

          <nav aria-label="เมนูหลัก" className="space-y-1">
            {WORKSPACE_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => isMobile && setDrawerOpen(false)}
                  className={`relative flex h-[40px] items-center gap-2.5 rounded-[8px] px-3 text-[14px] whitespace-nowrap transition-colors ${
                    active
                      ? "bg-[#EDF3F7] font-semibold text-[#456985]"
                      : "font-normal text-[#233B50] hover:bg-[#F8FAFC]"
                  }`}
                >
                  {active && (
                    <span
                      className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#456985]"
                      aria-hidden="true"
                    />
                  )}
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      active ? "text-[#456985]" : "text-[#738494]"
                    }`}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="my-3 border-t border-[#E2E9EF]" />

          <Link
            href="/settings"
            onClick={() => isMobile && setDrawerOpen(false)}
            className={`relative flex h-[40px] items-center gap-2.5 rounded-[8px] px-3 text-[14px] whitespace-nowrap transition-colors ${
              pathname.startsWith("/settings")
                ? "bg-[#EDF3F7] font-semibold text-[#456985]"
                : "font-normal text-[#233B50] hover:bg-[#F8FAFC]"
            }`}
          >
            {pathname.startsWith("/settings") && (
              <span
                className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r bg-[#456985]"
                aria-hidden="true"
              />
            )}
            <Settings
              className={`h-[18px] w-[18px] shrink-0 ${
                pathname.startsWith("/settings")
                  ? "text-[#456985]"
                  : "text-[#738494]"
              }`}
              strokeWidth={1.7}
              aria-hidden="true"
            />
            <span>ตั้งค่า</span>
          </Link>
        </div>

        <div className="mt-4 space-y-2.5">
          <div className="rounded-[10px] border border-[#E2E9EF] bg-[#F5F8FA] p-3">
            <div className="flex items-center gap-2">
              <HelpCircle
                className="h-4 w-4 shrink-0 text-[#456985]"
                strokeWidth={1.7}
                aria-hidden="true"
              />
              <div className="text-[13px] font-semibold text-[#233B50]">
                ต้องการความช่วยเหลือ?
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#456985] hover:underline"
            >
              <span>ดูคู่มือการใช้งาน</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>

          <Link
            href="/settings"
            onClick={() => isMobile && setDrawerOpen(false)}
            className="flex items-center justify-between rounded-[10px] border border-transparent px-2 py-1.5 hover:border-[#E2E9EF] hover:bg-[#F8FAFC]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#EDF3F7] text-[#456985]">
                <Box className="h-4 w-4" strokeWidth={1.7} />
              </div>
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold text-[#233B50]">
                  {warehouseName}
                </div>
                <div className="truncate text-[11px] text-[#738494]">
                  ใช้งานทั่วไป (คลังเดียว)
                </div>
              </div>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-[#738494]" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-[#F4F7FA]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E9EF] bg-white">
        <div className="flex h-[60px] lg:h-[68px] items-center justify-between gap-2 px-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="เปิดเมนูนำทาง"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[#E2E9EF] text-[#233B50] hover:bg-[#F8FAFC] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link href="/" className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#243E56] text-white">
                <Box className="h-5 w-5" strokeWidth={1.8} />
              </div>
              <span className="font-inter truncate text-[19px] sm:text-[23px] font-bold tracking-tight text-[#233B50]">
                SmartStock
              </span>
            </Link>

            <span className="hidden lg:inline-block border-l border-[#E2E9EF] pl-4 text-[13px] text-[#738494]">
              จัดการสต็อกอย่างเป็นระบบ
            </span>
          </div>

          {/* Desktop / Tablet Actions */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#E2E9EF] bg-white px-3.5 text-[14px] font-medium text-[#233B50] transition-colors hover:bg-[#F8FAFC]"
            >
              <Printer
                className="h-4 w-4 text-[#456985]"
                strokeWidth={1.7}
                aria-hidden="true"
              />
              <span>พิมพ์บาร์โค้ด</span>
            </button>

            <a
              href="/api/excel/template"
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#E2E9EF] bg-white px-3.5 text-[14px] font-medium text-[#233B50] transition-colors hover:bg-[#F8FAFC]"
            >
              <FileSpreadsheet
                className="h-4 w-4 text-[#456985]"
                strokeWidth={1.7}
                aria-hidden="true"
              />
              <span>ตัวอย่างไฟล์ .xlsx</span>
            </a>

            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#E2E9EF] bg-white px-3.5 text-[14px] font-medium text-[#233B50] transition-colors hover:bg-[#F8FAFC]"
            >
              <Download
                className="h-4 w-4 text-[#456985]"
                strokeWidth={1.7}
                aria-hidden="true"
              />
              <span>นำเข้าไฟล์</span>
            </button>

            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#456985] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#385872]"
            >
              <Upload
                className="h-4 w-4 text-white"
                strokeWidth={1.7}
                aria-hidden="true"
              />
              <span>ส่งออกไฟล์</span>
            </button>
          </div>

          {/* Mobile Compact Actions */}
          <div className="relative flex items-center gap-1.5 md:hidden shrink-0">
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              aria-label="พิมพ์สติกเกอร์บาร์โค้ด"
              className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E2E9EF] bg-white text-[#456985] hover:bg-[#F8FAFC]"
            >
              <Printer className="h-4 w-4" strokeWidth={1.7} />
            </button>

            <button
              type="button"
              onClick={() => setMobileToolsOpen((prev) => !prev)}
              aria-expanded={mobileToolsOpen}
              className="inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-[#456985] px-3 text-[13px] font-medium text-white hover:bg-[#385872]"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>ไฟล์ .xlsx</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            {mobileToolsOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMobileToolsOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 top-12 z-40 w-52 rounded-[10px] border border-[#E2E9EF] bg-white p-1.5 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileToolsOpen(false);
                      setExportOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[7px] px-3 py-2.5 text-left text-[14px] font-medium text-[#233B50] hover:bg-[#EDF3F7]"
                  >
                    <Upload className="h-4 w-4 text-[#456985]" />
                    <span>ส่งออกไฟล์ .xlsx</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileToolsOpen(false);
                      setImportOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[7px] px-3 py-2.5 text-left text-[14px] text-[#233B50] hover:bg-[#F8FAFC]"
                  >
                    <Download className="h-4 w-4 text-[#456985]" />
                    <span>นำเข้าไฟล์ .xlsx</span>
                  </button>
                  <a
                    href="/api/excel/template"
                    onClick={() => setMobileToolsOpen(false)}
                    className="flex w-full items-center gap-2.5 rounded-[7px] px-3 py-2.5 text-left text-[14px] text-[#233B50] hover:bg-[#F8FAFC]"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-[#456985]" />
                    <span>ตัวอย่างไฟล์ .xlsx</span>
                  </a>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Body with Sidebar + Main Content */}
      <div className="flex min-w-0 flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-[206px] shrink-0 border-r border-[#E2E9EF] bg-white">
          <div className="sticky top-[68px] h-[calc(100vh-68px)] overflow-y-auto">
            {renderSidebarContent(false)}
          </div>
        </aside>

        {/* Mobile/Tablet Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#233B50]/40"
              onClick={() => setDrawerOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-50 flex w-[260px] flex-col border-r border-[#E2E9EF] bg-white">
              <div className="flex items-center justify-between border-b border-[#E2E9EF] px-4 py-3">
                <span className="font-inter text-[20px] font-bold text-[#233B50]">
                  SmartStock
                </span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="ปิดเมนูนำทาง"
                  className="flex h-11 w-11 items-center justify-center rounded-[8px] text-[#6A7D8E] hover:bg-[#F8FAFC]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {renderSidebarContent(true)}
              </div>
            </aside>
          </div>
        )}

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 overflow-x-hidden px-3.5 py-4 sm:px-6 lg:px-7 lg:py-4">
          {children}
        </main>
      </div>

      <ImportExcelModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={() => {
          onDataChanged?.();
        }}
      />

      <ExportExcelModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        currentFilters={exportFilters}
      />

      <BarcodePrintModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
      />

      <HelpGuideModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
