"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { KpiCardsGrid } from "@/components/KpiCardsGrid";
import { QuickStockCard } from "@/components/QuickStockCard";
import { InventoryTablePanel } from "@/components/InventoryTablePanel";
import { formatTime24 } from "@/lib/stock";
import type {
  CategoryItem,
  DashboardResponse,
  ProductItem,
  ProductSortBy,
  SortDir,
} from "@/types/inventory";

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [dashLoading, setDashLoading] = useState(true);

  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [counts, setCounts] = useState({ all: 0, normal: 0, low: 0, out: 0 });
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 6,
    total: 0,
    totalPages: 1,
  });
  const [tableLoading, setTableLoading] = useState(true);
  const [tableError, setTableError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [sortBy, setSortBy] = useState<ProductSortBy>("sku");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(6);

  const [refreshTick, setRefreshTick] = useState(0);
  const focusIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchSummary() {
      try {
        const [dashRes, catRes] = await Promise.all([
          fetch("/api/dashboard"),
          fetch("/api/categories"),
        ]);
        if (!active) return;
        if (dashRes.ok) {
          setDashboard(await dashRes.json());
        }
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(catData.categories ?? []);
        }
      } finally {
        if (active) setDashLoading(false);
      }
    }
    void fetchSummary();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  useEffect(() => {
    let active = true;
    async function fetchProducts() {
      try {
        const params = new URLSearchParams({
          q,
          categoryId,
          status,
          sortBy,
          sortDir,
          page: String(page),
          pageSize: String(pageSize),
        });
        const pendingFocusId = focusIdRef.current;
        if (pendingFocusId) {
          params.set("focusId", pendingFocusId);
        }
        const res = await fetch(`/api/products?${params.toString()}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setTableError(data.error ?? "โหลดรายการสินค้าไม่สำเร็จ");
          return;
        }
        setTableError(null);
        setProducts(data.items ?? []);
        setCounts(data.counts ?? { all: 0, normal: 0, low: 0, out: 0 });
        setPagination(
          data.pagination ?? { page: 1, pageSize, total: 0, totalPages: 1 }
        );
        if (pendingFocusId) {
          focusIdRef.current = null;
          if (data.pagination?.page && data.pagination.page !== page) {
            setPage(data.pagination.page);
          }
        }
      } catch {
        if (active) {
          setTableError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์เพื่อโหลดรายการสินค้าได้");
        }
      } finally {
        if (active) setTableLoading(false);
      }
    }
    void fetchProducts();
    return () => {
      active = false;
    };
  }, [q, categoryId, status, sortBy, sortDir, page, pageSize, refreshTick]);

  const handleSortChange = useCallback(
    (field: ProductSortBy) => {
      if (sortBy === field) {
        setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
      } else {
        setSortBy(field);
        setSortDir("asc");
      }
      setPage(1);
    },
    [sortBy]
  );

  const refreshAll = useCallback((focusProductId?: string) => {
    setTableLoading(true);
    if (focusProductId) {
      focusIdRef.current = focusProductId;
      setQ("");
      setCategoryId("ALL");
      setStatus("ALL");
    }
    setRefreshTick((t) => t + 1);
  }, []);

  const warehouseName = dashboard?.warehouse.warehouseName ?? "คลังสินค้าหลัก";
  const timezone = dashboard?.warehouse.timezone ?? "Asia/Bangkok";
  const lastUpdatedText = dashboard?.kpis.lastUpdatedAt
    ? `อัปเดตล่าสุด วันนี้ ${formatTime24(dashboard.kpis.lastUpdatedAt, timezone)}`
    : "กำลังโหลด...";

  return (
    <AppShell
      warehouseName={warehouseName}
      onDataChanged={refreshAll}
      exportFilters={{ q, categoryId, status }}
    >
      {/* Page Heading */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-[22px] sm:text-[24px] font-semibold leading-tight text-[#233B50]">
            ภาพรวมคลังสินค้า
          </h1>
          <p className="mt-0.5 text-[13px] text-[#6A7D8E]">
            ติดตามสินค้าและจัดการความเคลื่อนไหวของสต็อกในที่เดียว
          </p>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-[13px] font-semibold text-[#233B50]">
            {warehouseName}
          </div>
          <div className="text-[12px] text-[#738494]">{lastUpdatedText}</div>
        </div>
      </div>

      {/* Main 2-column Grid fit cleanly within desktop viewport */}
      <div className="mt-3.5 grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(380px,430px)_1fr]">
        {/* Left Overview Column */}
        <div className="min-w-0 space-y-3">
          <KpiCardsGrid kpis={dashboard?.kpis ?? null} loading={dashLoading} />
          <QuickStockCard onStockUpdated={refreshAll} />
        </div>

        {/* Right Inventory Table Column */}
        <div className="min-w-0">
          <InventoryTablePanel
            products={products}
            categories={categories}
            counts={counts}
            pagination={pagination}
            loading={tableLoading}
            error={tableError}
            q={q}
            categoryId={categoryId}
            status={status}
            sortBy={sortBy}
            sortDir={sortDir}
            defaultMinStock={dashboard?.warehouse.defaultMinStock ?? 10}
            onSearchChange={(val) => {
              setQ(val);
              setPage(1);
            }}
            onCategoryChange={(val) => {
              setCategoryId(val);
              setPage(1);
            }}
            onStatusChange={(val) => {
              setStatus(val);
              setPage(1);
            }}
            onSortChange={handleSortChange}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            onRefresh={refreshAll}
          />
        </div>
      </div>
    </AppShell>
  );
}
