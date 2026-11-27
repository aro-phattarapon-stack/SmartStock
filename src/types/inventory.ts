import type { StockStatusInfo, TransactionType } from "@/lib/stock";

export type ProductSortBy =
  | "sku"
  | "name"
  | "category"
  | "location"
  | "quantity"
  | "status";

export type SortDir = "asc" | "desc";

export interface CategoryItem {
  id: string;
  name: string;
  _count?: { products: number };
}

export interface ProductItem {
  id: string;
  sku: string;
  name: string;
  categoryId: string;
  category: CategoryItem;
  unit: string;
  quantity: number;
  minStockLevel: number;
  location: string | null;
  createdAt: string;
  updatedAt: string;
  status: StockStatusInfo;
}

export interface TransactionItem {
  id: string;
  productId: string;
  product: {
    id: string;
    sku: string;
    name: string;
    unit: string;
    category: CategoryItem;
  };
  type: TransactionType;
  quantityChange: number;
  balanceBefore: number;
  balanceAfter: number;
  performedBy: string | null;
  note: string | null;
  referenceNo: string | null;
  createdAt: string;
}

export interface DashboardResponse {
  warehouse: {
    id: string;
    warehouseName: string;
    timezone: string;
    defaultMinStock: number;
    updatedAt: string;
  };
  kpis: {
    totalProducts: number;
    totalQuantity: number;
    normalCount: number;
    lowStockCount: number;
    outOfStockCount: number;
    alertTotalCount: number;
    issuedTodayQty: number;
    issuedTodayCount: number;
    lastUpdatedAt: string;
  };
}
