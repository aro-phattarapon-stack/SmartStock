"use client";

import { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import { Printer, Search, X } from "lucide-react";
import type { ProductItem } from "@/types/inventory";

interface BarcodePrintModalProps {
  open: boolean;
  onClose: () => void;
  initialSelectedIds?: string[];
}

function BarcodeSvg({ value }: { value: string }) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: "CODE128",
        displayValue: false,
        width: 1.7,
        height: 44,
        margin: 0,
        lineColor: "#000000",
        background: "transparent",
      });
    } catch {
      // ignore invalid barcode characters
    }
  }, [value]);

  return (
    <svg
      ref={svgRef}
      className="mx-auto max-w-full h-[44px]"
      aria-label={`บาร์โค้ด ${value}`}
    />
  );
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderBarcodeSvgString(value: string): string {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  try {
    JsBarcode(svg, value, {
      format: "CODE128",
      displayValue: false,
      width: 1.7,
      height: 46,
      margin: 0,
      lineColor: "#000000",
      background: "#ffffff",
    });
  } catch {
    return "";
  }
  return new XMLSerializer().serializeToString(svg);
}

export function BarcodePrintModal(props: BarcodePrintModalProps) {
  if (!props.open) return null;
  const key = (props.initialSelectedIds ?? []).join(",") || "all";
  return (
    <BarcodePrintDialog
      key={key}
      onClose={props.onClose}
      initialSelectedIds={props.initialSelectedIds}
    />
  );
}

