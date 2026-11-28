import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStartOfTodayInTimezone, getStockStatus } from "@/lib/stock";

export async function GET() {
  try {
    let setting = await prisma.warehouseSetting.findUnique({
      where: { id: "default" },
    });
    if (!setting) {
      setting = await prisma.warehouseSetting.create({
        data: {
          id: "default",
          warehouseName: "คลังสินค้าหลัก",
          timezone: "Asia/Bangkok",
          defaultMinStock: 10,
        },
      });
    }

    const products = await prisma.product.findMany({
      select: {
        id: true,
        quantity: true,
        minStockLevel: true,
        updatedAt: true,
      },
    });

    let totalQuantity = 0;
    let normalCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let lastUpdatedAt: Date | null = null;

    for (const p of products) {
      totalQuantity += p.quantity;
      const status = getStockStatus(p.quantity, p.minStockLevel);
      if (status.key === "OUT") outOfStockCount += 1;
      else if (status.key === "LOW") lowStockCount += 1;
      else normalCount += 1;

      if (!lastUpdatedAt || p.updatedAt > lastUpdatedAt) {
        lastUpdatedAt = p.updatedAt;
      }
    }

    const startOfToday = getStartOfTodayInTimezone(setting.timezone);
    const todayOutTransactions = await prisma.stockTransaction.findMany({
      where: {
        type: "OUT",
        createdAt: { gte: startOfToday },
      },
      select: {
        quantityChange: true,
        createdAt: true,
      },
    });

    const issuedTodayQty = todayOutTransactions.reduce(
      (sum, tx) => sum + Math.abs(tx.quantityChange),
      0
    );

    const latestTx = await prisma.stockTransaction.findFirst({
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    });

    if (latestTx && (!lastUpdatedAt || latestTx.createdAt > lastUpdatedAt)) {
      lastUpdatedAt = latestTx.createdAt;
    }

    return NextResponse.json({
      warehouse: setting,
      kpis: {
        totalProducts: products.length,
        totalQuantity,
        normalCount,
        lowStockCount,
        outOfStockCount,
        alertTotalCount: lowStockCount + outOfStockCount,
        issuedTodayQty,
        issuedTodayCount: todayOutTransactions.length,
        lastUpdatedAt: (lastUpdatedAt ?? new Date()).toISOString(),
      },
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถโหลดข้อมูลสรุปคลังสินค้าได้" },
      { status: 500 }
    );
  }
}
