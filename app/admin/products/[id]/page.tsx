"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Package,
  RefreshCw,
  XCircle,
  Building2,
  Code,
  Box,
  Barcode,
  Receipt,
  User,
  DollarSign,
  Warehouse,
  Printer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/* =========================================================
   Types
   ========================================================= */

type ProductDetail = {
  id: number;
  company_id: number;
  sku: string;
  name: string;
  category_id: number | null;
  tax_code_id: number | null;
  unit_of_measure: string;
  barcode: string | null;
  is_inventory_item: boolean;
  is_active: boolean;
  purchase_price: number;
  selling_price: number;
  inventory_account_id: number | null;
  cogs_account_id: number | null;
  sales_account_id: number | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
  category?: { id: number; name: string; code: string };
  tax_code?: { id: number; code: string; name: string; rate: number };
  created_by_user?: { name: string; email: string };
  updated_by_user?: { name: string; email: string };
};

interface StockMovement {
  id: number;
  company_id: number;
  product_id: number;
  warehouse_id: number;
  movement_date: string;
  movement_type: string;
  quantity: number;
  unit_cost: number;
  reference_type: string | null;
  reference_id: number | null;
  batch_number: string | null;
  expiry_date: string | null;
  journal_entry_id: number | null;
  created_at: string;
  created_by: string;
  product?: { id: number; name: string; sku: string };
  warehouse?: { id: number; name: string; code: string };
  created_by_user?: { name: string; email: string };
}

interface StockOnHand {
  product_id: number;
  warehouse_id: number;
  quantity: number;
  warehouse: { id: number; name: string; code: string };
}

interface Warehouse {
  id: number;
  name: string;
  code: string;
  branch_id: number;
  branch_name?: string;
  branch_code?: string;
  is_active: boolean;
}

interface Branch {
  id: number;
  code: string;
  name: string;
  address: string | null;
  phone: string | null;
  is_active: boolean;
  company_id: number;
}

/* =========================================================
   Constants
   ========================================================= */

const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  RECEIPT: "Receipt",
  ISSUE: "Issue",
  ADJUSTMENT_IN: "Adjustment In",
  ADJUSTMENT_OUT: "Adjustment Out",
  TRANSFER_IN: "Transfer In",
  TRANSFER_OUT: "Transfer Out",
  RETURN_IN: "Return In",
  RETURN_OUT: "Return Out",
};

const MOVEMENT_TYPE_STYLES: Record<string, string> = {
  RECEIPT: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  ISSUE: "bg-red-500/10 text-red-600 border-red-500/20",
  ADJUSTMENT_IN: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  ADJUSTMENT_OUT: "bg-orange-500/10 text-orange-600 border-orange-500/20",
  TRANSFER_IN: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  TRANSFER_OUT: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  RETURN_IN: "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",
  RETURN_OUT: "bg-amber-500/10 text-amber-600 border-amber-500/20",
};

/* =========================================================
   Helpers
   ========================================================= */

