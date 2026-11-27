"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Layers } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/StatusBadge";
import { formatNumber } from "@/lib/stock";
import type { ProductItem } from "@/types/inventory";

interface ReportsResponse {
  summary: {
    days: number;
    totalIn: number;
    totalOut: number;
    transactionCount: number;
    alertCount: number;
  };
  alertProducts: ProductItem[];
  categoryBreakdown: {
    id: string;
    name: string;
    productCount: number;
    totalQuantity: number;
  }[];
  dailyMovements: {
    date: string;
    inQty: number;
    outQty: number;
  }[];
}

export default function ReportsPage() {
  const [days, setDays] = useState(14);
  const [report, setReport] = useState<ReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchReports() {
      try {
        const res = await fetch(`/api/reports?days=${days}`);
        if (active && res.ok) {
          setReport(await res.json());
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void fetchReports();
    return () => {
      active = false;
    };
  }, [days, refreshTick]);

  const refreshReports = useCallback(() => {
    setLoading(true);
    setRefreshTick((t) => t + 1);
  }, []);

  return (
    <AppShell onDataChanged={refreshReports}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[30px] font-semibold text-[#233B50]">
            รายงานสรุปคลังสินค้า
          </h1>
          <p className="mt-1 text-[15px] text-[#6A7D8E]">
            ภาพรวมยอดรับเข้า-เบิกออกตามช่วงเวลา และรายการสินค้าที่ต้องสั่งเติม
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="report-days" className="text-[14px] text-[#6A7D8E]">
            ช่วงข้อมูล:
          </label>
          <select
            id="report-days"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="h-11 rounded-[8px] border border-[#E2E9EF] bg-white px-3 text-[14px] text-[#233B50]"
          >
            <option value={7}>7 วันล่าสุด</option>
            <option value={14}>14 วันล่าสุด</option>
            <option value={30}>30 วันล่าสุด</option>
            <option value={90}>90 วันล่าสุด</option>
          </select>
        </div>
      </div>

      {loading && !report ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-[14px] border border-[#E2E9EF] bg-white"
            />
          ))}
        </div>
      ) : (
        report && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-[14px] border border-[#E2E9EF] bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] text-[#6A7D8E]">
                    ยอดรับเข้า ({report.summary.days} วัน)
                  </span>
                  <ArrowDownToLine className="h-5 w-5 text-[#39745D]" />
                </div>
                <div className="font-inter mt-3 text-[34px] font-semibold tabular-nums text-[#39745D]">
                  +{formatNumber(report.summary.totalIn)}
                </div>
                <div className="mt-1 text-[13px] text-[#6A7D8E]">
                  หน่วยรวมจากการรับเข้าและนำเข้า
                </div>
              </div>

              <div className="rounded-[14px] border border-[#E2E9EF] bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] text-[#6A7D8E]">
                    ยอดเบิกออก ({report.summary.days} วัน)
                  </span>
                  <ArrowUpFromLine className="h-5 w-5 text-[#AD5656]" />
                </div>
                <div className="font-inter mt-3 text-[34px] font-semibold tabular-nums text-[#AD5656]">
                  -{formatNumber(report.summary.totalOut)}
                </div>
                <div className="mt-1 text-[13px] text-[#6A7D8E]">
                  จากทั้งหมด {formatNumber(report.summary.transactionCount)} รายการ
                </div>
              </div>

              <div className="rounded-[14px] border border-[#E2E9EF] bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] text-[#6A7D8E]">
                    สินค้าที่ต้องเติมสต็อก
                  </span>
                  <AlertTriangle className="h-5 w-5 text-[#9C6A25]" />
                </div>
                <div className="font-inter mt-3 text-[34px] font-semibold tabular-nums text-[#233B50]">
                  {formatNumber(report.summary.alertCount)}
                </div>
                <div className="mt-1 text-[13px] text-[#6A7D8E]">
                  รายการที่ใกล้หมดหรือหมดสต็อก
                </div>
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Alert products */}
              <section className="min-w-0 rounded-[14px] border border-[#E2E9EF] bg-white p-4 sm:p-6">
                <h2 className="text-[20px] font-semibold text-[#233B50]">
                  สินค้าที่ต้องดำเนินการเติมสต็อก
                </h2>
                {report.alertProducts.length === 0 ? (
                  <p className="mt-4 text-[14px] text-[#6A7D8E]">
                    สินค้าทุกรายการอยู่ในสถานะปกติ
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full border-collapse text-left text-[14px]">
                      <thead>
                        <tr className="h-11 bg-[#F6F8FA] text-[#6A7D8E]">
                          <th className="rounded-l-[8px] px-3 font-medium">
                            สินค้า
                          </th>
                          <th className="px-3 font-medium">คงเหลือ / ขั้นต่ำ</th>
                          <th className="rounded-r-[8px] px-3 font-medium">
                            สถานะ
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E2E9EF]">
                        {report.alertProducts.map((p) => (
                          <tr key={p.id} className="h-14">
                            <td className="px-3">
                              <div className="font-medium text-[#233B50]">
                                {p.name}
                              </div>
                              <div className="font-inter text-[12px] text-[#738494]">
                                {p.sku}
                              </div>
                            </td>
                            <td className="font-inter px-3 tabular-nums text-[#233B50]">
                              <span className="font-semibold">
                                {formatNumber(p.quantity)}
                              </span>{" "}
                              / {formatNumber(p.minStockLevel)} {p.unit}
                            </td>
                            <td className="px-3">
                              <StatusBadge status={p.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Category breakdown & Daily movement */}
              <section className="min-w-0 rounded-[14px] border border-[#E2E9EF] bg-white p-4 sm:p-6">
                <div className="flex items-center gap-2">
                  <Layers className="h-5 w-5 text-[#456985]" />
                  <h2 className="text-[20px] font-semibold text-[#233B50]">
                    สรุปตามหมวดหมู่สินค้า
                  </h2>
                </div>
                <div className="mt-4 space-y-3">
                  {report.categoryBreakdown.map((cat) => (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] px-4 py-3"
                    >
                      <div>
                        <div className="text-[15px] font-medium text-[#233B50]">
                          {cat.name}
                        </div>
                        <div className="text-[13px] text-[#6A7D8E]">
                          {formatNumber(cat.productCount)} รายการสินค้า
                        </div>
                      </div>
                      <div className="font-inter text-[17px] font-semibold tabular-nums text-[#233B50]">
                        {formatNumber(cat.totalQuantity)}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )
      )}
    </AppShell>
  );
}
