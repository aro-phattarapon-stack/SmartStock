import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEMO_CASE_ITEMS = [
  {
    sku: "DEMO-LOW-01",
    name: "น้ำยาหล่อเย็น BYD (ตัวอย่างใกล้หมด)",
    category: "อะไหล่รถ / รถโม่",
    quantity: 2,
    unit: "แกลลอน",
    minStockLevel: 5,
    location: "ชั้น A-04",
  },
  {
    sku: "DEMO-LOW-02",
    name: "ฟิวส์รถยนต์ 15A (ตัวอย่างใกล้หมด)",
    category: "กล้องและอุปกรณ์ไฟฟ้า",
    quantity: 4,
    unit: "ตัว",
    minStockLevel: 10,
    location: "ตู้ B-02",
  },
  {
    sku: "DEMO-LOW-03",
    name: "ข้อต่อตรงเกลียวใน 1/2\" (ตัวอย่างใกล้หมด)",
    category: "ท่อและวาล์ว",
    quantity: 3,
    unit: "อัน",
    minStockLevel: 6,
    location: "ชั้น C-03",
  },
  {
    sku: "DEMO-OUT-01",
    name: "น้ำมันเกียร์อัตโนมัติ ATF (ตัวอย่างหมดสต็อก)",
    category: "อะไหล่รถ / รถโม่",
    quantity: 0,
    unit: "ลิตร",
    minStockLevel: 6,
    location: "ชั้น A-05",
  },
  {
    sku: "DEMO-OUT-02",
    name: "หลอดไฟหน้า LED 24V (ตัวอย่างหมดสต็อก)",
    category: "อะไหล่รถ / รถโม่",
    quantity: 0,
    unit: "หลอด",
    minStockLevel: 4,
    location: "ตู้ B-03",
  },
  {
    sku: "DEMO-OUT-03",
    name: "เทปพันสายไฟ 3M (ตัวอย่างหมดสต็อก)",
    category: "เครื่องมือและวัสดุสิ้นเปลือง",
    quantity: 0,
    unit: "ม้วน",
    minStockLevel: 10,
    location: "ชั้น D-02",
  },
];

const DEFAULT_LOCATIONS_BY_SKU: Record<string, string> = {
  "STK-001": "ชั้น A-01",
  "STK-002": "ชั้น A-01",
  "STK-003": "ชั้น A-02",
  "STK-004": "ชั้น A-02",
  "STK-005": "ชั้น A-03",
  "STK-006": "ชั้น A-03",
  "STK-007": "ชั้น A-03",
  "STK-008": "ชั้น A-04",
  "STK-009": "ชั้น A-04",
  "STK-010": "ชั้น A-02",
  "STK-011": "ตู้ B-01",
  "STK-012A": "ตู้ B-01",
  "STK-012B": "ตู้ B-01",
  "STK-013": "ชั้น D-01",
  "STK-014": "ชั้น D-01",
  "STK-015": "ชั้น C-01",
  "STK-016": "ชั้น C-01",
  "STK-017": "ชั้น C-02",
  "STK-018": "ชั้น C-02",
  "STK-019": "ชั้น C-02",
  "STK-020": "ชั้น C-02",
  "STK-021": "ตู้ B-02",
  "STK-022": "ตู้ B-02",
  "STK-023": "ชั้น E-01",
  "STK-024": "ชั้น E-01",
  "STK-025": "ชั้น E-01",
  "STK-036": "ชั้น A-04",
  "STK-037": "ชั้น A-05",
  "STK-038": "ชั้น A-05",
};

async function setPerformedBy(txId: string, actor: string) {
  try {
    await prisma.$executeRaw`UPDATE StockTransaction SET performedBy = ${actor} WHERE id = ${txId}`;
  } catch {
    // Ignore if column not present in older DB
  }
}

