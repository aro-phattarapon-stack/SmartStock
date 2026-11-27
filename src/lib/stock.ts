export type StockStatusKey = "NORMAL" | "LOW" | "OUT";

export type TransactionType = "IN" | "OUT" | "ADJUST" | "IMPORT";

export interface StockStatusInfo {
  key: StockStatusKey;
  label: string;
  fg: string;
  bg: string;
}

export function getStockStatus(
  quantity: number,
  minStockLevel: number
): StockStatusInfo {
  if (quantity <= 0) {
    return {
      key: "OUT",
      label: "หมดสต็อก",
      fg: "#AD5656",
      bg: "#FAEEEE",
    };
  }
  if (quantity <= minStockLevel) {
    return {
      key: "LOW",
      label: "ใกล้หมด",
      fg: "#9C6A25",
      bg: "#FBF3E6",
    };
  }
  return {
    key: "NORMAL",
    label: "ปกติ",
    fg: "#39745D",
    bg: "#EEF6F1",
  };
}

export const TRANSACTION_TYPE_META: Record<
  TransactionType,
  { label: string; fg: string; bg: string; sign: string }
> = {
  IN: { label: "รับเข้า", fg: "#39745D", bg: "#EEF6F1", sign: "+" },
  OUT: { label: "เบิกออก", fg: "#AD5656", bg: "#FAEEEE", sign: "-" },
  ADJUST: { label: "ปรับยอด", fg: "#9C6A25", bg: "#FBF3E6", sign: "±" },
  IMPORT: { label: "นำเข้าไฟล์", fg: "#456985", bg: "#EDF3F7", sign: "±" },
};

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatTime24(
  dateInput: Date | string,
  timezone = "Asia/Bangkok"
): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const formatted = new Intl.DateTimeFormat("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: timezone,
  }).format(date);
  return `${formatted} น.`;
}

export function formatDateTime24(
  dateInput: Date | string,
  timezone = "Asia/Bangkok"
): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const datePart = new Intl.DateTimeFormat("th-TH", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: timezone,
  }).format(date);
  const timePart = formatTime24(date, timezone);
  return `${datePart} ${timePart}`;
}

export function getStartOfTodayInTimezone(timezone = "Asia/Bangkok"): Date {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";

  // Determine timezone offset at current moment by comparing formatted UTC vs local
  const tzDate = new Date(
    now.toLocaleString("en-US", { timeZone: timezone })
  );
  const utcDate = new Date(now.toLocaleString("en-US", { timeZone: "UTC" }));
  const offsetMs = tzDate.getTime() - utcDate.getTime();

  const midnightUtcMs = Date.UTC(Number(year), Number(month) - 1, Number(day));
  return new Date(midnightUtcMs - offsetMs);
}
