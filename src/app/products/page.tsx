"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { InventoryTablePanel } from "@/components/InventoryTablePanel";
import type {
  CategoryItem,
  ProductItem,
  ProductSortBy,
  SortDir,
} from "@/types/inventory";

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [counts, setCounts] = useState({ all: 0, normal: 0, low: 0, out: 0 });
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 15,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [sortBy, setSortBy] = useState<ProductSortBy>("sku");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const [refreshTick, setRefreshTick] = useState(0);
  const focusIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchCategories() {
      const res = await fetch("/api/categories");
      if (active && res.ok) {
        const data = await res.json();
        setCategories(data.categories ?? []);
      }
    }
    void fetchCategories();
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
          setError(data.error ?? "โหลดรายการสินค้าไม่สำเร็จ");
          return;
        }
        setError(null);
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
        if (active) setError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้");
      } finally {
        if (active) setLoading(false);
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
    setLoading(true);
    if (focusProductId) {
      focusIdRef.current = focusProductId;
      setQ("");
      setCategoryId("ALL");
      setStatus("ALL");
    }
    setRefreshTick((t) => t + 1);
  }, []);

  return (
    <AppShell
      onDataChanged={refreshAll}
      exportFilters={{ q, categoryId, status }}
    >
      <div className="mb-6">
        <h1 className="text-[28px] sm:text-[30px] font-semibold text-[#233B50]">
          รายการสินค้าทั้งหมด
        </h1>
        <p className="mt-1 text-[15px] text-[#6A7D8E]">
          เพิ่ม แก้ไข ค้นหา และจัดการจุดแจ้งเตือนสต็อกของสินค้าทุกหมวดหมู่
        </p>
      </div>

      <InventoryTablePanel
        products={products}
        categories={categories}
        counts={counts}
        pagination={pagination}
        loading={loading}
        error={error}
        q={q}
        categoryId={categoryId}
        status={status}
        sortBy={sortBy}
        sortDir={sortDir}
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
    </AppShell>
  );
}
