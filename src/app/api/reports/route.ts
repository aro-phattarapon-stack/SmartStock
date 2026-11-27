import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStockStatus } from "@/lib/stock";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const days = Math.min(90, Math.max(7, Number(searchParams.get("days") ?? "14") || 14));

    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [products, transactions, categories] = await Promise.all([
      prisma.product.findMany({ include: { category: true } }),
      prisma.stockTransaction.findMany({
        where: { createdAt: { gte: since } },
        include: { product: { include: { category: true } } },
        orderBy: { createdAt: "asc" },
      }),
      prisma.category.findMany({ include: { products: true } }),
    ]);

    const alertProducts = products
      .map((p) => ({
        ...p,
        status: getStockStatus(p.quantity, p.minStockLevel),
      }))
      .filter((p) => p.status.key !== "NORMAL")
      .sort((a, b) => a.quantity - b.quantity);

    const totalIn = transactions
      .filter((t) => t.quantityChange > 0)
      .reduce((sum, t) => sum + t.quantityChange, 0);
    const totalOut = transactions
      .filter((t) => t.quantityChange < 0)
      .reduce((sum, t) => sum + Math.abs(t.quantityChange), 0);

    const categoryBreakdown = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      productCount: cat.products.length,
      totalQuantity: cat.products.reduce((sum, p) => sum + p.quantity, 0),
    }));

    // Daily movement summary
    const dailyMap = new Map<string, { date: string; inQty: number; outQty: number }>();
    for (const tx of transactions) {
      const dateKey = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Bangkok",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(tx.createdAt);

      const entry = dailyMap.get(dateKey) ?? { date: dateKey, inQty: 0, outQty: 0 };
      if (tx.quantityChange > 0) entry.inQty += tx.quantityChange;
      else entry.outQty += Math.abs(tx.quantityChange);
      dailyMap.set(dateKey, entry);
    }

    return NextResponse.json({
      summary: {
        days,
        totalIn,
        totalOut,
        transactionCount: transactions.length,
        alertCount: alertProducts.length,
      },
      alertProducts,
      categoryBreakdown,
      dailyMovements: Array.from(dailyMap.values()),
    });
  } catch (error) {
    console.error("GET /api/reports error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถสร้างรายงานได้" },
      { status: 500 }
    );
  }
}
