import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stockTransactionSchema } from "@/lib/validations";
import { getStockStatus } from "@/lib/stock";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") ?? "ALL";
    const q = (searchParams.get("q") ?? "").trim().toLowerCase();
    const from = searchParams.get("from");
    const to = searchParams.get("to");
    const productId = searchParams.get("productId");
    const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number(searchParams.get("pageSize") ?? "15") || 15)
    );

    const where: Record<string, unknown> = {};
    if (type !== "ALL") {
      where.type = type;
    }
    if (productId) {
      where.productId = productId;
    }
    if (from || to) {
      const createdAt: Record<string, Date> = {};
      if (from) createdAt.gte = new Date(`${from}T00:00:00.000Z`);
      if (to) createdAt.lte = new Date(`${to}T23:59:59.999Z`);
      where.createdAt = createdAt;
    }

    const allTransactions = await prisma.stockTransaction.findMany({
      where,
      include: {
        product: {
          include: { category: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const filtered = q
      ? allTransactions.filter(
          (tx) =>
            tx.product.name.toLowerCase().includes(q) ||
            tx.product.sku.toLowerCase().includes(q) ||
            (tx.performedBy ?? "").toLowerCase().includes(q) ||
            (tx.note ?? "").toLowerCase().includes(q) ||
            (tx.referenceNo ?? "").toLowerCase().includes(q)
        )
      : allTransactions;

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const items = filtered.slice(
      (safePage - 1) * pageSize,
      safePage * pageSize
    );

    return NextResponse.json({
      items,
      pagination: {
        page: safePage,
        pageSize,
        total,
        totalPages,
      },
    });
  } catch (error) {
    console.error("GET /api/transactions error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถโหลดประวัติรายการได้" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = stockTransactionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลรายการไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const { productId, sku, type, quantity, performedBy, note, referenceNo } =
      parsed.data;

    if (!productId && !sku) {
      return NextResponse.json(
        { error: "กรุณาระบุสินค้าหรือรหัสสินค้า" },
        { status: 400 }
      );
    }

    if ((type === "IN" || type === "OUT") && quantity <= 0) {
      return NextResponse.json(
        { error: "จำนวนต้องมากกว่า 0" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const product = productId
        ? await tx.product.findUnique({ where: { id: productId } })
        : await tx.product.findUnique({ where: { sku: sku! } });

      if (!product) {
        return { error: "ไม่พบสินค้าที่ต้องการทำรายการ", status: 404 as const };
      }

      const balanceBefore = product.quantity;
      let balanceAfter = balanceBefore;
      let quantityChange = 0;

      if (type === "IN") {
        quantityChange = quantity;
        balanceAfter = balanceBefore + quantity;
      } else if (type === "OUT") {
        if (quantity > balanceBefore) {
          return {
            error: `เบิกสินค้าเกินจำนวนคงเหลือ (คงเหลือ ${balanceBefore} ${product.unit})`,
            status: 400 as const,
          };
        }
        quantityChange = -quantity;
        balanceAfter = balanceBefore - quantity;
      } else if (type === "ADJUST") {
        balanceAfter = quantity;
        quantityChange = balanceAfter - balanceBefore;
        if (quantityChange === 0) {
          return {
            error: "จำนวนใหม่เท่ากับยอดคงเหลือเดิม",
            status: 400 as const,
          };
        }
      }

      const updatedProduct = await tx.product.update({
        where: { id: product.id },
        data: { quantity: balanceAfter },
        include: { category: true },
      });

      const transaction = await tx.stockTransaction.create({
        data: {
          productId: product.id,
          type,
          quantityChange,
          balanceBefore,
          balanceAfter,
          performedBy: performedBy || null,
          note: note || null,
          referenceNo: referenceNo || null,
        },
        include: {
          product: { include: { category: true } },
        },
      });

      return {
        product: {
          ...updatedProduct,
          status: getStockStatus(
            updatedProduct.quantity,
            updatedProduct.minStockLevel
          ),
        },
        transaction,
      };
    });

    if ("error" in result) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status }
      );
    }

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("POST /api/transactions error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถบันทึกรายการสต็อกได้" },
      { status: 500 }
    );
  }
}
