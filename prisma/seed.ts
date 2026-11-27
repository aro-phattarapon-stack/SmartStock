import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Warehouse default settings
  await prisma.warehouseSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      warehouseName: "คลังสินค้าหลัก",
      timezone: "Asia/Bangkok",
      defaultMinStock: 10,
    },
  });

  // Categories
  const categoryNames = [
    "อุปกรณ์สำนักงาน",
    "อุปกรณ์ไอที",
    "เครื่องเขียน",
    "วัสดุสิ้นเปลือง",
    "อุปกรณ์ทั่วไป",
  ];

  const categories: Record<string, string> = {};
  for (const name of categoryNames) {
    const cat = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categories[name] = cat.id;
  }

  // Sample products matching the real 7-column spreadsheet format
  const sampleProducts = [
    {
      sku: "8850001001",
      name: "กระดาษถ่ายเอกสาร A4 80 แกรม",
      category: "อุปกรณ์สำนักงาน",
      quantity: 50,
      unit: "รีม",
      minStockLevel: 10,
      location: "ชั้น A-01",
    },
    {
      sku: "8850001002",
      name: "ปากกาลูกลื่นสีน้ำเงิน 0.5mm",
      category: "อุปกรณ์สำนักงาน",
      quantity: 24,
      unit: "ด้าม",
      minStockLevel: 12,
      location: "ชั้น A-02",
    },
    {
      sku: "8850002001",
      name: "สายชาร์จ USB-C Fast Charge",
      category: "อุปกรณ์ไอที",
      quantity: 15,
      unit: "เส้น",
      minStockLevel: 5,
      location: "ตู้ B-01",
    },
    {
      sku: "8850001003",
      name: "แฟ้มสันกว้าง 3 นิ้ว สีดำ",
      category: "อุปกรณ์สำนักงาน",
      quantity: 32,
      unit: "เล่ม",
      minStockLevel: 10,
      location: "ชั้น A-03",
    },
    {
      sku: "8850002002",
      name: "หมึกพิมพ์ HP 682 สีดำ",
      category: "อุปกรณ์ไอที",
      quantity: 4,
      unit: "ตลับ",
      minStockLevel: 8,
      location: "ตู้ B-02",
    },
    {
      sku: "8850002003",
      name: "เมาส์ไร้สาย Logitech M185",
      category: "อุปกรณ์ไอที",
      quantity: 0,
      unit: "ชิ้น",
      minStockLevel: 5,
      location: "ตู้ B-03",
    },
    {
      sku: "8850003001",
      name: "กระดาษโน้ตโพสต์อิท 3×3 นิ้ว",
      category: "เครื่องเขียน",
      quantity: 40,
      unit: "แพ็ก",
      minStockLevel: 10,
      location: "ชั้น C-01",
    },
    {
      sku: "8850003002",
      name: "ปากกาเคมี 2 หัว สีดำ",
      category: "เครื่องเขียน",
      quantity: 9,
      unit: "ด้าม",
      minStockLevel: 12,
      location: "ชั้น C-02",
    },
    {
      sku: "8850004001",
      name: "เทปใสแพ็กกล่อง 2 นิ้ว",
      category: "วัสดุสิ้นเปลือง",
      quantity: 64,
      unit: "ม้วน",
      minStockLevel: 15,
      location: "ชั้น D-01",
    },
    {
      sku: "8850004002",
      name: "ซองเอกสารสีน้ำตาล A4",
      category: "วัสดุสิ้นเปลือง",
      quantity: 0,
      unit: "ซอง",
      minStockLevel: 30,
      location: "ชั้น D-02",
    },
    {
      sku: "8850005001",
      name: "ถ่านอัลคาไลน์ AA (แพ็ก 4 ก้อน)",
      category: "อุปกรณ์ทั่วไป",
      quantity: 18,
      unit: "แพ็ก",
      minStockLevel: 6,
      location: "ตู้ E-01",
    },
    {
      sku: "8850005002",
      name: "ปลั๊กพ่วง 4 ช่อง สายยาว 3 เมตร",
      category: "อุปกรณ์ทั่วไป",
      quantity: 3,
      unit: "อัน",
      minStockLevel: 4,
      location: "ตู้ E-02",
    },
  ];

  const existingCount = await prisma.product.count();
  if (existingCount === 0) {
    for (const item of sampleProducts) {
      const product = await prisma.product.create({
        data: {
          sku: item.sku,
          name: item.name,
          categoryId: categories[item.category],
          unit: item.unit,
          quantity: item.quantity,
          minStockLevel: item.minStockLevel,
          location: item.location,
        },
      });

      if (item.quantity > 0) {
        await prisma.stockTransaction.create({
          data: {
            productId: product.id,
            type: "IN",
            quantityChange: item.quantity,
            balanceBefore: 0,
            balanceAfter: item.quantity,
            performedBy: "เจ้าหน้าที่คลัง",
            note: "รับสินค้าตั้งต้นเข้าคลัง",
            referenceNo: "INIT-2026-01",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
          },
        });
      }
    }

    // Today's sample stock-out transactions
    const p1 = await prisma.product.findUnique({ where: { sku: "8850001001" } });
    const p2 = await prisma.product.findUnique({ where: { sku: "8850001002" } });
    const p3 = await prisma.product.findUnique({ where: { sku: "8850002001" } });

    if (p1) {
      await prisma.stockTransaction.create({
        data: {
          productId: p1.id,
          type: "OUT",
          quantityChange: -5,
          balanceBefore: 55,
          balanceAfter: 50,
          performedBy: "คุณวิภา / แผนกบัญชี",
          note: "เบิกใช้แผนกบัญชี",
          referenceNo: "REQ-2026-001",
        },
      });
    }
    if (p2) {
      await prisma.stockTransaction.create({
        data: {
          productId: p2.id,
          type: "OUT",
          quantityChange: -6,
          balanceBefore: 30,
          balanceAfter: 24,
          performedBy: "คุณสมชาย / ฝ่ายขาย",
          note: "เบิกใช้ฝ่ายขาย",
          referenceNo: "REQ-2026-002",
        },
      });
    }
    if (p3) {
      await prisma.stockTransaction.create({
        data: {
          productId: p3.id,
          type: "OUT",
          quantityChange: -2,
          balanceBefore: 17,
          balanceAfter: 15,
          performedBy: "ช่างเอก / ทีมภาคสนาม",
          note: "เบิกให้ทีมภาคสนาม",
          referenceNo: "REQ-2026-003",
        },
      });
    }
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
