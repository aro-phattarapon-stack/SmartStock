import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import { createProductSchema } from "@/lib/validations";

interface ParsedRowPreview {
  rowNumber: number;
  sku: string;
  name: string;
  categoryName: string;
  quantity: number;
  unit: string;
  minStockLevel: number;
  location: string;
  action: "CREATE" | "UPDATE";
  previousQuantity: number | null;
  errors: string[];
}

function getCellText(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "object") {
    if ("text" in value && typeof value.text === "string") return value.text.trim();
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((r) => r.text).join("").trim();
    }
    if ("result" in value && value.result !== undefined) {
      return String(value.result).trim();
    }
  }
  return String(value).trim();
}

function normalizeHeader(header: string): string {
  return header.replace(/\s+/g, "").toLowerCase();
}

function mapHeaderToField(header: string): string | null {
  const h = normalizeHeader(header);
  if (
    h.includes("รหัสบาร์โค้ด") ||
    h.includes("บาร์โค้ด") ||
    h.includes("รหัสสินค้า") ||
    h === "sku" ||
    h.includes("(sku)") ||
    h === "barcode" ||
    h === "code"
  ) {
    return "sku";
  }
  if (h.includes("ชื่อสินค้า") || h === "name" || h === "productname") {
    return "name";
  }
  if (h.includes("หมวดหมู่") || h === "category" || h === "categoryname") {
    return "categoryName";
  }
  if (
    h.includes("จำนวนคงเหลือ") ||
    h === "จำนวน" ||
    h === "quantity" ||
    h === "qty"
  ) {
    return "quantity";
  }
  if (h === "หน่วยนับ" || h === "หน่วย" || h === "unit") {
    return "unit";
  }
  if (
    h.includes("จุดสั่งซื้อขั้นต่ำ") ||
    h.includes("จุดแจ้งเตือน") ||
    h.includes("ขั้นต่ำ") ||
    h === "minstocklevel" ||
    h === "minstock"
  ) {
    return "minStockLevel";
  }
  if (
    h.includes("ตำแหน่งจัดเก็บ") ||
    h.includes("ตำแหน่ง") ||
    h.includes("ที่เก็บ") ||
    h === "location" ||
    h === "shelf"
  ) {
    return "location";
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const mode = (formData.get("mode") as string) || "preview";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "กรุณาเลือกไฟล์ .xlsx ที่ต้องการนำเข้า" },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      return NextResponse.json(
        { error: "รองรับเฉพาะไฟล์นามสกุล .xlsx เท่านั้น" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      return NextResponse.json(
        { error: "ไม่พบข้อมูลชีตในไฟล์ .xlsx" },
        { status: 400 }
      );
    }

    const headerRow = worksheet.getRow(1);
    const colFieldMap = new Map<number, string>();

    headerRow.eachCell((cell, colNumber) => {
      const mapped = mapHeaderToField(getCellText(cell.value));
      if (mapped) {
        colFieldMap.set(colNumber, mapped);
      }
    });

    const requiredFields = [
      "sku",
      "name",
      "categoryName",
      "quantity",
      "unit",
      "minStockLevel",
    ];
    const presentFields = new Set(colFieldMap.values());
    const missingFields = requiredFields.filter((f) => !presentFields.has(f));

    if (missingFields.length > 0) {
      return NextResponse.json(
        {
          error:
            "หัวคอลัมน์ไม่ครบถ้วน กรุณาใช้คอลัมน์: รหัสบาร์โค้ด, ชื่อสินค้า, หมวดหมู่, จำนวนคงเหลือ, หน่วยนับ, จุดสั่งซื้อขั้นต่ำ, ตำแหน่งจัดเก็บ",
        },
        { status: 400 }
      );
    }

    const existingProducts = await prisma.product.findMany({
      select: { id: true, sku: true, quantity: true },
    });
    const existingBySku = new Map(
      existingProducts.map((p) => [p.sku.toLowerCase(), p])
    );

    const seenSkus = new Set<string>();
    const rows: ParsedRowPreview[] = [];

    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const raw: Record<string, string> = {};
      let hasAnyValue = false;
      colFieldMap.forEach((field, colIndex) => {
        const text = getCellText(row.getCell(colIndex).value);
        if (text !== "") hasAnyValue = true;
        raw[field] = text;
      });

      if (!hasAnyValue) return;

      const rowErrors: string[] = [];
      const parsed = createProductSchema.safeParse({
        sku: raw.sku ?? "",
        name: raw.name ?? "",
        categoryName: raw.categoryName ?? "",
        unit: raw.unit ?? "",
        quantity: raw.quantity === "" ? NaN : raw.quantity,
        minStockLevel: raw.minStockLevel === "" ? 10 : raw.minStockLevel,
        location: raw.location ?? "",
      });

      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          rowErrors.push(issue.message);
        }
      }

      const skuKey = (raw.sku ?? "").trim().toLowerCase();
      if (skuKey) {
        if (seenSkus.has(skuKey)) {
          rowErrors.push(`รหัสบาร์โค้ด "${raw.sku}" ซ้ำกันภายในไฟล์`);
        }
        seenSkus.add(skuKey);
      }

      const existing = skuKey ? existingBySku.get(skuKey) : undefined;

      rows.push({
        rowNumber,
        sku: (raw.sku ?? "").trim(),
        name: (raw.name ?? "").trim(),
        categoryName: (raw.categoryName ?? "").trim(),
        quantity: parsed.success ? parsed.data.quantity : Number(raw.quantity) || 0,
        unit: (raw.unit ?? "").trim(),
        minStockLevel: parsed.success
          ? parsed.data.minStockLevel
          : Number(raw.minStockLevel) || 0,
        location: (raw.location ?? "").trim(),
        action: existing ? "UPDATE" : "CREATE",
        previousQuantity: existing ? existing.quantity : null,
        errors: rowErrors,
      });
    });

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "ไม่พบแถวข้อมูลสินค้าในไฟล์" },
        { status: 400 }
      );
    }

    const validRows = rows.filter((r) => r.errors.length === 0);
    const invalidRows = rows.filter((r) => r.errors.length > 0);

    if (mode === "preview") {
      return NextResponse.json({
        summary: {
          totalRows: rows.length,
          validCount: validRows.length,
          errorCount: invalidRows.length,
          createCount: validRows.filter((r) => r.action === "CREATE").length,
          updateCount: validRows.filter((r) => r.action === "UPDATE").length,
        },
        rows,
      });
    }

    if (invalidRows.length > 0) {
      return NextResponse.json(
        {
          error: `พบข้อผิดพลาด ${invalidRows.length} แถว กรุณาแก้ไขไฟล์ก่อนยืนยันการนำเข้า`,
          summary: {
            totalRows: rows.length,
            validCount: validRows.length,
            errorCount: invalidRows.length,
            createCount: validRows.filter((r) => r.action === "CREATE").length,
            updateCount: validRows.filter((r) => r.action === "UPDATE").length,
          },
          rows,
        },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      let createdCount = 0;
      let updatedCount = 0;

      for (const row of validRows) {
        const category = await tx.category.upsert({
          where: { name: row.categoryName },
          update: {},
          create: { name: row.categoryName },
        });

        const existing = await tx.product.findUnique({
          where: { sku: row.sku },
        });

        if (!existing) {
          const created = await tx.product.create({
            data: {
              sku: row.sku,
              name: row.name,
              categoryId: category.id,
              unit: row.unit,
              quantity: row.quantity,
              minStockLevel: row.minStockLevel,
              location: row.location || null,
            },
          });

          if (row.quantity > 0) {
            await tx.stockTransaction.create({
              data: {
                productId: created.id,
                type: "IMPORT",
                quantityChange: row.quantity,
                balanceBefore: 0,
                balanceAfter: row.quantity,
                note: `นำเข้าสินค้าใหม่จากไฟล์ ${file.name}`,
                referenceNo: file.name,
              },
            });
          }
          createdCount += 1;
        } else {
          const updated = await tx.product.update({
            where: { id: existing.id },
            data: {
              name: row.name,
              categoryId: category.id,
              unit: row.unit,
              quantity: row.quantity,
              minStockLevel: row.minStockLevel,
              ...(row.location ? { location: row.location } : {}),
            },
          });

          const diff = row.quantity - existing.quantity;
          if (diff !== 0) {
            await tx.stockTransaction.create({
              data: {
                productId: updated.id,
                type: "IMPORT",
                quantityChange: diff,
                balanceBefore: existing.quantity,
                balanceAfter: row.quantity,
                note: `อัปเดตยอดสต็อกจากไฟล์ ${file.name}`,
                referenceNo: file.name,
              },
            });
          }
          updatedCount += 1;
        }
      }

      return { createdCount, updatedCount };
    });

    return NextResponse.json({
      success: true,
      ...result,
      totalImported: result.createdCount + result.updatedCount,
    });
  } catch (error) {
    console.error("POST /api/excel/import error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถประมวลผลไฟล์ .xlsx ได้" },
      { status: 500 }
    );
  }
}
