"use client";

import { createColumnHelper } from "@tanstack/react-table";
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Eye,
  Pencil,
  Power,
  PowerOff,
  Loader2,
  Package,
  PackageOpen,
} from "lucide-react";

import { type DataTableFeatures } from "@/components/data-table-features";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type Product = {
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
};

export interface ProductColumnActions {
  /**
   * View product details.
   */
  onView?: (product: Product) => void;

  /**
   * Edit product.
   */
  onEdit?: (product: Product) => void;

  /**
   * Activate / deactivate product.
   */
  onToggleStatus: (product: Product) => void;

  /**
   * ID of the product currently performing
   * an asynchronous action.
   */
  actionLoadingId: number | null;
}

const columnHelper = createColumnHelper<DataTableFeatures, Product>();

/**
 * ============================================================
 * SORTABLE HEADER
 * ============================================================
 */

function SortableHeader({
  label,
  column,
}: {
  label: string;
  column: any;
}) {
  const sorted = column.getIsSorted?.();

  return (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-3 h-8 gap-1.5 font-medium text-muted-foreground hover:text-foreground"
      onClick={() => column.toggleSorting?.(sorted === "asc")}
    >
      {label}

      {sorted === "asc" ? (
        <ArrowUp className="h-3.5 w-3.5" />
      ) : sorted === "desc" ? (
        <ArrowDown className="h-3.5 w-3.5" />
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />
      )}
    </Button>
  );
}

/**
 * ============================================================
 * COLUMNS
 * ============================================================
 */

