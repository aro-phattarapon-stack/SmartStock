"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import type { CategoryItem } from "@/types/inventory";

export default function SettingsPage() {
  const [warehouseName, setWarehouseName] = useState("คลังสินค้าหลัก");
  const [timezone, setTimezone] = useState("Asia/Bangkok");
  const [defaultMinStock, setDefaultMinStock] = useState("10");
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchSettings() {
      const [setRes, catRes] = await Promise.all([
        fetch("/api/settings"),
        fetch("/api/categories"),
      ]);
      if (!active) return;
      if (setRes.ok) {
        const data = await setRes.json();
        if (data.settings) {
          setWarehouseName(data.settings.warehouseName);
          setTimezone(data.settings.timezone);
          setDefaultMinStock(String(data.settings.defaultMinStock));
        }
      }
      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData.categories ?? []);
      }
    }
    void fetchSettings();
    return () => {
      active = false;
    };
  }, [refreshTick]);

  const reloadSettings = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseName,
          timezone,
          defaultMinStock: Number(defaultMinStock),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "บันทึกการตั้งค่าไม่สำเร็จ");
        return;
      }
      setMessage("บันทึกการตั้งค่าคลังสินค้าเรียบร้อยแล้ว");
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;

    setErrorMsg(null);
    setMessage(null);
    const res = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error ?? "เพิ่มหมวดหมู่ไม่สำเร็จ");
      return;
    }
    setNewCategoryName("");
    setMessage(`เพิ่มหมวดหมู่ "${trimmed}" แล้ว`);
    reloadSettings();
  }

  return (
    <AppShell warehouseName={warehouseName}>
      <div>
        <h1 className="text-[28px] sm:text-[30px] font-semibold text-[#233B50]">
          ตั้งค่าระบบคลังสินค้า
        </h1>
        <p className="mt-1 text-[15px] text-[#6A7D8E]">
          กำหนดชื่อคลัง เขตเวลาคำนวณยอดเบิกประจำวัน และหมวดหมู่สินค้า
        </p>
      </div>

      {message && (
        <div className="mt-4 flex items-center gap-2 rounded-[10px] border border-[#39745D]/30 bg-[#EEF6F1] px-4 py-3 text-[14px] text-[#39745D]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mt-4 rounded-[10px] border border-[#AD5656]/30 bg-[#FAEEEE] px-4 py-3 text-[14px] text-[#AD5656]">
          {errorMsg}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-[14px] border border-[#E2E9EF] bg-white p-6">
          <h2 className="text-[20px] font-semibold text-[#233B50]">
            ข้อมูลคลังสินค้าหลัก
          </h2>

          <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="setting-warehouse-name"
                className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
              >
                ชื่อคลังสินค้า
              </label>
              <input
                id="setting-warehouse-name"
                type="text"
                required
                value={warehouseName}
                onChange={(e) => setWarehouseName(e.target.value)}
                className="h-12 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[15px] text-[#233B50]"
              />
            </div>

            <div>
              <label
                htmlFor="setting-timezone"
                className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
              >
                เขตเวลาของคลัง (สำหรับคำนวณ &ldquo;เบิกออกวันนี้&rdquo;)
              </label>
              <select
                id="setting-timezone"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="h-12 w-full rounded-[8px] border border-[#E2E9EF] bg-white px-3.5 text-[15px] text-[#233B50]"
              >
                <option value="Asia/Bangkok">Asia/Bangkok (GMT+7)</option>
                <option value="UTC">UTC</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="setting-default-min"
                className="mb-1.5 block text-[14px] font-medium text-[#233B50]"
              >
                จุดแจ้งเตือนใกล้หมดเริ่มต้นสำหรับสินค้าใหม่
              </label>
              <input
                id="setting-default-min"
                type="number"
                min={0}
                step={1}
                required
                value={defaultMinStock}
                onChange={(e) => setDefaultMinStock(e.target.value)}
                className="font-inter h-12 w-full rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[15px] tabular-nums text-[#233B50]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="h-12 rounded-[8px] bg-[#456985] px-6 text-[15px] font-medium text-white hover:bg-[#385872] disabled:opacity-60"
            >
              {saving ? "กำลังบันทึก..." : "บันทึกการตั้งค่า"}
            </button>
          </form>
        </section>

        <section className="rounded-[14px] border border-[#E2E9EF] bg-white p-6">
          <h2 className="text-[20px] font-semibold text-[#233B50]">
            จัดการหมวดหมู่สินค้า
          </h2>

          <form onSubmit={handleAddCategory} className="mt-5 flex gap-2.5">
            <label htmlFor="new-category-name" className="sr-only">
              ชื่อหมวดหมู่ใหม่
            </label>
            <input
              id="new-category-name"
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="เพิ่มชื่อหมวดหมู่ใหม่..."
              className="h-12 flex-1 rounded-[8px] border border-[#E2E9EF] bg-[#F8FAFC] px-3.5 text-[15px] text-[#233B50]"
            />
            <button
              type="submit"
              className="inline-flex h-12 items-center gap-1.5 rounded-[8px] bg-[#EDF3F7] px-4 text-[15px] font-medium text-[#456985] hover:bg-[#dfe9f0]"
            >
              <Plus className="h-4 w-4" />
              <span>เพิ่ม</span>
            </button>
          </form>

          <div className="mt-5 space-y-2.5">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-[10px] border border-[#E2E9EF] bg-[#F8FAFC] px-4 py-3"
              >
                <span className="text-[15px] font-medium text-[#233B50]">
                  {cat.name}
                </span>
                <span className="font-inter text-[13px] text-[#6A7D8E]">
                  {cat._count?.products ?? 0} สินค้า
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
