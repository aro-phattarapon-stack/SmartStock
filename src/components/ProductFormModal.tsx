"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import type { CategoryItem, ProductItem } from "@/types/inventory";

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: (savedProduct?: ProductItem, isEdit?: boolean) => void;
  categories: CategoryItem[];
  defaultMinStock?: number;
  editingProduct?: ProductItem | null;
}

export function ProductFormModal(props: ProductFormModalProps) {
  if (!props.open) return null;
  return (
    <ProductFormDialog
      key={props.editingProduct?.id ?? "new"}
      onClose={props.onClose}
      onSaved={props.onSaved}
      categories={props.categories}
      defaultMinStock={props.defaultMinStock}
      editingProduct={props.editingProduct}
    />
  );
}

function ProductFormDialog({
  onClose,
  onSaved,
  categories,
  defaultMinStock = 10,
  editingProduct,
}: Omit<ProductFormModalProps, "open">) {
  const isEdit = Boolean(editingProduct);
  const [sku, setSku] = useState(editingProduct?.sku ?? "");
  const [name, setName] = useState(editingProduct?.name ?? "");
  const [categoryName, setCategoryName] = useState(
    editingProduct?.category.name ?? categories[0]?.name ?? "อุปกรณ์สำนักงาน"
  );
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("");
  const categoryBoxRef = useRef<HTMLDivElement>(null);

  const [unit, setUnit] = useState(editingProduct?.unit ?? "ชิ้น");
  const [quantity, setQuantity] = useState(
    editingProduct ? String(editingProduct.quantity) : "0"
  );
  const [minStockLevel, setMinStockLevel] = useState(
    editingProduct ? String(editingProduct.minStockLevel) : String(defaultMinStock)
  );
  const [location, setLocation] = useState(editingProduct?.location ?? "");
  const [performedBy, setPerformedBy] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!categoryOpen) return;
    function handleOutside(e: MouseEvent) {
      if (
        categoryBoxRef.current &&
        !categoryBoxRef.current.contains(e.target as Node)
      ) {
        setCategoryOpen(false);
        setCategoryFilter("");
      }
    }
    window.addEventListener("mousedown", handleOutside);
    return () => window.removeEventListener("mousedown", handleOutside);
  }, [categoryOpen]);

  const query = categoryFilter.trim().toLowerCase();
  const filteredCategories = categories.filter((cat) =>
    query ? cat.name.toLowerCase().includes(query) : true
  );
  const trimmedInput = categoryName.trim();
  const hasExactCategory = categories.some(
    (c) => c.name.toLowerCase() === trimmedInput.toLowerCase()
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setErrorMsg(null);

    try {
      const url = isEdit
        ? `/api/products/${editingProduct!.id}`
        : "/api/products";
      const method = isEdit ? "PATCH" : "POST";

      const payload = isEdit
        ? {
            sku,
            name,
            categoryName,
            unit,
            minStockLevel: Number(minStockLevel),
            location: location.trim() || null,
          }
        : {
            sku,
            name,
            categoryName,
            unit,
            quantity: Number(quantity),
            minStockLevel: Number(minStockLevel),
            location: location.trim() || null,
            performedBy: performedBy.trim() || null,
          };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "บันทึกข้อมูลสินค้าไม่สำเร็จ");
        return;
      }

      onSaved(data.product, isEdit);
      onClose();
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#233B50]/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-form-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-[14px] border border-[#E2E9EF] bg-white p-6 shadow-xl">
        <div className="flex shrink-0 items-start justify-between border-b border-[#E2E9EF] pb-4">
          <div>
            <h2
              id="product-form-title"
              className="text-[21px] font-semibold text-[#233B50]"
            >
              {isEdit ? "แก้ไขข้อมูลสินค้า" : "เพิ่มสินค้าใหม่"}
            </h2>
            <p className="mt-1 text-[14px] text-[#6A7D8E]">
              {isEdit
                ? "อัปเดตรายละเอียดสินค้า จุดสั่งซื้อขั้นต่ำ และตำแหน่งจัดเก็บ"
                : "กรอกข้อมูลสินค้าเพื่อเพิ่มเข้าคลังสินค้า"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E2E9EF] text-[#6A7D8E] hover:bg-[#F8FAFC]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex-1 space-y-4 overflow-y-auto pr-1">
          {errorMsg && (
            <div className="rounded-[8px] border border-[#AD5656]/30 bg-[#FAEEEE] px-3.5 py-2.5 text-[14px] text-[#AD5656]">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="product-sku"
                className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
              >
                รหัสบาร์โค้ด
              </label>
              <input
                id="product-sku"
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="เช่น 8850001001"
                className="font-inter h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[15px] text-[#233B50]"
              />
            </div>

            <div>
              <label
                htmlFor="product-unit"
                className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
              >
                หน่วยนับ
              </label>
              <input
                id="product-unit"
                type="text"
                required
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="เช่น รีม, ด้าม, เส้น, ชิ้น"
                className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[15px] text-[#233B50]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="product-name"
              className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
            >
              ชื่อสินค้า
            </label>
            <input
              id="product-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น กระดาษถ่ายเอกสาร A4 80 แกรม"
              className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[15px] text-[#233B50]"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Custom SmartStock Category Combobox */}
            <div ref={categoryBoxRef} className="relative">
              <label
                htmlFor="product-category"
                className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
              >
                หมวดหมู่
              </label>
              <div className="relative">
                <input
                  id="product-category"
                  type="text"
                  required
                  role="combobox"
                  aria-expanded={categoryOpen}
                  aria-controls="category-listbox"
                  value={categoryName}
                  onFocus={() => {
                    setCategoryOpen(true);
                    setCategoryFilter("");
                  }}
                  onChange={(e) => {
                    setCategoryName(e.target.value);
                    setCategoryFilter(e.target.value);
                    setCategoryOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setCategoryOpen(false);
                    }
                  }}
                  placeholder="เลือกหรือพิมพ์ชื่อหมวดหมู่"
                  className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] pl-3.5 pr-10 text-[15px] text-[#233B50] transition-colors focus:border-[#456985] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="เปิดรายการหมวดหมู่"
                  onClick={() => {
                    setCategoryFilter("");
                    setCategoryOpen((prev) => !prev);
                  }}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-[6px] text-[#6A7D8E] hover:bg-[#EDF3F7] hover:text-[#456985]"
                >
                  <ChevronDown
                    className={`h-4 w-4 transition-transform duration-150 ${
                      categoryOpen ? "rotate-180 text-[#456985]" : ""
                    }`}
                  />
                </button>
              </div>

              {categoryOpen && (
                <div
                  id="category-listbox"
                  role="listbox"
                  className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-52 overflow-y-auto rounded-[10px] border border-[#E2E9EF] bg-white p-1.5 shadow-lg"
                >
                  {filteredCategories.map((cat) => {
                    const isSelected =
                      cat.name.toLowerCase() === trimmedInput.toLowerCase();
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setCategoryName(cat.name);
                          setCategoryFilter("");
                          setCategoryOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-[7px] px-3 py-2 text-left text-[14px] transition-colors ${
                          isSelected
                            ? "bg-[#EDF3F7] font-medium text-[#456985]"
                            : "text-[#233B50] hover:bg-[#F4F7FA]"
                        }`}
                      >
                        <span>{cat.name}</span>
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0 text-[#456985]" />
                        )}
                      </button>
                    );
                  })}

                  {trimmedInput && !hasExactCategory && (
                    <button
                      type="button"
                      onClick={() => {
                        setCategoryName(trimmedInput);
                        setCategoryFilter("");
                        setCategoryOpen(false);
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-[7px] border border-dashed border-[#456985]/30 bg-[#F5F8FA] px-3 py-2 text-left text-[13px] font-medium text-[#456985] hover:bg-[#EDF3F7]"
                    >
                      <Plus className="h-4 w-4 shrink-0" />
                      <span>สร้างหมวดหมู่ใหม่ &ldquo;{trimmedInput}&rdquo;</span>
                    </button>
                  )}

                  {filteredCategories.length === 0 && !trimmedInput && (
                    <div className="px-3 py-2 text-[13px] text-[#738494]">
                      พิมพ์ชื่อหมวดหมู่ใหม่ได้เลย
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="product-location"
                className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
              >
                ตำแหน่งจัดเก็บ
              </label>
              <input
                id="product-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="เช่น ชั้น A-01, ตู้ B-01"
                className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[15px] text-[#233B50]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {!isEdit && (
              <div>
                <label
                  htmlFor="product-quantity"
                  className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
                >
                  จำนวนคงเหลือตั้งต้น
                </label>
                <input
                  id="product-quantity"
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="font-inter h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[15px] tabular-nums text-[#233B50]"
                />
              </div>
            )}

            <div className={isEdit ? "sm:col-span-2" : ""}>
              <label
                htmlFor="product-min-stock"
                className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
              >
                จุดสั่งซื้อขั้นต่ำ
              </label>
              <input
                id="product-min-stock"
                type="number"
                min={0}
                step={1}
                required
                value={minStockLevel}
                onChange={(e) => setMinStockLevel(e.target.value)}
                className="font-inter h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[15px] tabular-nums text-[#233B50]"
              />
            </div>
          </div>

          {!isEdit && (
            <div>
              <label
                htmlFor="product-actor"
                className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
              >
                ผู้ทำรายการ / ผู้เบิก-รับเข้า (ไม่บังคับ)
              </label>
              <input
                id="product-actor"
                type="text"
                value={performedBy}
                onChange={(e) => setPerformedBy(e.target.value)}
                placeholder="เช่น ช่างเอก / แผนกบัญชี"
                className="h-11 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[15px] text-[#233B50]"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#E2E9EF] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-[8px] border border-[#E2E9EF] bg-white px-5 text-[15px] font-medium text-[#233B50] hover:bg-[#F8FAFC]"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-11 rounded-[8px] bg-[#456985] px-5 text-[15px] font-medium text-white hover:bg-[#385872] disabled:opacity-60"
            >
              {saving
                ? "กำลังบันทึก..."
                : isEdit
                  ? "บันทึกการแก้ไข"
                  : "เพิ่มสินค้า"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
