"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { TransactionTypeBadge } from "@/components/StatusBadge";
import { formatDateTime24, formatNumber } from "@/lib/stock";
import type { TransactionItem } from "@/types/inventory";

function HistoryContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get("q") ?? "";

  const [items, setItems] = useState<TransactionItem[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 15,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState(initialQ);
  const [type, setType] = useState("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchHistory() {
      try {
        const params = new URLSearchParams({
          q,
          type,
          page: String(page),
          pageSize: "15",
        });
        if (from) params.set("from", from);
        if (to) params.set("to", to);

        const res = await fetch(`/api/transactions?${params.toString()}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? "โหลดประวัติรายการไม่สำเร็จ");
          return;
        }
        setError(null);
        setItems(data.items ?? []);
        setPagination(
          data.pagination ?? { page: 1, pageSize: 15, total: 0, totalPages: 1 }
        );
      } catch {
        if (active) setError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchHistory();
    return () => {
      active = false;
    };
  }, [q, type, from, to, page, refreshTick]);

  const refreshHistory = useCallback(() => {
    setLoading(true);
    setRefreshTick((t) => t + 1);
  }, []);

  const exportParams = new URLSearchParams({ target: "transactions", type });
  if (q) exportParams.set("q", q);
  if (from) exportParams.set("from", from);
  if (to) exportParams.set("to", to);
  const exportUrl = `/api/excel/export?${exportParams.toString()}`;

  return (
    <AppShell onDataChanged={refreshHistory}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[30px] font-semibold text-[#233B50]">
            ประวัติรายการเปลี่ยนแปลงสต็อก
          </h1>
          <p className="mt-1 text-[15px] text-[#6A7D8E]">
            ตรวจสอบความเคลื่อนไหวการรับเข้า เบิกออก ปรับยอด และนำเข้าไฟล์ย้อนหลัง
          </p>
        </div>

        <a
          href={exportUrl}
          className="inline-flex h-11 items-center gap-2 rounded-[8px] border border-[#E2E9EF] bg-white px-4 text-[14px] font-medium text-[#233B50] hover:bg-[#F8FAFC]"
        >
          <Download className="h-4 w-4 text-[#456985]" />
          <span>ส่งออกประวัตินี้ (.xlsx)</span>
        </a>
      </div>

      <section className="mt-6 min-w-0 rounded-[14px] border border-[#E2E9EF] bg-white p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <label htmlFor="history-search" className="sr-only">
              ค้นหาสินค้า รหัส หรือหมายเหตุ
            </label>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#738494]" />
            <input
              id="history-search"
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="ค้นหาชื่อสินค้า รหัส ผู้เบิก/ผู้ทำรายการ หรือหมายเหตุ"
              className="h-12 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] pl-10 pr-3 text-[15px] text-[#233B50]"
            />
          </div>

          <div>
            <label htmlFor="history-type" className="sr-only">
              ประเภทรายการ
            </label>
            <select
              id="history-type"
              value={type}
              onChange={(e) => {
                setType(e.target.value);
                setPage(1);
              }}
              className="h-12 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-3 text-[15px] text-[#233B50]"
            >
              <option value="ALL">ทุกประเภทรายการ</option>
              <option value="IN">รับเข้า</option>
              <option value="OUT">เบิกออก</option>
              <option value="IMPORT">นำเข้าไฟล์</option>
              <option value="ADJUST">ปรับยอด</option>
            </select>
          </div>

          <div className="flex gap-2">
            <input
              type="date"
              aria-label="ตั้งแต่วันที่"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
              className="h-12 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-2.5 text-[14px] text-[#233B50]"
            />
            <input
              type="date"
              aria-label="ถึงวันที่"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
              className="h-12 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-2.5 text-[14px] text-[#233B50]"
            />
          </div>
        </div>

        {error ? (
          <div className="mt-6 rounded-[10px] border border-[#AD5656]/30 bg-[#FAEEEE] p-6 text-center text-[#AD5656]">
            {error}
          </div>
        ) : loading ? (
          <div className="mt-6 space-y-2.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-[8px] bg-[#F6F8FA]"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-[12px] border border-[#E2E9EF] bg-[#F8FAFC] p-10 text-center">
            <History className="h-10 w-10 text-[#738494]" strokeWidth={1.6} />
            <h2 className="mt-3 text-[17px] font-semibold text-[#233B50]">
              ไม่พบประวัติรายการตามเงื่อนไขที่เลือก
            </h2>
          </div>
        ) : (
          <>
            {/* Mobile Cards (< 640px) */}
            <div className="mt-4 space-y-2.5 sm:hidden">
              {items.map((tx) => (
                <div
                  key={tx.id}
                  className="rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-semibold text-[#233B50]">
                        {tx.product.name}
                      </div>
                      <div className="font-inter text-[11px] text-[#738494]">
                        {tx.product.sku} · {formatDateTime24(tx.createdAt)}
                      </div>
                    </div>
                    <TransactionTypeBadge type={tx.type} />
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-[#E2E9EF] pt-2 text-[13px]">
                    <div className="min-w-0 truncate text-[#6A7D8E]">
                      {tx.performedBy || tx.note || "-"}
                    </div>
                    <div
                      className={`font-inter shrink-0 font-semibold tabular-nums ${
                        tx.quantityChange > 0
                          ? "text-[#39745D]"
                          : "text-[#AD5656]"
                      }`}
                    >
                      {tx.quantityChange > 0
                        ? `+${formatNumber(tx.quantityChange)}`
                        : formatNumber(tx.quantityChange)}{" "}
                      ({formatNumber(tx.balanceBefore)}→{formatNumber(tx.balanceAfter)}{" "}
                      {tx.product.unit})
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= 640px) */}
            <div className="mt-5 hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[760px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="h-12 bg-[#F6F8FA] text-[#6A7D8E]">
                  <th className="rounded-l-[8px] px-3 font-medium">วัน-เวลา</th>
                  <th className="px-3 font-medium">สินค้า / รหัสบาร์โค้ด</th>
                  <th className="px-3 font-medium">ประเภท</th>
                  <th className="px-3 font-medium">จำนวนเปลี่ยนแปลง</th>
                  <th className="px-3 font-medium">ก่อน → หลัง</th>
                  <th className="px-3 font-medium">ผู้เบิก / ผู้ทำรายการ</th>
                  <th className="rounded-r-[8px] px-3 font-medium">
                    อ้างอิง / หมายเหตุ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E9EF]">
                {items.map((tx) => (
                  <tr key={tx.id} className="h-[60px] hover:bg-[#F8FAFC]">
                    <td className="px-3 text-[13px] text-[#6A7D8E] whitespace-nowrap">
                      {formatDateTime24(tx.createdAt)}
                    </td>
                    <td className="px-3">
                      <div className="text-[15px] font-medium text-[#233B50]">
                        {tx.product.name}
                      </div>
                      <div className="font-inter text-[12px] text-[#738494]">
                        {tx.product.sku}
                      </div>
                    </td>
                    <td className="px-3">
                      <TransactionTypeBadge type={tx.type} />
                    </td>
                    <td
                      className={`font-inter px-3 text-[15px] font-semibold tabular-nums ${
                        tx.quantityChange > 0
                          ? "text-[#39745D]"
                          : "text-[#AD5656]"
                      }`}
                    >
                      {tx.quantityChange > 0
                        ? `+${formatNumber(tx.quantityChange)}`
                        : formatNumber(tx.quantityChange)}{" "}
                      {tx.product.unit}
                    </td>
                    <td className="font-inter px-3 tabular-nums text-[#233B50]">
                      {formatNumber(tx.balanceBefore)} →{" "}
                      <span className="font-semibold">
                        {formatNumber(tx.balanceAfter)}
                      </span>{" "}
                      <span className="text-[12px] text-[#6A7D8E]">
                        {tx.product.unit}
                      </span>
                    </td>
                    <td className="px-3 text-[13px] text-[#233B50]">
                      {tx.performedBy || "-"}
                    </td>
                    <td className="px-3 text-[13px] text-[#6A7D8E]">
                      {tx.referenceNo && (
                        <span className="font-inter mr-1.5 rounded bg-[#EDF3F7] px-1.5 py-0.5 text-[12px] font-medium text-[#456985]">
                          {tx.referenceNo}
                        </span>
                      )}
                      {tx.note || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}

        <div className="mt-5 flex items-center justify-between border-t border-[#E2E9EF] pt-4 text-[14px] text-[#6A7D8E]">
          <span>ทั้งหมด {formatNumber(pagination.total)} รายการ</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E2E9EF] bg-white disabled:opacity-40"
              aria-label="หน้าก่อนหน้า"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-inter px-2 tabular-nums text-[#233B50]">
              หน้า {pagination.page} / {pagination.totalPages}
            </span>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E2E9EF] bg-white disabled:opacity-40"
              aria-label="หน้าถัดไป"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-[#6A7D8E]">กำลังโหลด...</div>}>
      <HistoryContent />
    </Suspense>
  );
}
