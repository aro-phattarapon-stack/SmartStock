import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStockStatus } from "@/lib/stock";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = (searchParams.get("code") ?? "").trim();

    if (!code) {
      return NextResponse.json(
        { error: "กรุณาระบุรหัสสินค้าเพื่อค้นหา" },
        { status: 400 }
      );
    }

    const allProducts = await prisma.product.findMany({
      include: { category: true },
    });

    const normalized = code.toLowerCase();
    const exactMatch = allProducts.find(
      (p) => p.sku.toLowerCase() === normalized
    );

    if (exactMatch) {
      return NextResponse.json({
        product: {
          ...exactMatch,
          status: getStockStatus(exactMatch.quantity, exactMatch.minStockLevel),
        },
        matches: [],
      });
    }

    const partialMatches = allProducts
      .filter(
        (p) =>
          p.sku.toLowerCase().includes(normalized) ||
          p.name.toLowerCase().includes(normalized)
      )
      .slice(0, 8)
      .map((p) => ({
        ...p,
        status: getStockStatus(p.quantity, p.minStockLevel),
      }));

    if (partialMatches.length === 1) {
      return NextResponse.json({
        product: partialMatches[0],
        matches: partialMatches,
      });
    }

    if (partialMatches.length > 1) {
      return NextResponse.json({
        product: null,
        matches: partialMatches,
      });
    }

    return NextResponse.json(
      {
        error: `ไม่พบสินค้าที่มีรหัส "${code}"`,
        product: null,
        matches: [],
      },
      { status: 404 }
    );
  } catch (error) {
    console.error("GET /api/products/lookup error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถค้นหารหัสสินค้าได้" },
      { status: 500 }
    );
  }
}
