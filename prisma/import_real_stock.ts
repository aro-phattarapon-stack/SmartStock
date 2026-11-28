import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const REAL_STOCK_ITEMS = [
  {
    sku: "STK-001",
    name: "ไส้กรองแอร์ BYD E6",
    category: "อะไหล่รถ / รถโม่",
    quantity: 14,
    unit: "ชิ้น",
    minStockLevel: 5,
    note: "ตั้งต้นสต็อกจริง (14/20)",
  },
  {
    sku: "STK-002",
    name: "ไส้กรองแอร์ BYD T3",
    category: "อะไหล่รถ / รถโม่",
    quantity: 2,
    unit: "ชิ้น",
    minStockLevel: 1,
    note: "ตั้งต้นสต็อกจริง (2/2)",
  },
  {
    sku: "STK-003",
    name: "ไฟท้ายรถโม่แบบ 3 สี L/R",
    category: "อะไหล่รถ / รถโม่",
    quantity: 1,
    unit: "ชุด",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-004",
    name: "ไฟท้ายรถโม่แบบ 2 สี R",
    category: "อะไหล่รถ / รถโม่",
    quantity: 1,
    unit: "อัน",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-005",
    name: "ชุดคอนโทล L ใหม่ 2 ปลั๊ก",
    category: "อะไหล่รถ / รถโม่",
    quantity: 1,
    unit: "อัน",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-006",
    name: "ชุดคอนโทล R ใหม่ 3 ปลั๊ก",
    category: "อะไหล่รถ / รถโม่",
    quantity: 1,
    unit: "อัน",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-007",
    name: "ชุดคอนโทล R แปลง 3 ปลั๊ก",
    category: "อะไหล่รถ / รถโม่",
    quantity: 1,
    unit: "อัน",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-008",
    name: "กระจกมองข้างทรงยาว",
    category: "อะไหล่รถ / รถโม่",
    quantity: 1,
    unit: "อัน",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-009",
    name: "กระจกมองข้างทรงเหลี่ยม",
    category: "อะไหล่รถ / รถโม่",
    quantity: 1,
    unit: "อัน",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-010",
    name: "ไฟสปอร์ทไลท์รถโม่",
    category: "อะไหล่รถ / รถโม่",
    quantity: 5,
    unit: "อัน",
    minStockLevel: 2,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-011",
    name: "กล้อง",
    category: "กล้องและอุปกรณ์ไฟฟ้า",
    quantity: 1,
    unit: "ตัว",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-012A",
    name: "จอ",
    category: "กล้องและอุปกรณ์ไฟฟ้า",
    quantity: 1,
    unit: "ตัว",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง (รายการที่ 12: จอ 1 + DVR 1)",
  },
  {
    sku: "STK-012B",
    name: "DVR",
    category: "กล้องและอุปกรณ์ไฟฟ้า",
    quantity: 1,
    unit: "เครื่อง",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง (รายการที่ 12: จอ 1 + DVR 1)",
  },
  {
    sku: "STK-013",
    name: "แปรงทาสี 2 นิ้ว",
    category: "เครื่องมือและวัสดุสิ้นเปลือง",
    quantity: 8,
    unit: "อัน",
    minStockLevel: 2,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-014",
    name: "แปรงทาสี 3 นิ้ว",
    category: "เครื่องมือและวัสดุสิ้นเปลือง",
    quantity: 8,
    unit: "อัน",
    minStockLevel: 2,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-015",
    name: 'แป๊ปรีดเกลียวนอก 3/4"',
    category: "ท่อและวาล์ว",
    quantity: 14,
    unit: "อัน",
    minStockLevel: 4,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-016",
    name: 'แป๊ปรีดเกลียวนอก 1.1/2"',
    category: "ท่อและวาล์ว",
    quantity: 8,
    unit: "อัน",
    minStockLevel: 2,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-017",
    name: 'บอลวาล์ว 1 1/2"',
    category: "ท่อและวาล์ว",
    quantity: 3,
    unit: "อัน",
    minStockLevel: 1,
    note: "ตั้งต้นสต็อกจริง (รายการที่ 17)",
  },
  {
    sku: "STK-018",
    name: 'บอลวาล์ว 3/4"',
    category: "ท่อและวาล์ว",
    quantity: 6,
    unit: "อัน",
    minStockLevel: 2,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-019",
    name: 'บอลวาล์ว 1.1/2"',
    category: "ท่อและวาล์ว",
    quantity: 1,
    unit: "อัน",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง (รายการที่ 19)",
  },
  {
    sku: "STK-020",
    name: 'บอลวาล์ว 1/2"',
    category: "ท่อและวาล์ว",
    quantity: 7,
    unit: "อัน",
    minStockLevel: 2,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-021",
    name: "เครื่องอบโอโซน",
    category: "กล้องและอุปกรณ์ไฟฟ้า",
    quantity: 1,
    unit: "เครื่อง",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-022",
    name: "ปลั๊กสามตา",
    category: "กล้องและอุปกรณ์ไฟฟ้า",
    quantity: 1,
    unit: "อัน",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-023",
    name: "ป้ายบอกขั้นตอนการชาร์จ",
    category: "ป้ายและสื่อประชาสัมพันธ์",
    quantity: 1,
    unit: "แผ่น",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-024",
    name: "Elexa Network",
    category: "ป้ายและสื่อประชาสัมพันธ์",
    quantity: 6,
    unit: "แผ่น",
    minStockLevel: 2,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-025",
    name: "QR Code",
    category: "ป้ายและสื่อประชาสัมพันธ์",
    quantity: 6,
    unit: "แผ่น",
    minStockLevel: 2,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-036",
    name: "กระจกมองกันชนหน้า",
    category: "อะไหล่รถ / รถโม่",
    quantity: 1,
    unit: "ชิ้น",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-037",
    name: "หมอนรองกันรถเคลื่อน",
    category: "อะไหล่รถ / รถโม่",
    quantity: 1,
    unit: "คู่",
    minStockLevel: 0,
    note: "ตั้งต้นสต็อกจริง",
  },
  {
    sku: "STK-038",
    name: "ยางใบปัดน้ำฝนพร้อมก้านรถโม่",
    category: "อะไหล่รถ / รถโม่",
    quantity: 3,
    unit: "อัน",
    minStockLevel: 1,
    note: "ตั้งต้นสต็อกจริง",
  },
];

