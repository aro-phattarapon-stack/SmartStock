"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  Search,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BarcodeScannerBox } from "@/components/BarcodeScannerBox";
import { InventoryTablePanel } from "@/components/InventoryTablePanel";
import { StatusBadge, TransactionTypeBadge } from "@/components/StatusBadge";
import { formatDateTime24, formatNumber } from "@/lib/stock";
import type {
  CategoryItem,
  ProductItem,
  ProductSortBy,
  SortDir,
  TransactionItem,
} from "@/types/inventory";

interface StockMovementWorkspaceProps {
  mode: "IN" | "OUT";
}

export function StockMovementWorkspace({ mode }: StockMovementWorkspaceProps) {
  const isIn = mode === "IN";
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(
    null
  );
  const [matches, setMatches] = useState<ProductItem[]>([]);
  const [quantity, setQuantity] = useState("1");
  const [performedBy, setPerformedBy] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [note, setNote] = useState("");

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [recentTx, setRecentTx] = useState<TransactionItem[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(true);

  // Full inventory table state below
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [counts, setCounts] = useState({ all: 0, normal: 0, low: 0, out: 0 });
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 7,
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
  const [pageSize, setPageSize] = useState(7);

  const [refreshTick, setRefreshTick] = useState(0);
  const focusIdRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchRecentAndCategories() {
      try {
        const [txRes, catRes] = await Promise.all([
          fetch(`/api/transactions?type=${mode}&pageSize=5`),
          fetch("/api/categories"),
        ]);
        if (!active) return;
        if (txRes.ok) {
          const data = await txRes.json();
          setRecentTx(data.items ?? []);
        }
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(catData.categories ?? []);
        }
      } finally {
        if (active) setLoadingRecent(false);
      }
    }
    void fetchRecentAndCategories();
    return () => {
      active = false;
    };
  }, [mode, refreshTick]);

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
    setLoadingRecent(true);
    setTableLoading(true);
    if (focusProductId) {
      focusIdRef.current = focusProductId;
      setQ("");
      setCategoryId("ALL");
      setStatus("ALL");
    }
    setRefreshTick((t) => t + 1);
  }, []);

  async function lookupProduct(rawCode: string) {
    const code = rawCode.trim();
    if (!code) {
      setErrorMsg("กรุณากรอกรหัสสินค้าหรือชื่อสินค้าเพื่อค้นหา");
      return;
    }

    setSearching(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setMatches([]);

    try {
      const res = await fetch(
        `/api/products/lookup?code=${encodeURIComponent(code)}`
      );
      const data = await res.json();

      if (!res.ok) {
        setSelectedProduct(null);
        setErrorMsg(data.error ?? `ไม่พบสินค้า "${code}"`);
        return;
      }

      if (data.product) {
        setSelectedProduct(data.product);
        setCodeInput(data.product.sku);
        setQuantity("1");
        setCameraActive(false);
      } else if (Array.isArray(data.matches) && data.matches.length > 0) {
        setSelectedProduct(null);
        setMatches(data.matches);
      }
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการค้นหาสินค้า");
    } finally {
      setSearching(false);
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct || submitting) return;

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      setErrorMsg("จำนวนต้องเป็นจำนวนเต็มมากกว่า 0");
      return;
    }

    if (!isIn && qty > selectedProduct.quantity) {
      setErrorMsg(
        `เบิกสินค้าเกินจำนวนคงเหลือ (คงเหลือ ${formatNumber(selectedProduct.quantity)} ${selectedProduct.unit})`
      );
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProduct.id,
          type: mode,
          quantity: qty,
          performedBy: performedBy.trim() || undefined,
          referenceNo: referenceNo.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "ไม่สามารถทำรายการได้");
        return;
      }

      setSelectedProduct(data.product);
      setSuccessMsg(
        `${isIn ? "รับเข้า" : "เบิกออก"} "${data.product.name}" ${isIn ? "+" : "-"}${formatNumber(qty)} ${data.product.unit} สำเร็จ (คงเหลือ ${formatNumber(data.product.quantity)} ${data.product.unit})`
      );
      setQuantity("1");
      setPerformedBy("");
      setReferenceNo("");
      setNote("");
      refreshAll();
    } catch {
      setErrorMsg("ไม่สามารถบันทึกข้อมูลได้");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell
      onDataChanged={() => refreshAll()}
      exportFilters={{ q, categoryId, status }}
    >
      <div>
        <h1 className="text-[24px] sm:text-[26px] font-semibold text-[#233B50]">
          {isIn ? "รับเข้าสินค้า" : "เบิกออกสินค้า"}
        </h1>
        <p className="mt-0.5 text-[14px] text-[#6A7D8E]">
          {isIn
            ? "สแกน QR / Barcode หรือค้นหารหัสสินค้าเพื่อเพิ่มยอดเข้าคลัง"
            : "สแกน QR / Barcode หรือค้นหารหัสสินค้าเพื่อตัดสต็อกออกจากคลัง"}
        </p>
      </div>

      <div className="mt-4 grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Scanner + Confirm form */}
        <section className="min-w-0 rounded-[12px] border border-[#E2E9EF] bg-white p-4 sm:p-5 lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[18px] font-semibold text-[#233B50]">
              ค้นหาสินค้าที่ต้องการ{isIn ? "รับเข้า" : "เบิกออก"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setCameraError(null);
                setCameraActive((prev) => !prev);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#456985] px-4 text-[14px] font-medium text-white hover:bg-[#385872]"
            >
              {cameraActive ? (
                <>
                  <CameraOff className="h-4 w-4" />
                  <span>ปิดกล้อง</span>
                </>
              ) : (
                <>
                  <Camera className="h-4 w-4" />
                  <span>เปิดกล้องสแกน</span>
                </>
              )}
            </button>
          </div>

          <BarcodeScannerBox
            active={cameraActive}
            compact={false}
            onScan={(code) => {
              setCodeInput(code);
              lookupProduct(code);
            }}
            onErrorChange={setCameraError}
          />

          {cameraError && (
            <div className="flex items-start gap-2 rounded-[8px] border border-[#9C6A25]/30 bg-[#FBF3E6] px-3.5 py-2.5 text-[13px] text-[#9C6A25]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{cameraError}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookupProduct(codeInput);
            }}
            className="flex gap-2.5"
          >
            <div className="relative flex-1">
              <label htmlFor="movement-sku-input" className="sr-only">
                รหัสสินค้าหรือชื่อสินค้า
              </label>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#738494]" />
              <input
                id="movement-sku-input"
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="กรอกรหัสบาร์โค้ด เช่น 8850001001 หรือชื่อสินค้า"
                className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] pl-10 pr-3 text-[14px] text-[#233B50]"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="h-11 rounded-[8px] bg-[#EDF3F7] px-5 text-[14px] font-medium text-[#456985] hover:bg-[#dfe9f0] disabled:opacity-60"
            >
              {searching ? "ค้นหา..." : "ค้นหา"}
            </button>
          </form>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-[8px] border border-[#AD5656]/30 bg-[#FAEEEE] px-3.5 py-3 text-[14px] text-[#AD5656]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-[8px] border border-[#39745D]/30 bg-[#EEF6F1] px-3.5 py-3 text-[14px] text-[#39745D]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {matches.length > 0 && !selectedProduct && (
            <div className="space-y-2 rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-3">
              <div className="text-[13px] font-medium text-[#6A7D8E]">
                เลือกสินค้าที่ต้องการ:
              </div>
              {matches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedProduct(m);
                    setCodeInput(m.sku);
                    setMatches([]);
                  }}
                  className="flex w-full items-center justify-between rounded-[8px] border border-[#E2E9EF] bg-white px-3 py-2 text-left hover:border-[#456985]"
                >
                  <div>
                    <div className="text-[14px] font-medium text-[#233B50]">
                      {m.name}
                    </div>
                    <div className="font-inter text-[12px] text-[#738494]">
                      {m.sku}
                    </div>
                  </div>
                  <span className="font-inter text-[14px] font-semibold tabular-nums">
                    {formatNumber(m.quantity)} {m.unit}
                  </span>
                </button>
              ))}
            </div>
          )}

          {selectedProduct && (
            <form
              onSubmit={handleConfirm}
              className="space-y-4 rounded-[12px] border border-[#456985]/30 bg-[#F8FAFC] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[16px] font-semibold text-[#233B50]">
                    {selectedProduct.name}
                  </h3>
                  <p className="font-inter text-[12px] text-[#6A7D8E]">
                    {selectedProduct.sku} · {selectedProduct.category.name}
                    {selectedProduct.location
                      ? ` · ${selectedProduct.location}`
                      : ""}
                  </p>
                </div>
                <StatusBadge status={selectedProduct.status} />
              </div>

              <div className="flex items-center justify-between rounded-[8px] border border-[#E2E9EF] bg-white px-3.5 py-2.5 text-[14px]">
                <span className="text-[#6A7D8E]">จำนวนคงเหลือปัจจุบัน</span>
                <span className="font-inter text-[17px] font-semibold tabular-nums text-[#233B50]">
                  {formatNumber(selectedProduct.quantity)}{" "}
                  {selectedProduct.unit}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="movement-qty"
                    className="mb-1 block text-[14px] font-medium text-[#233B50]"
                  >
                    จำนวนที่{isIn ? "รับเข้า" : "เบิกออก"} ({selectedProduct.unit})
                  </label>
                  <input
                    id="movement-qty"
                    type="number"
                    min={1}
                    max={isIn ? undefined : selectedProduct.quantity}
                    step={1}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="font-inter h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-3 text-[15px] tabular-nums text-[#233B50]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="movement-actor"
                    className="mb-1 block text-[14px] font-medium text-[#233B50]"
                  >
                    ผู้เบิก / ผู้ทำรายการ
                  </label>
                  <input
                    id="movement-actor"
                    type="text"
                    value={performedBy}
                    onChange={(e) => setPerformedBy(e.target.value)}
                    placeholder="เช่น ช่างเอก / แผนกบัญชี"
                    className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-3 text-[14px] text-[#233B50]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="movement-ref"
                    className="mb-1 block text-[14px] font-medium text-[#233B50]"
                  >
                    เลขที่อ้างอิง
                  </label>
                  <input
                    id="movement-ref"
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder={isIn ? "เช่น PO-001" : "เช่น REQ-001"}
                    className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-3 text-[14px] text-[#233B50]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="movement-note"
                    className="mb-1 block text-[14px] font-medium text-[#233B50]"
                  >
                    หมายเหตุ
                  </label>
                  <input
                    id="movement-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={
                      isIn
                        ? "เช่น รับเข้าจากผู้จัดจำหน่าย"
                        : "เช่น แผนกที่เบิกใช้งาน"
                    }
                    className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-3 text-[14px] text-[#233B50]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || (!isIn && selectedProduct.quantity <= 0)}
                className="h-11 w-full rounded-[8px] bg-[#456985] text-[15px] font-medium text-white hover:bg-[#385872] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting
                  ? "กำลังบันทึก..."
                  : isIn
                    ? "ยืนยันรับเข้าสินค้า"
                    : "ยืนยันเบิกออกสินค้า"}
              </button>
            </form>
          )}
        </section>

        {/* Right: Recent 5 Transactions of this mode */}
        <section className="min-w-0 rounded-[12px] border border-[#E2E9EF] bg-white p-4 sm:p-5 lg:col-span-7">
          <h2 className="text-[18px] font-semibold text-[#233B50]">
            รายการ{isIn ? "รับเข้า" : "เบิกออก"}ล่าสุด
          </h2>
          <p className="mt-0.5 text-[13px] text-[#6A7D8E]">
            แสดง 5 รายการล่าสุดที่บันทึกเข้าสู่ระบบ
          </p>

          {loadingRecent ? (
            <div className="mt-4 space-y-2.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className="h-12 animate-pulse rounded-[8px] bg-[#F6F8FA]"
                />
              ))}
            </div>
          ) : recentTx.length === 0 ? (
            <div className="mt-6 rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-8 text-center text-[14px] text-[#6A7D8E]">
              ยังไม่มีประวัติการ{isIn ? "รับเข้า" : "เบิกออก"}สินค้า
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="mt-3 space-y-2.5 sm:hidden">
                {recentTx.map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-[14px] font-medium text-[#233B50]">
                          {tx.product.name}
                        </div>
                        <div className="font-inter text-[11px] text-[#738494]">
                          {tx.product.sku} · {formatDateTime24(tx.createdAt)}
                        </div>
                      </div>
                      <TransactionTypeBadge type={tx.type} />
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-[#E2E9EF] pt-2 text-[13px]">
                      <span className="text-[#6A7D8E]">
                        {tx.performedBy || tx.note || "-"}
                      </span>
                      <span
                        className={`font-inter font-semibold tabular-nums ${
                          tx.quantityChange > 0
                            ? "text-[#39745D]"
                            : "text-[#AD5656]"
                        }`}
                      >
                        {tx.quantityChange > 0
                          ? `+${formatNumber(tx.quantityChange)}`
                          : formatNumber(tx.quantityChange)}{" "}
                        → {formatNumber(tx.balanceAfter)} {tx.product.unit}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="mt-3 hidden overflow-x-auto sm:block">
                <table className="w-full min-w-[540px] border-collapse text-left text-[14px]">
                <thead>
                  <tr className="h-10 bg-[#F6F8FA] text-[13px] text-[#6A7D8E]">
                    <th className="rounded-l-[8px] px-3 font-medium">เวลา</th>
                    <th className="px-3 font-medium">สินค้า</th>
                    <th className="px-3 font-medium">ผู้ทำรายการ</th>
                    <th className="px-3 font-medium">ประเภท</th>
                    <th className="px-3 font-medium">จำนวน</th>
                    <th className="rounded-r-[8px] px-3 font-medium">
                      คงเหลือหลังทำรายการ
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E9EF]">
                  {recentTx.map((tx) => (
                    <tr key={tx.id} className="h-14 hover:bg-[#F8FAFC]">
                      <td className="px-3 text-[13px] text-[#6A7D8E] whitespace-nowrap">
                        {formatDateTime24(tx.createdAt)}
                      </td>
                      <td className="px-3">
                        <div className="font-medium text-[#233B50]">
                          {tx.product.name}
                        </div>
                        <div className="font-inter text-[12px] text-[#738494]">
                          {tx.product.sku}
                          {tx.note ? ` · ${tx.note}` : ""}
                        </div>
                      </td>
                      <td className="px-3 text-[13px] text-[#233B50]">
                        {tx.performedBy || "-"}
                      </td>
                      <td className="px-3">
                        <TransactionTypeBadge type={tx.type} />
                      </td>
                      <td
                        className={`font-inter px-3 font-semibold tabular-nums ${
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
                      <td className="font-inter px-3 font-semibold tabular-nums text-[#233B50]">
                        {formatNumber(tx.balanceAfter)} {tx.product.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>
      </div>

      {/* Full Inventory Table below */}
      <div className="mt-5">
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
    </AppShell>
  );
}
