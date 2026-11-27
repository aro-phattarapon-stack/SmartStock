import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateProductSchema } from "@/lib/validations";
import { getStockStatus } from "@/lib/stock";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        transactions: {
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "ไม่พบสินค้า" }, { status: 404 });
    }

    return NextResponse.json({
      product: {
        ...product,
        status: getStockStatus(product.quantity, product.minStockLevel),
      },
    });
  } catch (error) {
    console.error("GET /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถโหลดข้อมูลสินค้าได้" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบสินค้า" }, { status: 404 });
    }

    const { sku, name, categoryName, unit, minStockLevel, location } =
      parsed.data;

    if (sku && sku !== existing.sku) {
      const dup = await prisma.product.findUnique({ where: { sku } });
      if (dup) {
        return NextResponse.json(
          { error: `รหัสบาร์โค้ด "${sku}" ถูกใช้งานแล้ว` },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      let categoryId = existing.categoryId;
      if (categoryName) {
        const cat = await tx.category.upsert({
          where: { name: categoryName },
          update: {},
          create: { name: categoryName },
        });
        categoryId = cat.id;
      }

      return tx.product.update({
        where: { id },
        data: {
          ...(sku !== undefined ? { sku } : {}),
          ...(name !== undefined ? { name } : {}),
          ...(unit !== undefined ? { unit } : {}),
          ...(minStockLevel !== undefined ? { minStockLevel } : {}),
          ...(location !== undefined ? { location: location || null } : {}),
          categoryId,
        },
        include: { category: true },
      });
    });

    return NextResponse.json({
      product: {
        ...updated,
        status: getStockStatus(updated.quantity, updated.minStockLevel),
      },
    });
  } catch (error) {
    console.error("PATCH /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถอัปเดตสินค้าได้" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "ไม่พบสินค้า" }, { status: 404 });
    }

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถลบสินค้าได้" },
      { status: 500 }
    );
  }
}