export function getColumns(actions: ProductColumnActions) {
  return columnHelper.columns([
    /**
     * ========================================================
     * SELECT
     * ========================================================
     */

    columnHelper.display({
      id: "select",

      header: ({ table }) => {
        const isAll = table.getIsAllPageRowsSelected();
        const isSome = table.getIsSomePageRowsSelected();

        return (
          <Checkbox
            checked={isAll}
            indeterminate={isSome && !isAll}
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(!!value)
            }
            aria-label="Select all products"
          />
        );
      },

      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label={`Select ${row.original.name}`}
        />
      ),
    }),

    /**
     * ========================================================
     * STATUS
     * ========================================================
     */

    columnHelper.accessor("is_active", {
      header: "Status",

      cell: ({ getValue }) => {
        const active = getValue() !== false;

        return (
          <Badge
            variant="outline"
            className={
              active
                ? [
                    "gap-1.5",
                    "border-emerald-200",
                    "bg-emerald-50",
                    "text-emerald-700",
                    "dark:border-emerald-900",
                    "dark:bg-emerald-950",
                    "dark:text-emerald-400",
                  ].join(" ")
                : [
                    "gap-1.5",
                    "border-zinc-200",
                    "bg-zinc-50",
                    "text-zinc-500",
                    "dark:border-zinc-800",
                    "dark:bg-zinc-900",
                  ].join(" ")
            }
          >
            <span
              className={[
                "h-1.5",
                "w-1.5",
                "rounded-full",
                active ? "bg-emerald-500" : "bg-zinc-400",
              ].join(" ")}
            />

            {active ? "Active" : "Inactive"}
          </Badge>
        );
      },
    }),

    /**
     * ========================================================
     * PRODUCT INFO
     * ========================================================
     */

    columnHelper.accessor("name", {
      header: ({ column }) => (
        <SortableHeader label="Product" column={column} />
      ),

      sortFn: "text",

      cell: ({ row }) => {
        const product = row.original;

        return (
          <div className="flex min-w-0 flex-col">
            <span className="font-medium truncate">
              {product.name || "—"}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              SKU: {product.sku}
              {product.barcode && ` • ${product.barcode}`}
            </span>
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * CATEGORY
     * ========================================================
     */

    columnHelper.accessor("category_id", {
      header: ({ column }) => (
        <SortableHeader label="Category" column={column} />
      ),

      sortFn: (rowA, rowB) => {
        const a = rowA.original.category?.name || "";
        const b = rowB.original.category?.name || "";
        return a.localeCompare(b);
      },

      cell: ({ row }) => {
        const product = row.original;

        return (
          <span className="text-sm">
            {product.category?.name || "—"}
          </span>
        );
      },
    }),

    /**
     * ========================================================
     * TAX CODE
     * ========================================================
     */

    columnHelper.accessor("tax_code_id", {
      header: ({ column }) => (
        <SortableHeader label="Tax Code" column={column} />
      ),

      sortFn: (rowA, rowB) => {
        const a = rowA.original.tax_code?.code || "";
        const b = rowB.original.tax_code?.code || "";
        return a.localeCompare(b);
      },

      cell: ({ row }) => {
        const product = row.original;

        if (!product.tax_code) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        return (
          <Badge variant="secondary" className="font-mono text-xs">
            {product.tax_code.code} ({product.tax_code.rate}%)
          </Badge>
        );
      },
    }),

    /**
     * ========================================================
     * UNIT & TYPE
     * ========================================================
     */

    columnHelper.accessor("unit_of_measure", {
      header: "Unit/Type",

      cell: ({ row }) => {
        const product = row.original;

        return (
          <div className="flex flex-col gap-1">
            <Badge variant="secondary" className="font-mono text-xs">
              {product.unit_of_measure || "UNIT"}
            </Badge>
            {product.is_inventory_item ? (
              <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-700 text-xs">
                <Package className="h-3 w-3 mr-1" />
                Inventory
              </Badge>
            ) : (
              <Badge variant="outline" className="border-zinc-200 bg-zinc-50 text-zinc-500 text-xs">
                <PackageOpen className="h-3 w-3 mr-1" />
                Non-Inventory
              </Badge>
            )}
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * PRICES
     * ========================================================
     */

    columnHelper.accessor("selling_price", {
      header: ({ column }) => (
        <SortableHeader label="Prices" column={column} />
      ),

      cell: ({ row }) => {
        const product = row.original;

        const formatCurrency = (amount: number) => {
          return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
          }).format(amount);
        };

        return (
          <div className="flex flex-col text-sm">
            <span className="font-medium text-emerald-600">
              {formatCurrency(product.selling_price)}
            </span>
            <span className="text-xs text-muted-foreground">
              Cost: {formatCurrency(product.purchase_price)}
            </span>
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * ACTIONS
     * ========================================================
     */

    columnHelper.display({
      id: "actions",

      header: () => <span className="sr-only">Actions</span>,

      cell: ({ row }) => {
        const product = row.original;

        const active = product.is_active !== false;
        const isLoading = actions.actionLoadingId === product.id;

        return (
          <div className="flex items-center justify-end gap-1">
            {/* ================================================= */}
            {/* VIEW */}
            {/* ================================================= */}

            {actions.onView && (
              <Tooltip>
                <TooltipTrigger >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => actions.onView?.(product)}
                    aria-label={`View ${product.name}`}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>

                <TooltipContent>View details</TooltipContent>
              </Tooltip>
            )}

            {/* ================================================= */}
            {/* EDIT */}
            {/* ================================================= */}

            {actions.onEdit && (
              <Tooltip>
                <TooltipTrigger >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => actions.onEdit?.(product)}
                    aria-label={`Edit ${product.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>

                <TooltipContent>Edit product</TooltipContent>
              </Tooltip>
            )}

            {/* ================================================= */}
            {/* ACTIVATE / DEACTIVATE */}
            {/* ================================================= */}

            <Tooltip>
              <TooltipTrigger >
                <Button
                  variant="ghost"
                  size="icon"
                  className={[
                    "h-8 w-8",
                    active
                      ? "text-destructive hover:text-destructive"
                      : "text-emerald-600 hover:text-emerald-600",
                  ].join(" ")}
                  disabled={isLoading}
                  onClick={() => actions.onToggleStatus(product)}
                  aria-label={
                    active
                      ? `Deactivate ${product.name}`
                      : `Activate ${product.name}`
                  }
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : active ? (
                    <PowerOff className="h-4 w-4" />
                  ) : (
                    <Power className="h-4 w-4" />
                  )}
                </Button>
              </TooltipTrigger>

              <TooltipContent>
                {active ? "Deactivate" : "Activate"}
              </TooltipContent>
            </Tooltip>
          </div>
        );
      },
    }),
  ]);
}