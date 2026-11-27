import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { categorySchema } from "@/lib/validations";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถโหลดหมวดหมู่สินค้าได้" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = categorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "ชื่อหมวดหมู่ไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const existing = await prisma.category.findUnique({
      where: { name: parsed.data.name },
    });
    if (existing) {
      return NextResponse.json(
        { error: "หมวดหมู่นี้มีอยู่ในระบบแล้ว" },
        { status: 409 }
      );
    }

    const category = await prisma.category.create({
      data: { name: parsed.data.name },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("POST /api/categories error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถสร้างหมวดหมู่ได้" },
      { status: 500 }
    );
  }
}
