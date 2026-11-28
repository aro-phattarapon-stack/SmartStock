import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { settingsSchema } from "@/lib/validations";

export async function GET() {
  try {
    let settings = await prisma.warehouseSetting.findUnique({
      where: { id: "default" },
    });
    if (!settings) {
      settings = await prisma.warehouseSetting.create({
        data: {
          id: "default",
          warehouseName: "คลังสินค้าหลัก",
          timezone: "Asia/Bangkok",
          defaultMinStock: 10,
        },
      });
    }
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถโหลดการตั้งค่าได้" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "ข้อมูลตั้งค่าไม่ถูกต้อง" },
        { status: 400 }
      );
    }

    const settings = await prisma.warehouseSetting.upsert({
      where: { id: "default" },
      update: parsed.data,
      create: {
        id: "default",
        ...parsed.data,
      },
    });

    return NextResponse.json({ settings });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถบันทึกการตั้งค่าได้" },
      { status: 500 }
    );
  }
}
