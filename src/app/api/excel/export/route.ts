import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "@/lib/prisma";
import {
  formatDateTime24,
  getStockStatus,
  TRANSACTION_TYPE_META,
  TransactionType,
} from "@/lib/stock";

function styleHeaderRow(row: ExcelJS.Row, argb = "FF456985") {
  row.height = 28;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
  });
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const target = searchParams.get("target") ?? "products"; // products | transactions | both
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const categoryId = searchParams.get("categoryId") ?? "ALL";
    const status = searchParams.get("status") ?? "ALL";
    const txType = searchParams.get("type") ?? "ALL";
    const from = searchParams.get("from");
    const to = searchParams.get("to");

    const setting = await prisma.warehouseSetting.findUnique({
      where: { id: "default" },
    });
    const timezone = setting?.timezone ?? "Asia/Bangkok";

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "SmartStock";
    workbook.created = new Date();

    if (target === "products" || target === "both") {
      const products = await prisma.product.findMany({
        include: { category: true },
        orderBy: { sku: "asc" },
      });

      const filteredProducts = products
        .map((p) => ({
          ...p,
          status: getStockStatus(p.quantity, p.minStockLevel),
        }))
        .filter((p) => {
          if (categoryId !== "ALL" && p.categoryId !== categoryId) return false;
          if (status !== "ALL" && p.status.key !== status) return false;
          if (q) {
            const match =
              p.name.toLowerCase().includes(q) ||
              p.sku.toLowerCase().includes(q) ||
              p.category.name.toLowerCase().includes(q) ||
              (p.location ?? "").toLowerCase().includes(q);
            if (!match) return false;
          }
          return true;
        });

      const sheet = workbook.addWorksheet("ข้อมูลสินค้าปัจจุบัน");
      sheet.columns = [
        { header: "รหัสบาร์โค้ด", key: "sku", width: 18 },
        { header: "ชื่อสินค้า", key: "name", width: 34 },
        { header: "หมวดหมู่", key: "category", width: 22 },
        { header: "จำนวนคงเหลือ", key: "quantity", width: 16 },
        { header: "หน่วยนับ", key: "unit", width: 12 },
        { header: "จุดสั่งซื้อขั้นต่ำ", key: "minStockLevel", width: 18 },
        { header: "ตำแหน่งจัดเก็บ", key: "location", width: 18 },
        { header: "สถานะ", key: "status", width: 14 },
        { header: "อัปเดตล่าสุด", key: "updatedAt", width: 22 },
      ];
      styleHeaderRow(sheet.getRow(1), "FF456985");

      for (const p of filteredProducts) {
        sheet.addRow({
          sku: p.sku,
          name: p.name,
          category: p.category.name,
          quantity: p.quantity,
          unit: p.unit,
          minStockLevel: p.minStockLevel,
          location: p.location ?? "",
          status: p.status.label,
          updatedAt: formatDateTime24(p.updatedAt, timezone),
        });
      }
    }

    if (target === "transactions" || target === "both") {
      const where: Record<string, unknown> = {};
      if (txType !== "ALL") {
        where.type = txType;
      }
      if (from || to) {
        const createdAt: Record<string, Date> = {};
        if (from) createdAt.gte = new Date(`${from}T00:00:00.000Z`);
        if (to) createdAt.lte = new Date(`${to}T23:59:59.999Z`);
        where.createdAt = createdAt;
      }

      const transactions = await prisma.stockTransaction.findMany({
        where,
        include: {
          product: { include: { category: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      const filteredTx = q
        ? transactions.filter(
            (tx) =>
              tx.product.name.toLowerCase().includes(q) ||
              tx.product.sku.toLowerCase().includes(q) ||
              (tx.performedBy ?? "").toLowerCase().includes(q) ||
              (tx.note ?? "").toLowerCase().includes(q)
          )
        : transactions;

      const sheet = workbook.addWorksheet("ประวัติรายการเข้า-ออก");
      sheet.columns = [
        { header: "วัน-เวลา", key: "createdAt", width: 22 },
        { header: "รหัสบาร์โค้ด", key: "sku", width: 18 },
        { header: "ชื่อสินค้า", key: "name", width: 32 },
        { header: "ประเภท", key: "type", width: 14 },
        { header: "จำนวนเปลี่ยนแปลง", key: "quantityChange", width: 18 },
        { header: "ยอดก่อนทำรายการ", key: "balanceBefore", width: 18 },
        { header: "ยอดคงเหลือหลังทำรายการ", key: "balanceAfter", width: 22 },
        { header: "หน่วยนับ", key: "unit", width: 12 },
        { header: "ตำแหน่งจัดเก็บ", key: "location", width: 16 },
        { header: "ผู้เบิก / ผู้ทำรายการ", key: "performedBy", width: 24 },
        { header: "เลขที่อ้างอิง", key: "referenceNo", width: 18 },
        { header: "หมายเหตุ", key: "note", width: 30 },
      ];
      styleHeaderRow(sheet.getRow(1), "FF243E56");

      for (const tx of filteredTx) {
        const meta =
          TRANSACTION_TYPE_META[tx.type as TransactionType] ??
          TRANSACTION_TYPE_META.ADJUST;
        sheet.addRow({
          createdAt: formatDateTime24(tx.createdAt, timezone),
          sku: tx.product.sku,
          name: tx.product.name,
          type: meta.label,
          quantityChange: tx.quantityChange,
          balanceBefore: tx.balanceBefore,
          balanceAfter: tx.balanceAfter,
          unit: tx.product.unit,
          location: tx.product.location ?? "-",
          performedBy: tx.performedBy ?? "-",
          referenceNo: tx.referenceNo ?? "-",
          note: tx.note ?? "-",
        });
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename =
      target === "transactions"
        ? `SmartStock_Transactions_${dateStamp}.xlsx`
        : target === "both"
          ? `SmartStock_Full_Report_${dateStamp}.xlsx`
          : `SmartStock_Inventory_${dateStamp}.xlsx`;

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("GET /api/excel/export error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถส่งออกไฟล์ .xlsx ได้" },
      { status: 500 }
    );
  }
}