function formatCurrency(value: number | string | null | undefined) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit",
    });
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getToday() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDefaultFromDate() {
  const date = new Date();
  date.setMonth(date.getMonth() - 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function extractApiError(response: unknown, fallback: string): Promise<string> {
  if (!response) return fallback;

  if (response instanceof Response) {
    try {
      const text = await response.text();
      if (!text) return fallback;
      try {
        const body = JSON.parse(text);
        return body?.error || body?.message || `${fallback} (${response.status})`;
      } catch {
        return text || `${fallback} (${response.status})`;
      }
    } catch {
      return `${fallback} (${response.status})`;
    }
  }

  if (typeof response === "object") {
    const body = response as { error?: string; message?: string };
    return body.error || body.message || fallback;
  }

  return fallback;
}

/* =========================================================
   Page
   ========================================================= */

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  /* -------------------------------------------------------
     Product
     ------------------------------------------------------- */

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [toggleActiveProduct, setToggleActiveProduct] = useState<ProductDetail | null>(null);

  /* -------------------------------------------------------
     Company
     ------------------------------------------------------- */

  const [companyId, setCompanyId] = useState<number | null>(null);

  /* -------------------------------------------------------
     Warehouses
     ------------------------------------------------------- */

  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>("all");
  const [loadingWarehouses, setLoadingWarehouses] = useState(false);

  /* -------------------------------------------------------
     Stock On Hand
     ------------------------------------------------------- */

  const [stockOnHand, setStockOnHand] = useState<StockOnHand[]>([]);
  const [loadingStock, setLoadingStock] = useState(false);

  /* -------------------------------------------------------
     Stock Movements (Ledger)
     ------------------------------------------------------- */

  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loadingMovements, setLoadingMovements] = useState(false);
  const [movementsError, setMovementsError] = useState<string | null>(null);

  /* -------------------------------------------------------
     Date filters
     ------------------------------------------------------- */

  const [fromDate, setFromDate] = useState(getDefaultFromDate);
  const [toDate, setToDate] = useState(getToday);

  /* =======================================================
     Get Company ID from User
     ======================================================= */

  const getCompanyId = useCallback(() => {
    try {
      // Try to get the user from localStorage
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        return user?.company_id || null;
      }
    } catch (e) {
      console.error('Failed to get user from localStorage:', e);
    }
    return null;
  }, []);

  /* =======================================================
     Fetch Warehouses (All branches)
     ======================================================= */

  const fetchWarehouses = useCallback(async () => {
    try {
      setLoadingWarehouses(true);
      
      // Get company ID
      const compId = getCompanyId();
      if (!compId) {
        console.warn('No company ID available to fetch branches');
        setWarehouses([]);
        return;
      }

      setCompanyId(compId);

      // Fetch all active branches for the company
      const branchesResponse = await apiFetch(`/companies/${compId}/branches?is_active=true`);
      let branches: Branch[];
      if (branchesResponse instanceof Response) {
        branches = await branchesResponse.json();
      } else {
        branches = branchesResponse as Branch[];
      }

      if (!Array.isArray(branches) || branches.length === 0) {
        setWarehouses([]);
        return;
      }

      // Fetch warehouses for each branch
      const warehousePromises = branches.map(async (branch) => {
        try {
          const response = await apiFetch(`/branches/${branch.id}/warehouses?is_active=true`);
          let branchWarehouses: any[];
          if (response instanceof Response) {
            branchWarehouses = await response.json();
          } else {
            branchWarehouses = response as any[];
          }
          return branchWarehouses.map((w) => ({
            ...w,
            branch_name: branch.name,
            branch_code: branch.code,
          }));
        } catch (error) {
          console.error(`Failed to fetch warehouses for branch ${branch.id}:`, error);
          return [];
        }
      });

      const allWarehouseArrays = await Promise.all(warehousePromises);
      const allWarehouses = allWarehouseArrays.flat();

      // Filter to active warehouses only
      const activeWarehouses = allWarehouses.filter(
        (w) => w.is_active !== false
      );

      setWarehouses(activeWarehouses);
    } catch (error) {
      console.error("Failed to fetch warehouses:", error);
      setWarehouses([]);
    } finally {
      setLoadingWarehouses(false);
    }
  }, [getCompanyId]);

  /* =======================================================
     Fetch Product
     ======================================================= */

  const fetchProduct = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<ProductDetail>(`/products/${productId}`);
      setProduct(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch product details",
      });
      router.push("/admin/products");
    } finally {
      setIsLoading(false);
    }
  };

  /* =======================================================
     Fetch Stock On Hand
     ======================================================= */

  const fetchStockOnHand = useCallback(async () => {
    if (!productId) return;

    try {
      setLoadingStock(true);
      const query = new URLSearchParams();
      query.set("productId", productId);
      if (selectedWarehouseId !== "all") {
        query.set("warehouseId", selectedWarehouseId);
      }

      const response = await apiFetch(`/inventory-movements/stock-on-hand?${query.toString()}`);

      let data: StockOnHand[];
      if (response instanceof Response) {
        data = await response.json();
      } else {
        data = response as StockOnHand[];
      }

      setStockOnHand(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch stock on hand:", error);
      setStockOnHand([]);
    } finally {
      setLoadingStock(false);
    }
  }, [productId, selectedWarehouseId]);

  /* =======================================================
     Fetch Stock Movements
     ======================================================= */

  const fetchMovements = useCallback(async () => {
    if (!productId) return;
    if (!fromDate || !toDate) return;
    if (fromDate > toDate) {
      const message = "The start date cannot be after the end date.";
      setMovementsError(message);
      toast.add({ type: "error", description: message });
      return;
    }

    try {
      setLoadingMovements(true);
      setMovementsError(null);

      const query = new URLSearchParams();
      query.set("productId", productId);
      query.set("dateFrom", fromDate);
      query.set("dateTo", toDate);
      query.set("limit", "500");
      if (selectedWarehouseId !== "all") {
        query.set("warehouseId", selectedWarehouseId);
      }

      const response = await apiFetch(`/inventory-movements?${query.toString()}`);

      let data: StockMovement[];
      if (response instanceof Response) {
        if (!response.ok) {
          const message = await extractApiError(response, "Failed to fetch stock movements");
          throw new Error(message);
        }
        data = await response.json();
      } else {
        data = response as StockMovement[];
      }

      setMovements(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to fetch stock movements:", error);
      const message = error instanceof Error ? error.message : "Failed to fetch stock movements.";
      setMovementsError(message);
      toast.add({ type: "error", description: message });
    } finally {
      setLoadingMovements(false);
    }
  }, [productId, fromDate, toDate, selectedWarehouseId]);

  /* =======================================================
     Initial fetches
     ======================================================= */

  useEffect(() => {
    if (productId) {
      fetchProduct();
      fetchWarehouses();
    }
  }, [productId, fetchWarehouses]);

  useEffect(() => {
    if (!isLoading && product) {
      fetchStockOnHand();
      fetchMovements();
    }
  }, [isLoading, product, fetchStockOnHand, fetchMovements]);

  /* =======================================================
     Handle Toggle Status
     ======================================================= */

  const handleToggleStatus = async (productToToggle: ProductDetail) => {
    const isCurrentlyActive = productToToggle.is_active !== false;
    const nextStatus = !isCurrentlyActive;

    setActionLoadingId(productToToggle.id);
    try {
      await apiFetch(`/products/${productToToggle.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextStatus }),
      });
      toast.add({
        type: "success",
        description: `${productToToggle.name} ${
          isCurrentlyActive ? "deactivated" : "activated"
        } successfully.`,
      });
      setToggleActiveProduct(null);
      await fetchProduct();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to change product status.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  /* =======================================================
     Print
     ======================================================= */

  const handlePrint = () => {
    window.print();
  };

  /* =======================================================
     Calculations with Running Balance
     ======================================================= */

  const movementsWithBalance = useMemo(() => {
    let runningBalance = 0;
    return movements.map((movement) => {
      runningBalance += movement.quantity;
      return {
        ...movement,
        runningBalance,
      };
    });
  }, [movements]);

  const totalQuantityIn = useMemo(() => {
    return movements
      .filter((m) => m.quantity > 0)
      .reduce((sum, m) => sum + m.quantity, 0);
  }, [movements]);

  const totalQuantityOut = useMemo(() => {
    return movements
      .filter((m) => m.quantity < 0)
      .reduce((sum, m) => sum + Math.abs(m.quantity), 0);
  }, [movements]);

  const totalValue = useMemo(() => {
    return movements.reduce((sum, m) => sum + m.quantity * m.unit_cost, 0);
  }, [movements]);

  /* =======================================================
     Loading
     ======================================================= */

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-muted-foreground">Product not found</p>
        <Button onClick={() => router.push("/admin/products")} className="mt-4">
          Return to Products
        </Button>
      </div>
    );
  }

  const isActive = product.is_active !== false;
  const isInventory = product.is_inventory_item;

  /* =======================================================
     Page
     ======================================================= */

  return (
    <div className="space-y-6 p-6">

      {/* ===================================================
          SCREEN HEADER
          =================================================== */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between print:hidden">
        <div className="flex items-start gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push("/admin/products")}
            className="mt-1"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight">
                {product.name}
              </h1>
              <Badge
                variant="outline"
                className={
                  isActive
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
                    : "border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
                }
              >
                <span
                  className={[
                    "h-1.5",
                    "w-1.5",
                    "rounded-full",
                    isActive ? "bg-emerald-500" : "bg-zinc-400",
                  ].join(" ")}
                />
                {isActive ? "Active" : "Inactive"}
              </Badge>
              {isInventory ? (
                <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-700">
                  <Package className="h-3 w-3 mr-1" />
                  Inventory Item
                </Badge>
              ) : (
                <Badge variant="outline" className="border-zinc-200 bg-zinc-50 text-zinc-500">
                  <Package className="h-3 w-3 mr-1" />
                  Non-Inventory
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-4 mt-1 text-sm text-muted-foreground">
              <span>
                <Code className="inline h-3 w-3 mr-1" />
                SKU: {product.sku}
              </span>
              {product.barcode && (
                <span>
                  <Barcode className="inline h-3 w-3 mr-1" />
                  {product.barcode}
                </span>
              )}
              <span>
                <Box className="inline h-3 w-3 mr-1" />
                Unit: {product.unit_of_measure}
              </span>
              {product.category && (
                <span>
                  <Building2 className="inline h-3 w-3 mr-1" />
                  {product.category.name}
                </span>
              )}
              {product.tax_code && (
                <span>
                  <Receipt className="inline h-3 w-3 mr-1" />
                  Tax: {product.tax_code.code} ({product.tax_code.rate}%)
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2 shrink-0 flex-wrap">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => router.push(`/admin/products/${product.id}/edit`)}
          >
            Edit Product
          </Button>
          <Button
            variant={isActive ? "destructive" : "default"}
            onClick={() => setToggleActiveProduct(product)}
            className="gap-2"
          >
            {isActive ? (
              <>
                <XCircle className="h-4 w-4" />
                Deactivate
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Activate
              </>
            )}
          </Button>
          <Button variant="outline" onClick={handlePrint} className="gap-2">
            <Printer className="h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      {/* ===================================================
          PRINT HEADER
          =================================================== */}

      <div className="hidden print:block">
        <div className="border-b pb-4">
          <h1 className="text-2xl font-bold">PRODUCT STOCK MOVEMENT REPORT</h1>
          <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
            <div>
              <strong>Product:</strong> {product.name}
            </div>
            <div>
              <strong>SKU:</strong> {product.sku}
            </div>
            <div>
              <strong>Period:</strong> {formatDate(fromDate)} – {formatDate(toDate)}
            </div>
            <div>
              <strong>Unit:</strong> {product.unit_of_measure}
            </div>
            {selectedWarehouseId !== "all" && warehouses.find(w => String(w.id) === selectedWarehouseId) && (
              <div>
                <strong>Warehouse:</strong> {warehouses.find(w => String(w.id) === selectedWarehouseId)?.name}
                {warehouses.find(w => String(w.id) === selectedWarehouseId)?.branch_name && (
                  <> ({warehouses.find(w => String(w.id) === selectedWarehouseId)?.branch_name})</>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ===================================================
          STATS CARDS
          =================================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-emerald-500/10 p-2">
              <DollarSign className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold leading-none">
                {formatCurrency(product.selling_price)}
              </p>
              <p className="text-xs text-muted-foreground">Selling Price</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-orange-500/10 p-2">
              <DollarSign className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold leading-none">
                {formatCurrency(product.purchase_price)}
              </p>
              <p className="text-xs text-muted-foreground">Purchase Price</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-blue-500/10 p-2">
              <Warehouse className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold leading-none">
                {loadingStock ? "..." : stockOnHand.reduce((sum, s) => sum + s.quantity, 0)}
              </p>
              <p className="text-xs text-muted-foreground">Total Stock On Hand</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-purple-500/10 p-2">
              <User className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs font-medium leading-none truncate">
                {product.created_by_user?.name || "System"}
              </p>
              <p className="text-xs text-muted-foreground">Created By</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ===================================================
          STOCK BY WAREHOUSE
          =================================================== */}

      {isInventory && stockOnHand.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Stock by Warehouse</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {stockOnHand.map((stock) => (
                <div
                  key={stock.warehouse_id}
                  className="flex items-center justify-between rounded-lg border p-4"
                >
                  <div>
                    <p className="text-sm font-medium">{stock.warehouse.name}</p>
                    <p className="text-xs text-muted-foreground">{stock.warehouse.code}</p>
                  </div>
                  <Badge variant="secondary" className="text-lg font-semibold">
                    {stock.quantity} {product.unit_of_measure}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ===================================================
          STOCK MOVEMENT LEDGER
          =================================================== */}

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Stock Movement Ledger</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                All stock movements for this product during the selected period.
              </p>
            </div>

            {/* FILTERS */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end print:hidden">
              {/* Warehouse Filter */}
              <div>
                <label className="mb-1 block text-xs font-medium">Warehouse</label>
                <Select
                  value={selectedWarehouseId}
                  onValueChange={(value) => {
                    setSelectedWarehouseId(value ?? "all");
                  }}
                >
                  <SelectTrigger className="w-[220px]">
                    <SelectValue placeholder="All Warehouses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="all">All Warehouses</SelectItem>
                      {warehouses.map((warehouse) => (
                        <SelectItem key={warehouse.id} value={String(warehouse.id)}>
                          {warehouse.name}
                          {warehouse.branch_name && (
                            <span className="text-xs text-muted-foreground ml-1">
                              ({warehouse.branch_name})
                            </span>
                          )}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              {/* From Date */}
              <div>
                <label className="mb-1 block text-xs font-medium">From</label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="date"
                    value={fromDate}
                    max={toDate}
                    onChange={(event) => setFromDate(event.target.value)}
                    className="pl-9 w-[160px]"
                  />
                </div>
              </div>

              {/* To Date */}
              <div>
                <label className="mb-1 block text-xs font-medium">To</label>
                <div className="relative">
                  <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="date"
                    value={toDate}
                    min={fromDate}
                    onChange={(event) => setToDate(event.target.value)}
                    className="pl-9 w-[160px]"
                  />
                </div>
              </div>

              {/* Apply Button */}
              <Button
                onClick={fetchMovements}
                disabled={loadingMovements || !fromDate || !toDate || fromDate > toDate}
              >
                {loadingMovements ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Apply
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* MOVEMENT SUMMARY */}
          {movements.length > 0 && (
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border bg-emerald-50/50 px-4 py-3 dark:bg-emerald-950/20">
                <p className="text-xs text-muted-foreground">Total In</p>
                <p className="text-lg font-semibold text-emerald-600">
                  {totalQuantityIn} {product.unit_of_measure}
                </p>
              </div>
              <div className="rounded-lg border bg-red-50/50 px-4 py-3 dark:bg-red-950/20">
                <p className="text-xs text-muted-foreground">Total Out</p>
                <p className="text-lg font-semibold text-red-600">
                  {totalQuantityOut} {product.unit_of_measure}
                </p>
              </div>
              <div className="rounded-lg border bg-blue-50/50 px-4 py-3 dark:bg-blue-950/20">
                <p className="text-xs text-muted-foreground">Net Movement</p>
                <p className="text-lg font-semibold text-blue-600">
                  {totalQuantityIn - totalQuantityOut} {product.unit_of_measure}
                </p>
              </div>
              <div className="rounded-lg border bg-purple-50/50 px-4 py-3 dark:bg-purple-950/20">
                <p className="text-xs text-muted-foreground">Total Value</p>
                <p className="text-lg font-semibold text-purple-600">
                  {formatCurrency(totalValue)}
                </p>
              </div>
            </div>
          )}

          {/* ERROR */}
          {movementsError && (
            <div className="mb-4 rounded-lg border border-red-500/20 bg-red-500/5 px-4 py-3">
              <p className="text-sm font-medium text-red-600">Unable to load movements</p>
              <p className="mt-1 text-sm text-red-600/80">{movementsError}</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={fetchMovements}>
                Try again
              </Button>
            </div>
          )}

          {/* TABLE */}
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/40">
                  <th className="px-4 py-3 text-left font-medium">Date</th>
                  <th className="px-4 py-3 text-left font-medium">Type</th>
                  <th className="px-4 py-3 text-left font-medium">Warehouse</th>
                  <th className="px-4 py-3 text-left font-medium">Reference</th>
                  <th className="px-4 py-3 text-right font-medium">Qty In</th>
                  <th className="px-4 py-3 text-right font-medium">Qty Out</th>
                  <th className="px-4 py-3 text-right font-medium">Balance</th>
                  <th className="px-4 py-3 text-right font-medium">Unit Cost</th>
                  <th className="px-4 py-3 text-left font-medium">User</th>
                </tr>
              </thead>
              <tbody>
                {loadingMovements ? (
                  <tr>
                    <td colSpan={9} className="h-32 text-center">
                      <RefreshCw className="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
                    </td>
                  </tr>
                ) : movementsWithBalance.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="h-32 text-center text-muted-foreground">
                      No stock movements found for this period.
                    </td>
                  </tr>
                ) : (
                  movementsWithBalance.map((movement) => (
                    <tr key={movement.id} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="whitespace-nowrap px-4 py-3">
                        {formatDateTime(movement.movement_date)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={MOVEMENT_TYPE_STYLES[movement.movement_type] || ""}
                        >
                          {MOVEMENT_TYPE_LABELS[movement.movement_type] || movement.movement_type}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        {movement.warehouse?.name || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {movement.reference_type && movement.reference_id ? (
                          <span>
                            {movement.reference_type.replace("_", " ")} #{movement.reference_id}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {movement.quantity > 0 ? (
                          <span className="text-emerald-600 font-medium">{movement.quantity}</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {movement.quantity < 0 ? (
                          <span className="text-red-600 font-medium">{Math.abs(movement.quantity)}</span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-medium tabular-nums">
                        {movement.runningBalance}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(movement.unit_cost)}
                      </td>
                      <td className="px-4 py-3">
                        {movement.created_by_user?.name || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {movements.length > 0 && (
                <tfoot>
                  <tr className="border-t bg-muted/40 font-semibold">
                    <td colSpan={4} className="px-4 py-3 text-right">Totals</td>
                    <td className="px-4 py-3 text-right text-emerald-600">{totalQuantityIn}</td>
                    <td className="px-4 py-3 text-right text-red-600">{totalQuantityOut}</td>
                    <td className="px-4 py-3 text-right">{totalQuantityIn - totalQuantityOut}</td>
                    <td className="px-4 py-3 text-right">—</td>
                    <td className="px-4 py-3 text-left">—</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* PRINT FOOTER */}
          <div className="mt-8 hidden border-t pt-4 print:block">
            <div className="grid grid-cols-2 gap-8 text-sm">
              <div>
                <p className="font-medium">Prepared By</p>
                <p className="mt-8 border-t pt-1">Signature</p>
              </div>
              <div>
                <p className="font-medium">Date</p>
                <p className="mt-8 border-t pt-1">{getToday()}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ===================================================
          CONFIRM STATUS TOGGLE
          =================================================== */}

      <AlertDialog
        open={!!toggleActiveProduct}
        onOpenChange={(open) => !open && setToggleActiveProduct(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleActiveProduct?.is_active !== false ? "Deactivate" : "Activate"}{" "}
              {toggleActiveProduct?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleActiveProduct?.is_active !== false
                ? "This product will be hidden from selection until reactivated."
                : "This product will be available for selection immediately."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoadingId !== null}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (toggleActiveProduct) {
                  handleToggleStatus(toggleActiveProduct);
                }
              }}
              disabled={actionLoadingId !== null}
              className={
                toggleActiveProduct?.is_active !== false
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : toggleActiveProduct?.is_active !== false ? (
                "Deactivate"
              ) : (
                "Activate"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}