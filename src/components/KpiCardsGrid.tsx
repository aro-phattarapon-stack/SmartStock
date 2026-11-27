"use client";

import { AlertTriangle, Box, Layers, Upload } from "lucide-react";
import { formatNumber } from "@/lib/stock";
import type { DashboardResponse } from "@/types/inventory";

interface KpiCardsGridProps {
  kpis: DashboardResponse["kpis"] | null;
  loading?: boolean;
}

export function KpiCardsGrid({ kpis, loading }: KpiCardsGridProps) {
  if (loading && !kpis) {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-[116px] sm:h-[132px] animate-pulse rounded-[12px] border border-[#E2E9EF] bg-white p-3.5 sm:p-4"
          />
        ))}
      </div>
    );
  }

  const data = kpis ?? {
    totalProducts: 0,
    totalQuantity: 0,
    normalCount: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    alertTotalCount: 0,
    issuedTodayQty: 0,
    issuedTodayCount: 0,
    lastUpdatedAt: new Date().toISOString(),
  };

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
      {/* 1. รายการสินค้าทั้งหมด */}
      <article className="flex min-w-0 flex-col justify-between rounded-[12px] border border-[#E2E9EF] bg-white p-3 sm:p-4">
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-[12px] sm:text-[13px] font-medium text-[#6A7D8E]">
            รายการสินค้าทั้งหมด
          </span>
          <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#EDF3F7] text-[#456985]">
            <Box className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.7} aria-hidden="true" />
          </div>
        </div>

        <div className="my-1.5 flex items-baseline gap-1.5">
          <span className="font-inter text-[23px] sm:text-[28px] leading-none font-semibold tabular-nums text-[#233B50]">
            {formatNumber(data.totalProducts)}
          </span>
          <span className="text-[12px] sm:text-[13px] text-[#6A7D8E]">รายการ</span>
        </div>

        <div className="border-t border-[#E2E9EF] pt-2 text-[11px] sm:text-[12px] text-[#6A7D8E] truncate">
          สินค้าทั้งหมดในคลัง
        </div>
      </article>

      {/* 2. จำนวนคงเหลือรวม */}
      <article className="flex min-w-0 flex-col justify-between rounded-[12px] border border-[#E2E9EF] bg-white p-3 sm:p-4">
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-[12px] sm:text-[13px] font-medium text-[#6A7D8E]">
            จำนวนคงเหลือรวม
          </span>
          <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#EDF3F7] text-[#456985]">
            <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.7} aria-hidden="true" />
          </div>
        </div>

        <div className="my-1.5 flex items-baseline gap-1.5">
          <span className="font-inter text-[23px] sm:text-[28px] leading-none font-semibold tabular-nums text-[#233B50]">
            {formatNumber(data.totalQuantity)}
          </span>
          <span className="text-[12px] sm:text-[13px] text-[#6A7D8E]">หน่วยรวม</span>
        </div>

        <div className="border-t border-[#E2E9EF] pt-2 text-[11px] sm:text-[12px] text-[#6A7D8E] truncate">
          พร้อมสำหรับการเบิกใช้งาน
        </div>
      </article>

      {/* 3. สินค้าใกล้หมด / หมด */}
      <article className="flex min-w-0 flex-col justify-between rounded-[12px] border border-[#E2E9EF] bg-white p-3 sm:p-4">
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-[12px] sm:text-[13px] font-medium text-[#6A7D8E]">
            สินค้าใกล้หมด / หมด
          </span>
          <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#FAF3E8] text-[#9C6A25]">
            <AlertTriangle
              className="h-3.5 w-3.5 sm:h-4 sm:w-4"
              strokeWidth={1.7}
              aria-hidden="true"
            />
          </div>
        </div>

        <div className="my-1.5 flex items-baseline gap-1.5">
          <span className="font-inter text-[23px] sm:text-[28px] leading-none font-semibold tabular-nums text-[#233B50]">
            {formatNumber(data.alertTotalCount)}
          </span>
          <span className="text-[12px] sm:text-[13px] text-[#6A7D8E]">รายการ</span>
        </div>

        <div className="border-t border-[#E2E9EF] pt-2 text-[11px] sm:text-[12px] font-medium truncate">
          <span className="text-[#9C6A25]">
            ใกล้หมด {formatNumber(data.lowStockCount)}
          </span>
          <span className="mx-1 text-[#738494]">·</span>
          <span className="text-[#AD5656]">
            หมด {formatNumber(data.outOfStockCount)}
          </span>
        </div>
      </article>

      {/* 4. เบิกออกวันนี้ */}
      <article className="flex min-w-0 flex-col justify-between rounded-[12px] border border-[#E2E9EF] bg-white p-3 sm:p-4">
        <div className="flex items-center justify-between gap-1.5">
          <span className="truncate text-[12px] sm:text-[13px] font-medium text-[#6A7D8E]">
            เบิกออกวันนี้
          </span>
          <div className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#EDF3F7] text-[#456985]">
            <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.7} aria-hidden="true" />
          </div>
        </div>

        <div className="my-1.5 flex items-baseline gap-1.5">
          <span className="font-inter text-[23px] sm:text-[28px] leading-none font-semibold tabular-nums text-[#233B50]">
            {formatNumber(data.issuedTodayQty)}
          </span>
          <span className="text-[12px] sm:text-[13px] text-[#6A7D8E]">หน่วย</span>
        </div>

        <div className="border-t border-[#E2E9EF] pt-2 text-[11px] sm:text-[12px] text-[#6A7D8E] truncate">
          จากการเบิกทั้งหมด {formatNumber(data.issuedTodayCount)} ครั้ง
        </div>
      </article>
    </div>
  );
}
