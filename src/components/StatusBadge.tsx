import {
  TRANSACTION_TYPE_META,
  type StockStatusInfo,
  type TransactionType,
} from "@/lib/stock";

export function StatusBadge({ status }: { status: StockStatusInfo }) {
  return (
    <span
      className="inline-flex h-[26px] min-w-[90px] items-center justify-center gap-1.5 rounded-[6px] px-2.5 text-[12px] font-medium whitespace-nowrap"
      style={{ color: status.fg, backgroundColor: status.bg }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: status.fg }}
        aria-hidden="true"
      />
      <span>{status.label}</span>
    </span>
  );
}

export function TransactionTypeBadge({ type }: { type: TransactionType }) {
  const meta = TRANSACTION_TYPE_META[type] ?? TRANSACTION_TYPE_META.ADJUST;
  return (
    <span
      className="inline-flex h-[28px] min-w-[88px] items-center justify-center gap-1.5 rounded-[6px] px-2.5 text-[13px] font-medium whitespace-nowrap"
      style={{ color: meta.fg, backgroundColor: meta.bg }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full shrink-0"
        style={{ backgroundColor: meta.fg }}
        aria-hidden="true"
      />
      <span>{meta.label}</span>
    </span>
  );
}