function BarcodePrintDialog({
  onClose,
  initialSelectedIds,
}: Omit<BarcodePrintModalProps, "open">) {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialSelectedIds ?? []
  );
  const [copies, setCopies] = useState(1);
  const [filterText, setFilterText] = useState("");
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadAllProducts() {
      try {
        const res = await fetch("/api/products?pageSize=100");
        if (!active || !res.ok) return;
        const data = await res.json();
        const items: ProductItem[] = data.items ?? [];
        setProducts(items);
        if (!initialSelectedIds || initialSelectedIds.length === 0) {
          setSelectedIds(items.slice(0, 4).map((p) => p.id));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadAllProducts();
    return () => {
      active = false;
    };
  }, [initialSelectedIds]);

  const query = filterText.trim().toLowerCase();
  const visibleProducts = products.filter((p) =>
    query
      ? p.name.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query) ||
        (p.location ?? "").toLowerCase().includes(query)
      : true
  );

  const selectedProducts = products.filter((p) => selectedIds.includes(p.id));
  const allSelected =
    products.length > 0 && selectedIds.length === products.length;

  function toggleProduct(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  }

  function handlePrint() {
    if (selectedProducts.length === 0 || printing) return;
    setPrinting(true);

    const safeCopies = Math.min(50, Math.max(1, Math.floor(copies) || 1));
    const cardsHtml: string[] = [];

    for (const item of selectedProducts) {
      const svgMarkup = renderBarcodeSvgString(item.sku);
      for (let i = 0; i < safeCopies; i++) {
        cardsHtml.push(`
          <div class="label-card">
            <div class="label-name">${escapeHtml(item.name)}</div>
            <div class="label-barcode">${svgMarkup}</div>
            <div class="label-sku">${escapeHtml(item.sku)}</div>
            <div class="label-loc">ตำแหน่ง: ${escapeHtml(item.location || "-")}</div>
          </div>
        `);
      }
    }

    const html = `
      <!DOCTYPE html>
      <html lang="th">
      <head>
        <meta charset="utf-8" />
        <title>SmartStock — พิมพ์สติกเกอร์บาร์โค้ด</title>
        <style>
          @page { size: A4; margin: 10mm; }
          * { box-sizing: border-box; }
          body {
            margin: 0;
            font-family: "Noto Sans Thai", "Segoe UI", Tahoma, sans-serif;
            color: #1e293b;
            background: #ffffff;
          }
          .grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 6mm;
          }
          .label-card {
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 8px 10px;
            text-align: center;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .label-name {
            font-size: 11px;
            font-weight: 600;
            line-height: 1.35;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            margin-bottom: 5px;
          }
          .label-barcode svg {
            max-width: 100%;
            height: 44px;
            display: block;
            margin: 0 auto;
          }
          .label-sku {
            font-family: monospace;
            font-size: 11px;
            font-weight: 600;
            letter-spacing: 0.06em;
            margin-top: 3px;
          }
          .label-loc {
            font-size: 10px;
            color: #475569;
            margin-top: 2px;
          }
        </style>
      </head>
      <body>
        <div class="grid">${cardsHtml.join("")}</div>
      </body>
      </html>
    `;

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc && iframe.contentWindow) {
      doc.open();
      doc.write(html);
      doc.close();
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          iframe.remove();
          setPrinting(false);
        }, 500);
      }, 150);
    } else {
      iframe.remove();
      setPrinting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#233B50]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="barcode-print-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-[14px] border border-[#E2E9EF] bg-white p-5 sm:p-6 shadow-xl">
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between border-b border-[#E2E9EF] pb-3.5">
          <div>
            <h2
              id="barcode-print-title"
              className="text-[20px] font-semibold text-[#233B50]"
            >
              พิมพ์สติกเกอร์บาร์โค้ด (Barcode Label Generator)
            </h2>
            <p className="mt-0.5 text-[13px] text-[#6A7D8E]">
              เลือกสินค้าที่ต้องการพิมพ์ป้ายบาร์โค้ดสำหรับติดชั้นวางหรือตัวสินค้า
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างพิมพ์บาร์โค้ด"
            className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E2E9EF] text-[#6A7D8E] hover:bg-[#F8FAFC] hover:text-[#233B50]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Controls Bar */}
        <div className="mt-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="barcode-copies"
              className="text-[14px] font-medium text-[#233B50]"
            >
              จำนวนดวงต่อรายการ:
            </label>
            <input
              id="barcode-copies"
              type="number"
              min={1}
              max={50}
              value={copies}
              onChange={(e) =>
                setCopies(Math.max(1, Math.min(50, Number(e.target.value) || 1)))
              }
              className="font-inter h-10 w-20 rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3 text-[14px] tabular-nums text-[#233B50]"
            />
            <button
              type="button"
              onClick={toggleAll}
              className="text-[14px] font-medium text-[#456985] hover:underline"
            >
              {allSelected ? "ยกเลิกทั้งหมด" : "เลือกทั้งหมด / ยกเลิก"}
            </button>
          </div>

          <button
            type="button"
            disabled={selectedProducts.length === 0 || printing}
            onClick={handlePrint}
            className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#456985] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#385872] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>
              {printing
                ? "กำลังเตรียมพิมพ์..."
                : `สั่งพิมพ์ทันที (${selectedProducts.length * copies} ดวง)`}
            </span>
          </button>
        </div>

        {/* 2-Column Body */}
        <div className="mt-4 grid min-h-0 flex-1 grid-cols-1 gap-4 md:grid-cols-12">
          {/* Left: Product Checklist */}
          <div className="flex min-h-0 flex-col rounded-[12px] border border-[#E2E9EF] bg-[#F8FAFC] p-3.5 md:col-span-5">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#233B50]">
                เลือกรายการสินค้า
              </span>
              <span className="text-[12px] text-[#6A7D8E]">
                เลือกแล้ว {selectedIds.length} รายการ
              </span>
            </div>

            <div className="relative mb-2.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#738494]" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="ค้นหาชื่อ หรือรหัสบาร์โค้ด..."
                className="h-9 w-full rounded-[8px] border border-[#E2E9EF] bg-white pl-8 pr-3 text-[13px] text-[#233B50]"
              />
            </div>

            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {loading ? (
                <div className="space-y-2 py-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-12 animate-pulse rounded-[8px] bg-white"
                    />
                  ))}
                </div>
              ) : visibleProducts.length === 0 ? (
                <div className="py-8 text-center text-[13px] text-[#738494]">
                  ไม่พบสินค้า
                </div>
              ) : (
                visibleProducts.map((item) => {
                  const checked = selectedIds.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-[8px] border p-2.5 transition-colors ${
                        checked
                          ? "border-[#456985]/40 bg-[#EDF3F7]/70"
                          : "border-transparent bg-white hover:border-[#E2E9EF]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProduct(item.id)}
                        className="mt-1 h-4 w-4 shrink-0 rounded-[4px] accent-[#456985]"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-medium text-[#233B50]">
                          {item.name}
                        </div>
                        <div className="font-inter text-[11px] text-[#6A7D8E]">
                          {item.sku}
                          {item.location ? ` · ${item.location}` : ""}
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Live Sticker Preview */}
          <div className="flex min-h-0 flex-col rounded-[12px] border border-[#E2E9EF] bg-[#F8FAFC] p-3.5 md:col-span-7">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#233B50]">
                ตัวอย่างก่อนพิมพ์
              </span>
              <span className="text-[12px] text-[#6A7D8E]">
                แสดงตัวอย่าง 1 ดวงต่อรายการที่เลือก
              </span>
            </div>

            {selectedProducts.length === 0 ? (
              <div className="flex flex-1 items-center justify-center rounded-[10px] border border-dashed border-[#E2E9EF] bg-white p-8 text-center text-[13px] text-[#738494]">
                กรุณาเลือกสินค้าด้านซ้ายอย่างน้อย 1 รายการเพื่อดูตัวอย่างสติกเกอร์
              </div>
            ) : (
              <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 content-start">
                {selectedProducts.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[10px] border border-[#E2E9EF] bg-white px-3.5 py-3 text-center"
                  >
                    <div
                      className="truncate text-[13px] font-medium text-[#233B50]"
                      title={item.name}
                    >
                      {item.name}
                    </div>
                    <div className="my-2 flex justify-center">
                      <BarcodeSvg value={item.sku} />
                    </div>
                    <div className="font-inter text-[12px] font-medium tracking-wider text-[#233B50]">
                      {item.sku}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#6A7D8E]">
                      ตำแหน่ง: {item.location || "-"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
