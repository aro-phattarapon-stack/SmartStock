"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  PackageOpen,
  Plus,
  Printer,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { ProductFormModal } from "@/components/ProductFormModal";
import { QuickAdjustModal } from "@/components/QuickAdjustModal";
import { BarcodePrintModal } from "@/components/BarcodePrintModal";
import { formatNumber } from "@/lib/stock";
import type {
  CategoryItem,
  ProductItem,
  ProductSortBy,
  SortDir,
} from "@/types/inventory";

interface InventoryTablePanelProps {
  products: ProductItem[];
  categories: CategoryItem[];
  counts: { all: number; normal: number; low: number; out: number };
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
  loading: boolean;
  error: string | null;
  q: string;
  categoryId: string;
  status: string;
  sortBy?: ProductSortBy;
  sortDir?: SortDir;
  defaultMinStock?: number;
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onSortChange?: (field: ProductSortBy) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRefresh: (focusProductId?: string) => void;
}

export function InventoryTablePanel({
  products,
  categories,
  counts,
  pagination,
  loading,
  error,
  q,
  categoryId,
  status,
  sortBy = "sku",
  sortDir = "asc",
  defaultMinStock = 10,
  onSearchChange,
  onCategoryChange,
  onStatusChange,
  onSortChange,
  onPageChange,
  onPageSizeChange,
  onRefresh,
}: InventoryTablePanelProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [floatingMenu, setFloatingMenu] = useState<{
    product: ProductItem;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(
    null
  );

  const [adjustProduct, setAdjustProduct] = useState<ProductItem | null>(null);
  const [adjustType, setAdjustType] = useState<"IN" | "OUT" | "ADJUST">("IN");
  const [printModalIds, setPrintModalIds] = useState<string[] | null>(null);
  const [newProductIds, setNewProductIds] = useState<string[]>([]);
  const [newProductBanner, setNewProductBanner] = useState<{
    name: string;
    sku: string;
  } | null>(null);

  useEffect(() => {
    if (!floatingMenu) return;
    function closeMenu() {
      setFloatingMenu(null);
    }
    window.addEventListener("click", closeMenu);
    window.addEventListener("scroll", closeMenu, true);
    window.addEventListener("resize", closeMenu);
    return () => {
      window.removeEventListener("click", closeMenu);
      window.removeEventListener("scroll", closeMenu, true);
      window.removeEventListener("resize", closeMenu);
    };
  }, [floatingMenu]);

  const allOnPageSelected =
    products.length > 0 && products.every((p) => selectedIds.includes(p.id));

  function toggleAllOnPage() {
    if (allOnPageSelected) {
      setSelectedIds((prev) =>
        prev.filter((id) => !products.some((p) => p.id === id))
      );
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        products.forEach((p) => next.add(p.id));
        return Array.from(next);
      });
    }
  }

  function toggleSingle(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleDeleteProduct(product: ProductItem) {
    const confirmed = window.confirm(
      `ต้องการลบสินค้า "${product.name}" (${product.sku}) ออกจากคลังหรือไม่? ประวัติรายการที่เกี่ยวข้องจะถูกลบด้วย`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        onRefresh();
      }
    } catch {
      // handled on refresh
    }
  }

  const startItem =
    pagination.total === 0
      ? 0
      : (pagination.page - 1) * pagination.pageSize + 1;
  const endItem = Math.min(
    pagination.total,
    pagination.page * pagination.pageSize
  );

  const pageNumbers: number[] = [];
  for (let i = 1; i <= pagination.totalPages; i++) {
    if (
      i === 1 ||
      i === pagination.totalPages ||
      Math.abs(i - pagination.page) <= 1
    ) {
      pageNumbers.push(i);
    }
  }

  return (
    <section
      aria-labelledby="inventory-table-heading"
      className="min-w-0 flex flex-col rounded-[12px] border border-[#E2E9EF] bg-white px-3.5 py-3.5 sm:px-5"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="inventory-table-heading"
            className="text-[18px] font-semibold leading-tight text-[#233B50]"
          >
            รายการสินค้า
          </h2>
          <p className="text-[12px] text-[#6A7D8E]">
            {formatNumber(counts.all)} รายการในคลัง
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setPrintModalIds(selectedIds)}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#E2E9EF] bg-[#EDF3F7] px-3.5 text-[14px] font-medium text-[#456985] transition-colors hover:bg-[#dfe9f0]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              <span>พิมพ์บาร์โค้ด ({selectedIds.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setFormOpen(true);
            }}
            className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] bg-[#456985] px-3.5 text-[14px] font-medium text-white transition-colors hover:bg-[#385872]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>เพิ่มสินค้า</span>
          </button>
        </div>
      </div>

      {/* Search & Dropdown Filters */}
      <div className="mt-2.5 flex flex-col gap-2 md:flex-row">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="inventory-search-input" className="sr-only">
            ค้นหาชื่อสินค้า หรือรหัสสินค้า
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#738494]"
            aria-hidden="true"
          />
          <input
            id="inventory-search-input"
            type="text"
            value={q}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ค้นหาชื่อสินค้า หรือรหัสบาร์โค้ด"
            className="h-[38px] w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] pl-9 pr-3 text-[13px] text-[#233B50] placeholder:text-[#738494]"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <div className="min-w-0">
            <label htmlFor="inventory-category-filter" className="sr-only">
              กรองตามหมวดหมู่
            </label>
            <select
              id="inventory-category-filter"
              value={categoryId}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="h-[38px] w-full sm:w-auto sm:min-w-[132px] rounded-[8px] border border-[#E2E9EF] bg-white px-2.5 sm:px-3 text-[13px] text-[#233B50]"
            >
              <option value="ALL">ทุกหมวดหมู่</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="inventory-status-filter" className="sr-only">
              กรองตามสถานะสต็อก
            </label>
            <select
              id="inventory-status-filter"
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              className="h-[38px] w-full sm:w-auto sm:min-w-[120px] rounded-[8px] border border-[#E2E9EF] bg-white px-2.5 sm:px-3 text-[13px] text-[#233B50]"
            >
              <option value="ALL">ทุกสถานะ</option>
              <option value="NORMAL">ปกติ</option>
              <option value="LOW">ใกล้หมด</option>
              <option value="OUT">หมดสต็อก</option>
            </select>
          </div>
        </div>
      </div>

      {/* Status Tabs */}
      <div
        role="tablist"
        aria-label="แท็บสถานะสินค้า"
        className="mt-2.5 flex items-center gap-4 sm:gap-5 overflow-x-auto border-b border-[#E2E9EF]"
      >
        {(
          [
            { key: "ALL", label: "ทั้งหมด", count: counts.all },
            { key: "LOW", label: "ใกล้หมด", count: counts.low },
            { key: "OUT", label: "หมดสต็อก", count: counts.out },
          ] as const
        ).map((tab) => {
          const active = status === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onStatusChange(tab.key)}
              className={`relative flex items-center gap-1.5 pb-2 text-[14px] transition-colors ${
                active
                  ? "font-semibold text-[#233B50]"
                  : "font-normal text-[#6A7D8E] hover:text-[#233B50]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`font-inter rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                  active
                    ? "bg-[#EDF3F7] text-[#456985]"
                    : "bg-[#F6F8FA] text-[#6A7D8E]"
                }`}
              >
                {formatNumber(tab.count)}
              </span>
              {active && (
                <span
                  className="absolute right-0 -bottom-[1px] left-0 h-[2px] bg-[#456985]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Highlight Banner when a new product type is added */}
      {newProductBanner && (
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[8px] border border-[#39745D]/30 bg-[#EEF6F1] px-3 py-2 text-[13px] text-[#39745D]">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">
              มีสินค้าชนิดใหม่เข้าคลัง:{" "}
              <strong className="font-semibold">{newProductBanner.name}</strong>{" "}
              <span className="font-inter text-[12px]">
                ({newProductBanner.sku})
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setNewProductBanner(null)}
            aria-label="ปิดการแจ้งเตือนสินค้าใหม่"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#39745D] hover:bg-[#39745D]/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Table or States */}
      {error ? (
        <div className="my-6 flex flex-col items-center justify-center rounded-[12px] border border-[#AD5656]/30 bg-[#FAEEEE] p-6 text-center">
          <p className="text-[14px] font-medium text-[#AD5656]">{error}</p>
          <button
            type="button"
            onClick={() => onRefresh()}
            className="mt-3 h-10 rounded-[8px] bg-[#456985] px-4 text-[13px] font-medium text-white hover:bg-[#385872]"
          >
            ลองใหม่อีกครั้ง
          </button>
        </div>
      ) : loading ? (
        <div className="my-4 space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-[46px] animate-pulse rounded-[8px] bg-[#F6F8FA]"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="my-6 flex flex-col items-center justify-center rounded-[12px] border border-[#E2E9EF] bg-[#F8FAFC] p-8 text-center">
          <PackageOpen className="h-9 w-9 text-[#738494]" strokeWidth={1.6} />
          <h3 className="mt-2.5 text-[16px] font-semibold text-[#233B50]">
            {counts.all === 0
              ? "ยังไม่มีสินค้าในคลัง"
              : "ไม่พบสินค้าที่ตรงกับเงื่อนไขการค้นหา"}
          </h3>
          <p className="mt-1 text-[13px] text-[#6A7D8E]">
            {counts.all === 0
              ? "เริ่มต้นด้วยการเพิ่มสินค้าใหม่หรือนำเข้าไฟล์ .xlsx"
              : "ลองเปลี่ยนคำค้นหา หมวดหมู่ หรือล้างตัวกรองสถานะ"}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Card List (< 640px) */}
          <div className="mt-3 space-y-2.5 sm:hidden">
            {products.map((item) => {
              const checked = selectedIds.includes(item.id);
              const isMenuOpen = floatingMenu?.product.id === item.id;
              const isNewlyAdded = newProductIds.includes(item.id);

              return (
                <div
                  key={item.id}
                  className={`rounded-[10px] border p-3 transition-colors ${
                    isNewlyAdded
                      ? "border-[#39745D]/40 bg-[#EEF6F1]/75"
                      : "border-[#E2E9EF] bg-[#F8FAFC]/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-2">
                      <label className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSingle(item.id)}
                          aria-label={`เลือก ${item.name}`}
                          className="h-4 w-4 rounded-[4px] border-[#E2E9EF] accent-[#456985]"
                        />
                      </label>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[14px] font-semibold leading-snug text-[#233B50]">
                            {item.name}
                          </span>
                          {isNewlyAdded && (
                            <span className="inline-flex items-center rounded-[5px] bg-[#39745D] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                              เข้าใหม่
                            </span>
                          )}
                        </div>
                        <div className="font-inter mt-0.5 text-[11px] font-medium text-[#738494]">
                          {item.sku} · {item.category.name}
                          {item.location ? ` · ${item.location}` : ""}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={`เมนูเพิ่มเติมสำหรับ ${item.name}`}
                      aria-expanded={isMenuOpen}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isMenuOpen) {
                          setFloatingMenu(null);
                          return;
                        }
                        const rect = e.currentTarget.getBoundingClientRect();
                        const menuWidth = 176;
                        const openUpward =
                          rect.bottom + 245 > window.innerHeight;
                        const top = openUpward
                          ? Math.max(8, rect.top - 4)
                          : rect.bottom + 4;
                        const left = Math.max(8, rect.right - menuWidth);
                        setFloatingMenu({
                          product: item,
                          top,
                          left,
                          openUpward,
                        });
                      }}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] text-[#6A7D8E] hover:bg-[#EDF3F7] hover:text-[#456985]"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between border-t border-[#E2E9EF] pt-2">
                    <div className="flex items-baseline gap-1.5 pl-1">
                      <span className="text-[12px] text-[#6A7D8E]">คงเหลือ</span>
                      <span className="font-inter text-[16px] font-semibold tabular-nums text-[#233B50]">
                        {formatNumber(item.quantity)}
                      </span>
                      <span className="text-[12px] text-[#6A7D8E]">
                        {item.unit}
                      </span>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop / Tablet Table (>= 640px) */}
          <div className="mt-2 hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-left">
            <thead>
              <tr className="h-[36px] bg-[#F6F8FA] text-[13px] font-medium text-[#6A7D8E]">
                <th className="w-10 rounded-l-[8px] px-1 text-center">
                  <label className="inline-flex h-9 w-9 cursor-pointer items-center justify-center">
                    <input
                      type="checkbox"
                      checked={allOnPageSelected}
                      onChange={toggleAllOnPage}
                      aria-label="เลือกรายการทั้งหมดในหน้านี้"
                      className="h-4 w-4 rounded-[4px] border-[#E2E9EF] accent-[#456985]"
                    />
                  </label>
                </th>
                <th
                  className="px-2.5 font-medium"
                  aria-sort={
                    sortBy === "name" || sortBy === "sku"
                      ? sortDir === "asc"
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSortChange?.("name")}
                      className={`inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-[#EDF3F7] hover:text-[#233B50] ${
                        sortBy === "name" ? "font-semibold text-[#456985]" : ""
                      }`}
                    >
                      <span>สินค้า</span>
                      {sortBy === "name" ? (
                        sortDir === "asc" ? (
                          <ArrowUp className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-60" />
                      )}
                    </button>
                    <span className="text-[#CBD5E1]">/</span>
                    <button
                      type="button"
                      onClick={() => onSortChange?.("sku")}
                      className={`inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-[#EDF3F7] hover:text-[#233B50] ${
                        sortBy === "sku" ? "font-semibold text-[#456985]" : ""
                      }`}
                    >
                      <span>รหัสบาร์โค้ด</span>
                      {sortBy === "sku" ? (
                        sortDir === "asc" ? (
                          <ArrowUp className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-60" />
                      )}
                    </button>
                  </div>
                </th>
                {(
                  [
                    { field: "category", label: "หมวดหมู่" },
                    { field: "location", label: "ตำแหน่งจัดเก็บ" },
                    { field: "quantity", label: "คงเหลือ" },
                    { field: "status", label: "สถานะ" },
                  ] as const
                ).map((col) => {
                  const active = sortBy === col.field;
                  return (
                    <th
                      key={col.field}
                      className="px-2.5 font-medium"
                      aria-sort={
                        active
                          ? sortDir === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                    >
                      <button
                        type="button"
                        onClick={() => onSortChange?.(col.field)}
                        className={`inline-flex items-center gap-1 rounded px-1 py-0.5 whitespace-nowrap transition-colors hover:bg-[#EDF3F7] hover:text-[#233B50] ${
                          active ? "font-semibold text-[#456985]" : ""
                        }`}
                      >
                        <span>{col.label}</span>
                        {active ? (
                          sortDir === "asc" ? (
                            <ArrowUp className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowDown className="h-3.5 w-3.5" />
                          )
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-60" />
                        )}
                      </button>
                    </th>
                  );
                })}
                <th className="w-10 rounded-r-[8px] px-1 text-center">
                  <span className="sr-only">จัดการ</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E9EF]">
              {products.map((item) => {
                const checked = selectedIds.includes(item.id);
                const isMenuOpen = floatingMenu?.product.id === item.id;
                const isNewlyAdded = newProductIds.includes(item.id);
                return (
                  <tr
                    key={item.id}
                    className={`h-[46px] transition-colors ${
                      isNewlyAdded
                        ? "bg-[#EEF6F1]/80 hover:bg-[#E4F2EA]"
                        : "hover:bg-[#F8FAFC]"
                    }`}
                  >
                    <td
                      className={`px-1 text-center ${
                        isNewlyAdded ? "border-l-[3px] border-l-[#39745D]" : ""
                      }`}
                    >
                      <label className="inline-flex h-9 w-9 cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSingle(item.id)}
                          aria-label={`เลือก ${item.name}`}
                          className="h-4 w-4 rounded-[4px] border-[#E2E9EF] accent-[#456985]"
                        />
                      </label>
                    </td>

                    <td className="px-2.5 py-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14px] font-medium leading-tight text-[#233B50]">
                          {item.name}
                        </span>
                        {isNewlyAdded && (
                          <span className="inline-flex shrink-0 items-center rounded-[5px] bg-[#39745D] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                            เข้าใหม่
                          </span>
                        )}
                      </div>
                      <div className="font-inter text-[11px] font-medium text-[#738494]">
                        {item.sku}
                      </div>
                    </td>

                    <td className="px-2.5 py-1 text-[13px] text-[#6A7D8E] whitespace-nowrap">
                      {item.category.name}
                    </td>

                    <td className="px-2.5 py-1 text-[13px] text-[#6A7D8E] whitespace-nowrap">
                      {item.location || "-"}
                    </td>

                    <td className="px-2.5 py-1 whitespace-nowrap">
                      <div className="font-inter text-[15px] font-semibold leading-tight tabular-nums text-[#233B50]">
                        {formatNumber(item.quantity)}
                      </div>
                      <div className="text-[11px] leading-tight text-[#6A7D8E]">
                        {item.unit}
                      </div>
                    </td>

                    <td className="px-2.5 py-1">
                      <StatusBadge status={item.status} />
                    </td>

                    <td className="px-1 text-center">
                      <button
                        type="button"
                        aria-label={`เมนูเพิ่มเติมสำหรับ ${item.name}`}
                        aria-expanded={isMenuOpen}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isMenuOpen) {
                            setFloatingMenu(null);
                            return;
                          }
                          const rect = e.currentTarget.getBoundingClientRect();
                          const menuWidth = 176;
                          const openUpward =
                            rect.bottom + 245 > window.innerHeight;
                          const top = openUpward
                            ? Math.max(8, rect.top - 4)
                            : rect.bottom + 4;
                          const left = Math.max(8, rect.right - menuWidth);
                          setFloatingMenu({
                            product: item,
                            top,
                            left,
                            openUpward,
                          });
                        }}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-[8px] transition-colors ${
                          isMenuOpen
                            ? "bg-[#EDF3F7] text-[#456985]"
                            : "text-[#6A7D8E] hover:bg-[#EDF3F7] hover:text-[#456985]"
                        }`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
      )}

      {/* Floating Row Menu rendered outside overflow-x-auto so table never shrinks or scrolls */}
      {floatingMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            top: floatingMenu.top,
            left: floatingMenu.left,
            transform: floatingMenu.openUpward ? "translateY(-100%)" : undefined,
          }}
          className="fixed z-50 w-44 rounded-[10px] border border-[#E2E9EF] bg-white p-1.5 text-left shadow-lg"
        >
          <button
            type="button"
            onClick={() => {
              const target = floatingMenu.product;
              setFloatingMenu(null);
              setAdjustType("IN");
              setAdjustProduct(target);
            }}
            className="flex w-full items-center rounded-[6px] px-3 py-2 text-[14px] text-[#39745D] hover:bg-[#EEF6F1]"
          >
            รับเข้าสินค้า
          </button>
          <button
            type="button"
            onClick={() => {
              const target = floatingMenu.product;
              setFloatingMenu(null);
              setAdjustType("OUT");
              setAdjustProduct(target);
            }}
            className="flex w-full items-center rounded-[6px] px-3 py-2 text-[14px] text-[#9C6A25] hover:bg-[#FBF3E6]"
          >
            เบิกออกสินค้า
          </button>
          <button
            type="button"
            onClick={() => {
              const target = floatingMenu.product;
              setFloatingMenu(null);
              setAdjustType("ADJUST");
              setAdjustProduct(target);
            }}
            className="flex w-full items-center rounded-[6px] px-3 py-2 text-[14px] text-[#233B50] hover:bg-[#F8FAFC]"
          >
            ปรับยอดสต็อก
          </button>
          <button
            type="button"
            onClick={() => {
              const target = floatingMenu.product;
              setFloatingMenu(null);
              setEditingProduct(target);
              setFormOpen(true);
            }}
            className="flex w-full items-center rounded-[6px] px-3 py-2 text-[14px] text-[#233B50] hover:bg-[#F8FAFC]"
          >
            แก้ไขข้อมูลสินค้า
          </button>
          <button
            type="button"
            onClick={() => {
              const target = floatingMenu.product;
              setFloatingMenu(null);
              setPrintModalIds([target.id]);
            }}
            className="flex w-full items-center rounded-[6px] px-3 py-2 text-[14px] text-[#233B50] hover:bg-[#F8FAFC]"
          >
            พิมพ์สติกเกอร์บาร์โค้ด
          </button>
          <Link
            href={`/history?q=${encodeURIComponent(floatingMenu.product.sku)}`}
            onClick={() => setFloatingMenu(null)}
            className="flex w-full items-center rounded-[6px] px-3 py-2 text-[14px] text-[#456985] hover:bg-[#EDF3F7]"
          >
            ดูประวัติรายการ
          </Link>
          <div className="my-1 border-t border-[#E2E9EF]" />
          <button
            type="button"
            onClick={() => {
              const target = floatingMenu.product;
              setFloatingMenu(null);
              handleDeleteProduct(target);
            }}
            className="flex w-full items-center rounded-[6px] px-3 py-2 text-[14px] text-[#AD5656] hover:bg-[#FAEEEE]"
          >
            ลบสินค้า
          </button>
        </div>
      )}

      {/* Pagination Footer */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E9EF] pt-2.5 text-[13px] text-[#6A7D8E]">
        <div>
          แสดง{" "}
          <span className="font-inter font-medium tabular-nums text-[#233B50]">
            {startItem}–{endItem}
          </span>{" "}
          จาก{" "}
          <span className="font-inter font-medium tabular-nums text-[#233B50]">
            {formatNumber(pagination.total)}
          </span>{" "}
          รายการ
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <label htmlFor="inventory-page-size">แถวต่อหน้า</label>
            <select
              id="inventory-page-size"
              value={pagination.pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="font-inter h-8 rounded-[8px] border border-[#E2E9EF] bg-white px-2 text-[13px] text-[#233B50]"
            >
              <option value={6}>6</option>
              <option value={7}>7</option>
              <option value={15}>15</option>
              <option value={30}>30</option>
              <option value={50}>50</option>
            </select>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              aria-label="หน้าก่อนหน้า"
              className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E2E9EF] bg-white text-[#233B50] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {pageNumbers.map((num, idx) => {
              const prev = pageNumbers[idx - 1];
              const showEllipsis = prev !== undefined && num - prev > 1;
              return (
                <span key={num} className="inline-flex items-center gap-1">
                  {showEllipsis && (
                    <span className="px-1 text-[#738494]">...</span>
                  )}
                  <button
                    type="button"
                    onClick={() => onPageChange(num)}
                    aria-current={num === pagination.page ? "page" : undefined}
                    className={`font-inter flex h-8 min-w-8 items-center justify-center rounded-[8px] px-2 text-[13px] font-medium tabular-nums transition-colors ${
                      num === pagination.page
                        ? "bg-[#243E56] text-white"
                        : "border border-[#E2E9EF] bg-white text-[#233B50] hover:bg-[#F8FAFC]"
                    }`}
                  >
                    {num}
                  </button>
                </span>
              );
            })}

            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              aria-label="หน้าถัดไป"
              className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#E2E9EF] bg-white text-[#233B50] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <ProductFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={(savedProduct, isEdit) => {
          if (!isEdit && savedProduct) {
            setNewProductIds((prev) =>
              prev.includes(savedProduct.id) ? prev : [...prev, savedProduct.id]
            );
            setNewProductBanner({
              name: savedProduct.name,
              sku: savedProduct.sku,
            });
            onRefresh(savedProduct.id);
          } else {
            onRefresh();
          }
        }}
        categories={categories}
        defaultMinStock={defaultMinStock}
        editingProduct={editingProduct}
      />

      <QuickAdjustModal
        open={Boolean(adjustProduct)}
        product={adjustProduct}
        initialType={adjustType}
        onClose={() => setAdjustProduct(null)}
        onSuccess={onRefresh}
      />

      <BarcodePrintModal
        open={printModalIds !== null}
        initialSelectedIds={printModalIds ?? undefined}
        onClose={() => setPrintModalIds(null)}
      />
    </section>
  );
}