async function main() {
  await prisma.$transaction(async (tx) => {
    await tx.warehouseSetting.upsert({
      where: { id: "default" },
      update: {},
      create: {
        id: "default",
        warehouseName: "คลังสินค้าหลัก",
        timezone: "Asia/Bangkok",
        defaultMinStock: 1,
      },
    });

    await tx.stockTransaction.deleteMany();
    await tx.product.deleteMany();
    await tx.category.deleteMany();

    const categoryMap = new Map<string, string>();
    for (const item of REAL_STOCK_ITEMS) {
      if (!categoryMap.has(item.category)) {
        const cat = await tx.category.create({ data: { name: item.category } });
        categoryMap.set(item.category, cat.id);
      }
    }

    for (const item of REAL_STOCK_ITEMS) {
      const product = await tx.product.create({
        data: {
          sku: item.sku,
          name: item.name,
          categoryId: categoryMap.get(item.category)!,
          unit: item.unit,
          quantity: item.quantity,
          minStockLevel: item.minStockLevel,
        },
      });

      await tx.stockTransaction.create({
        data: {
          productId: product.id,
          type: "IN",
          quantityChange: item.quantity,
          balanceBefore: 0,
          balanceAfter: item.quantity,
          note: item.note,
          referenceNo: "STOCK-INIT",
        },
      });
    }
  });

  const [productCount, categoryCount, txCount] = await Promise.all([
    prisma.product.count(),
    prisma.category.count(),
    prisma.stockTransaction.count(),
  ]);
  const totalQty = await prisma.product.aggregate({
    _sum: { quantity: true },
  });

  console.log(
    `Imported real stock -> products=${productCount}, categories=${categoryCount}, transactions=${txCount}, totalQuantity=${totalQty._sum.quantity ?? 0}`
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
