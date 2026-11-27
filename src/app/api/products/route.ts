import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createProductSchema } from "@/lib/validations";
import { getStockStatus } from "@/lib/stock";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const categoryId = searchParams.get("categoryId") ?? "ALL";
    const status = searchParams.get("status") ?? "ALL";
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number(searchParams.get("pageSize") ?? "7") || 7)
    );
    const focusId = (searchParams.get("focusId") ?? "").trim();
    const sortBy = searchParams.get("sortBy") ?? "sku";
    const sortDir = searchParams.get("sortDir") === "desc" ? "desc" : "asc";

    const allProducts = await prisma.product.findMany({
      include: { category: true },
      orderBy: { sku: "asc" },
    });

    const enriched = allProducts.map((p) => ({
      ...p,
      status: getStockStatus(p.quantity, p.minStockLevel),
    }));

    const counts = {
      all: enriched.length,
      normal: enriched.filter((p) => p.status.key === "NORMAL").length,
      low: enriched.filter((p) => p.status.key === "LOW").length,
      out: enriched.filter((p) => p.status.key === "OUT").length,
    };

    const filtered = enriched.filter((p) => {
      if (categoryId !== "ALL" && p.categoryId !== categoryId) return false;
      if (status !== "ALL" && p.status.key !== status) return false;
      if (q) {
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesSku = p.sku.toLowerCase().includes(q);
        const matchesCat = p.category.name.toLowerCase().includes(q);
        const matchesLoc = (p.location ?? "").toLowerCase().includes(q);
        if (!matchesName && !matchesSku && !matchesCat && !matchesLoc)
          return false;
      }
      return true;
    });

    const statusRank: Record<string, number> = {
      OUT: 0,
      LOW: 1,
      NORMAL: 2,
    };
    const dir = sortDir === "desc" ? -1 : 1;

    filtered.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "name") {
        cmp = a.name.localeCompare(b.name, "th");
      } else if (sortBy === "category") {
        cmp = a.category.name.localeCompare(b.category.name, "th");
      } else if (sortBy === "location") {
        cmp = (a.location ?? "").localeCompare(b.location ?? "", "th");
      } else if (sortBy === "quantity") {
        cmp = a.quantity - b.quantity;
      } else if (sortBy === "status") {
        cmp =
          (statusRank[a.status.key] ?? 9) - (statusRank[b.status.key] ?? 9);
      } else {
        cmp = a.sku.localeCompare(b.sku, "th");
      }
      if (cmp !== 0) return cmp * dir;
      return a.sku.localeCompare(b.sku, "th");
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    let targetPage = page;
    if (focusId) {
      const focusIndex = filtered.findIndex((p) => p.id === focusId);
      if (focusIndex !== -1) {
        targetPage = Math.floor(focusIndex / pageSize) + 1;
      }
    }
    const safePage = Math.min(targetPage, totalPages);
    const startIndex = (safePage - 1) * pageSize;
    const items = filtered.slice(startIndex, startIndex + pageSize);

    return NextResponse.json({
      items,
      pagination: {
        page: safePage,
        pageSize,
        total,
        totalPages,
      },
      counts,
    });
  } catch (error) {
    console.error("GET /api/products error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถโหลดรายการสินค้าได้" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "ข้อมูลสินค้าไม่ถูกต้อง",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const {
      sku,
      name,
      categoryName,
      unit,
      quantity,
      minStockLevel,
      location,
      performedBy,
    } = parsed.data;

    const existing = await prisma.product.findUnique({ where: { sku } });
    if (existing) {
      return NextResponse.json(
        { error: `รหัสบาร์โค้ด "${sku}" มีอยู่ในระบบแล้ว` },
        { status: 409 }
      );
    }

    const product = await prisma.$transaction(async (tx) => {
      const category = await tx.category.upsert({
        where: { name: categoryName },
        update: {},
        create: { name: categoryName },
      });

      const created = await tx.product.create({
        data: {
          sku,
          name,
          categoryId: category.id,
          unit,
          quantity,
          minStockLevel,
          location: location || null,
        },
        include: { category: true },
      });

      if (quantity > 0) {
        await tx.stockTransaction.create({
          data: {
            productId: created.id,
            type: "IN",
            quantityChange: quantity,
            balanceBefore: 0,
            balanceAfter: quantity,
            performedBy: performedBy || null,
            note: "เพิ่มสินค้าใหม่เข้าระบบ",
          },
        });
      }

      return created;
    });

    return NextResponse.json(
      {
        product: {
          ...product,
          status: getStockStatus(product.quantity, product.minStockLevel),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/products error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถเพิ่มสินค้าได้" },
      { status: 500 }
    );
  }
}
