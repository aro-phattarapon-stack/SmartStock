import { NextResponse } from "next/server";
import ExcelJS from "exceljs";

export async function GET() {
  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "SmartStock";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("รายการสินค้านำเข้า");
    sheet.columns = [
      { header: "รหัสบาร์โค้ด", key: "sku", width: 18 },
      { header: "ชื่อสินค้า", key: "name", width: 34 },
      { header: "หมวดหมู่", key: "categoryName", width: 22 },
      { header: "จำนวนคงเหลือ", key: "quantity", width: 16 },
      { header: "หน่วยนับ", key: "unit", width: 14 },
      { header: "จุดสั่งซื้อขั้นต่ำ", key: "minStockLevel", width: 18 },
      { header: "ตำแหน่งจัดเก็บ", key: "location", width: 18 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.height = 28;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF456985" },
      };
      cell.alignment = { vertical: "middle", horizontal: "left" };
    });

    sheet.addRow({
      sku: "8850001001",
      name: "กระดาษถ่ายเอกสาร A4 80 แกรม",
      categoryName: "อุปกรณ์สำนักงาน",
      quantity: 50,
      unit: "รีม",
      minStockLevel: 10,
      location: "ชั้น A-01",
    });
    sheet.addRow({
      sku: "8850001002",
      name: "ปากกาลูกลื่นสีน้ำเงิน 0.5mm",
      categoryName: "อุปกรณ์สำนักงาน",
      quantity: 24,
      unit: "ด้าม",
      minStockLevel: 12,
      location: "ชั้น A-02",
    });
    sheet.addRow({
      sku: "8850002001",
      name: "สายชาร์จ USB-C Fast Charge",
      categoryName: "อุปกรณ์ไอที",
      quantity: 15,
      unit: "เส้น",
      minStockLevel: 5,
      location: "ตู้ B-01",
    });

    const guide = workbook.addWorksheet("คำแนะนำการใช้งาน");
    guide.columns = [
      { header: "คอลัมน์", key: "col", width: 22 },
      { header: "ข้อกำหนด", key: "rule", width: 58 },
    ];
    const guideHeader = guide.getRow(1);
    guideHeader.font = { bold: true, color: { argb: "FFFFFFFF" } };
    guideHeader.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF243E56" },
    };

    guide.addRows([
      {
        col: "รหัสบาร์โค้ด",
        rule: "จำเป็นต้องระบุ ห้ามซ้ำกันในไฟล์ (หากตรงกับรหัสในระบบจะเป็นการอัปเดตสินค้า)",
      },
      { col: "ชื่อสินค้า", rule: "จำเป็นต้องระบุ เช่น กระดาษถ่ายเอกสาร A4 80 แกรม" },
      {
        col: "หมวดหมู่",
        rule: "จำเป็นต้องระบุ หากเป็นหมวดหมู่ใหม่ ระบบจะสร้างให้อัตโนมัติ",
      },
      { col: "จำนวนคงเหลือ", rule: "ตัวเลขจำนวนเต็ม ตั้งแต่ 0 ขึ้นไป" },
      { col: "หน่วยนับ", rule: "จำเป็นต้องระบุ เช่น รีม, ด้าม, เส้น, ชิ้น" },
      {
        col: "จุดสั่งซื้อขั้นต่ำ",
        rule: "ตัวเลขจำนวนเต็ม >= 0 (เมื่อยอดคงเหลือ <= ค่านี้ ระบบจะแสดงสถานะ ใกล้หมด)",
      },
      {
        col: "ตำแหน่งจัดเก็บ",
        rule: "ระบุชั้นวางหรือตู้จัดเก็บ เช่น ชั้น A-01, ตู้ B-01 (ไม่บังคับ)",
      },
    ]);

    const buffer = await workbook.xlsx.writeBuffer();

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="SmartStock_Template.xlsx"',
      },
    });
  } catch (error) {
    console.error("GET /api/excel/template error:", error);
    return NextResponse.json(
      { error: "ไม่สามารถสร้างไฟล์ตัวอย่างได้" },
      { status: 500 }
    );
  }
}