async function main() {
  // 1. Fill missing warehouse locations on existing real items for testing location display & sorting
  const existingProducts = await prisma.product.findMany();
  for (const p of existingProducts) {
    if (!p.location && DEFAULT_LOCATIONS_BY_SKU[p.sku]) {
      await prisma.product.update({
        where: { id: p.id },
        data: { location: DEFAULT_LOCATIONS_BY_SKU[p.sku] },
      });
    }
  }

  // 2. Ensure categories & insert demo low-stock / out-of-stock products (idempotent by sku)
  for (const item of DEMO_CASE_ITEMS) {
    const category = await prisma.category.upsert({
      where: { name: item.category },
      update: {},
      create: { name: item.category },
    });

    const existing = await prisma.product.findUnique({ where: { sku: item.sku } });
    if (!existing) {
      const created = await prisma.product.create({
        data: {
          sku: item.sku,
          name: item.name,
          categoryId: category.id,
          unit: item.unit,
          quantity: item.quantity,
          minStockLevel: item.minStockLevel,
          location: item.location,
        },
      });

      if (item.quantity > 0) {
        const tx = await prisma.stockTransaction.create({
          data: {
            productId: created.id,
            type: "IN",
            quantityChange: item.quantity,
            balanceBefore: 0,
            balanceAfter: item.quantity,
            note: "รับเข้าจำลองกรณีสินค้าใกล้หมด",
            referenceNo: "DEMO-IN-01",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48),
          },
        });
        await setPerformedBy(tx.id, "เจ้าหน้าที่คลัง");
      } else {
        // Out-of-stock item: show initial IN followed by OUT to 0
        const initialQty = item.minStockLevel;
        const txIn = await prisma.stockTransaction.create({
          data: {
            productId: created.id,
            type: "IN",
            quantityChange: initialQty,
            balanceBefore: 0,
            balanceAfter: initialQty,
            note: "รับเข้าสต็อกตั้งต้น (จำลอง)",
            referenceNo: "DEMO-IN-02",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72),
          },
        });
        await setPerformedBy(txIn.id, "เจ้าหน้าที่คลัง");

        const txOut = await prisma.stockTransaction.create({
          data: {
            productId: created.id,
            type: "OUT",
            quantityChange: -initialQty,
            balanceBefore: initialQty,
            balanceAfter: 0,
            note: "เบิกใช้หมดคลัง (จำลองกรณีหมดสต็อก)",
            referenceNo: "DEMO-OUT-00",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12),
          },
        });
        await setPerformedBy(txOut.id, "ช่างเอก / แผนกซ่อมบำรุง");
      }
    }
  }

  // 3. Add realistic history records (IN, OUT today, IMPORT, ADJUST) without altering real item final balances
  const existingDemoToday = await prisma.stockTransaction.findFirst({
    where: { referenceNo: "DEMO-TODAY-01" },
  });

  if (!existingDemoToday) {
    const stk001 = await prisma.product.findUnique({ where: { sku: "STK-001" } });
    const stk015 = await prisma.product.findUnique({ where: { sku: "STK-015" } });
    const stk020 = await prisma.product.findUnique({ where: { sku: "STK-020" } });
    const demoLow1 = await prisma.product.findUnique({
      where: { sku: "DEMO-LOW-01" },
    });
    const demoLow2 = await prisma.product.findUnique({
      where: { sku: "DEMO-LOW-02" },
    });

    if (stk001) {
      const tx = await prisma.stockTransaction.create({
        data: {
          productId: stk001.id,
          type: "OUT",
          quantityChange: -2,
          balanceBefore: 16,
          balanceAfter: 14,
          note: "เบิกเปลี่ยนไส้กรองรถโม่ BYD E6",
          referenceNo: "DEMO-TODAY-01",
          createdAt: new Date(Date.now() - 1000 * 60 * 90),
        },
      });
      await setPerformedBy(tx.id, "ช่างเอก / ทีมซ่อมบำรุง");
    }

    if (stk015) {
      const tx = await prisma.stockTransaction.create({
        data: {
          productId: stk015.id,
          type: "IMPORT",
          quantityChange: 4,
          balanceBefore: 10,
          balanceAfter: 14,
          note: "อัปเดตยอดจากไฟล์ Stock_Update.xlsx",
          referenceNo: "Stock_Update.xlsx",
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 20),
        },
      });
      await setPerformedBy(tx.id, "ฝ่ายพัสดุ / แผนกบัญชี");
    }

    if (stk020) {
      const tx = await prisma.stockTransaction.create({
        data: {
          productId: stk020.id,
          type: "ADJUST",
          quantityChange: -1,
          balanceBefore: 8,
          balanceAfter: 7,
          note: "ตรวจนับสต็อกประจำสัปดาห์พบชำรุด 1 อัน",
          referenceNo: "ADJ-2026-01",
          createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6),
        },
      });
      await setPerformedBy(tx.id, "หัวหน้าคลังสินค้า");
    }

    if (demoLow1) {
      const tx = await prisma.stockTransaction.create({
        data: {
          productId: demoLow1.id,
          type: "OUT",
          quantityChange: -3,
          balanceBefore: 5,
          balanceAfter: 2,
          note: "เบิกเติมรถโม่ไฟฟ้า",
          referenceNo: "DEMO-TODAY-02",
          createdAt: new Date(Date.now() - 1000 * 60 * 45),
        },
      });
      await setPerformedBy(tx.id, "ช่างบอย / ฝ่ายขนส่ง");
    }

    if (demoLow2) {
      const tx = await prisma.stockTransaction.create({
        data: {
          productId: demoLow2.id,
          type: "OUT",
          quantityChange: -6,
          balanceBefore: 10,
          balanceAfter: 4,
          note: "เบิกซ่อมระบบไฟหน้ารถ",
          referenceNo: "DEMO-TODAY-03",
          createdAt: new Date(Date.now() - 1000 * 60 * 20),
        },
      });
      await setPerformedBy(tx.id, "ช่างเอก / ทีมซ่อมบำรุง");
    }
  }

  const products = await prisma.product.findMany();
  let normalCount = 0;
  let lowCount = 0;
  let outCount = 0;
  let totalQty = 0;
  for (const p of products) {
    totalQty += p.quantity;
    if (p.quantity <= 0) outCount += 1;
    else if (p.quantity <= p.minStockLevel) lowCount += 1;
    else normalCount += 1;
  }
  const txCount = await prisma.stockTransaction.count();

  console.log(
    `Demo cases ready -> totalProducts=${products.length}, normal=${normalCount}, low=${lowCount}, out=${outCount}, totalQuantity=${totalQty}, transactions=${txCount}`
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
