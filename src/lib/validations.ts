import { z } from "zod";

export const createProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(1, "กรุณาระบุรหัสบาร์โค้ด")
    .max(64, "รหัสบาร์โค้ดต้องไม่เกิน 64 ตัวอักษร"),
  name: z
    .string()
    .trim()
    .min(1, "กรุณาระบุชื่อสินค้า")
    .max(200, "ชื่อสินค้าต้องไม่เกิน 200 ตัวอักษร"),
  categoryName: z.string().trim().min(1, "กรุณาเลือกหรือระบุหมวดหมู่"),
  unit: z.string().trim().min(1, "กรุณาระบุหน่วยนับ").max(32),
  quantity: z.coerce
    .number()
    .int("จำนวนต้องเป็นจำนวนเต็ม")
    .min(0, "จำนวนคงเหลือต้องไม่ติดลบ"),
  minStockLevel: z.coerce
    .number()
    .int("จุดสั่งซื้อขั้นต่ำต้องเป็นจำนวนเต็ม")
    .min(0, "จุดสั่งซื้อขั้นต่ำต้องไม่ติดลบ"),
  location: z
    .string()
    .trim()
    .max(100, "ตำแหน่งจัดเก็บต้องไม่เกิน 100 ตัวอักษร")
    .optional()
    .nullable(),
  performedBy: z
    .string()
    .trim()
    .max(100, "ชื่อผู้ทำรายการต้องไม่เกิน 100 ตัวอักษร")
    .optional()
    .nullable(),
});

export const updateProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .min(1, "กรุณาระบุรหัสบาร์โค้ด")
    .max(64, "รหัสบาร์โค้ดต้องไม่เกิน 64 ตัวอักษร")
    .optional(),
  name: z
    .string()
    .trim()
    .min(1, "กรุณาระบุชื่อสินค้า")
    .max(200, "ชื่อสินค้าต้องไม่เกิน 200 ตัวอักษร")
    .optional(),
  categoryName: z.string().trim().min(1, "กรุณาเลือกหรือระบุหมวดหมู่").optional(),
  unit: z.string().trim().min(1, "กรุณาระบุหน่วยนับ").max(32).optional(),
  minStockLevel: z.coerce
    .number()
    .int("จุดสั่งซื้อขั้นต่ำต้องเป็นจำนวนเต็ม")
    .min(0, "จุดสั่งซื้อขั้นต่ำต้องไม่ติดลบ")
    .optional(),
  location: z
    .string()
    .trim()
    .max(100, "ตำแหน่งจัดเก็บต้องไม่เกิน 100 ตัวอักษร")
    .optional()
    .nullable(),
  performedBy: z
    .string()
    .trim()
    .max(100, "ชื่อผู้ทำรายการต้องไม่เกิน 100 ตัวอักษร")
    .optional()
    .nullable(),
});

export const stockTransactionSchema = z.object({
  productId: z.string().trim().min(1, "กรุณาเลือกสินค้า").optional(),
  sku: z.string().trim().min(1, "กรุณาระบุรหัสบาร์โค้ด").optional(),
  type: z.enum(["IN", "OUT", "ADJUST"]),
  quantity: z.coerce
    .number()
    .int("จำนวนต้องเป็นจำนวนเต็ม")
    .min(0, "จำนวนต้องไม่ติดลบ"),
  performedBy: z
    .string()
    .trim()
    .max(100, "ชื่อผู้เบิก/ผู้ทำรายการต้องไม่เกิน 100 ตัวอักษร")
    .optional()
    .nullable(),
  note: z.string().trim().max(300, "หมายเหตุต้องไม่เกิน 300 ตัวอักษร").optional(),
  referenceNo: z.string().trim().max(64).optional(),
});

export const settingsSchema = z.object({
  warehouseName: z.string().trim().min(1, "กรุณาระบุชื่อคลังสินค้า").max(100),
  timezone: z.string().trim().min(1, "กรุณาระบุเขตเวลา").max(64),
  defaultMinStock: z.coerce
    .number()
    .int("จุดแจ้งเตือนเริ่มต้นต้องเป็นจำนวนเต็ม")
    .min(0, "ต้องไม่ติดลบ"),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "กรุณาระบุชื่อหมวดหมู่").max(80),
});
