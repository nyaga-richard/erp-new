"use client";

import { createColumnHelper } from "@tanstack/react-table";
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Eye,
  Pencil,
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Truck,
  Package,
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

export type PurchaseOrder = {
  discount_amount: number;
  id: number;
  company_id: number;
  branch_id: number;
  supplier_id: number;
  po_number: string;
  po_date: string;
  expected_date: string | null;
  warehouse_id: number;
  status: string;
  subtotal: number;
  tax_total: number;
  total: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
  supplier?: { id: number; supplier_name: string; supplier_code: string };
  branch?: { id: number; name: string; code: string };
  warehouse?: { id: number; name: string; code: string };
  lines?: PurchaseOrderLine[];
};

export type PurchaseOrderLine = {
  id: number;
  purchase_order_id: number;
  product_id: number;
  quantity: number;
  unit_cost: number;
  discount_amount: number;
  tax_code_id: number | null;
  tax_rate: number;
  tax_amount: number;
  line_total: number;
  batch_number: string | null;
  expiry_date: string | null;
  created_at: string;
  product?: { id: number; name: string; sku: string };
  tax_code?: { id: number; code: string; name: string; rate: number };
};

export interface PurchaseOrderColumnActions {
  onView?: (po: PurchaseOrder) => void;
  onEdit?: (po: PurchaseOrder) => void;
}

const columnHelper = createColumnHelper<DataTableFeatures, PurchaseOrder>();

/**
 * ============================================================
 * STATUS BADGE
 * ============================================================
 */

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20",
  SUBMITTED: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  APPROVED: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  PARTIALLY_RECEIVED: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  RECEIVED: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  CANCELLED: "bg-red-500/10 text-red-600 border-red-500/20",
  CLOSED: "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
};

const STATUS_ICONS: Record<string, any> = {
  DRAFT: FileText,
  SUBMITTED: Clock,
  APPROVED: CheckCircle2,
  PARTIALLY_RECEIVED: Truck,
  RECEIVED: Package,
  CANCELLED: XCircle,
  CLOSED: AlertCircle,
};

function StatusBadge({ status }: { status: string }) {
  const Icon = STATUS_ICONS[status] || FileText;
  return (
    <Badge variant="outline" className={STATUS_STYLES[status] || ""}>
      <Icon className="h-3 w-3 mr-1" />
      {status.replace("_", " ")}
    </Badge>
  );
}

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

export function getColumns(actions: PurchaseOrderColumnActions) {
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
            aria-label="Select all purchase orders"
          />
        );
      },

      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label={`Select ${row.original.po_number}`}
        />
      ),
    }),

    /**
     * ========================================================
     * STATUS
     * ========================================================
     */

    columnHelper.accessor("status", {
      header: "Status",

      cell: ({ getValue }) => <StatusBadge status={getValue()} />,
    }),

    /**
     * ========================================================
     * PO NUMBER & SUPPLIER
     * ========================================================
     */

    columnHelper.accessor("po_number", {
      header: ({ column }) => (
        <SortableHeader label="PO Number" column={column} />
      ),

      sortFn: "text",

      cell: ({ row }) => {
        const po = row.original;

        return (
          <div className="flex min-w-0 flex-col">
            <span className="font-mono font-medium text-sm">
              {po.po_number}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {po.supplier?.supplier_name || "—"}
            </span>
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * BRANCH & WAREHOUSE
     * ========================================================
     */

    columnHelper.accessor("branch_id", {
      header: "Branch/Warehouse",

      cell: ({ row }) => {
        const po = row.original;

        return (
          <div className="flex flex-col gap-0.5">
            <span className="text-sm">
              {po.branch?.name || "—"}
            </span>
            <span className="text-xs text-muted-foreground">
              {po.warehouse?.name || "—"}
            </span>
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * DATES
     * ========================================================
     */

    columnHelper.accessor("po_date", {
      header: ({ column }) => (
        <SortableHeader label="Dates" column={column} />
      ),

      cell: ({ row }) => {
        const po = row.original;

        const formatDate = (date: string) => {
          return new Date(date).toLocaleDateString(undefined, {
            month: "short",
            day: "2-digit",
            year: "numeric",
          });
        };

        return (
          <div className="flex flex-col gap-0.5">
            <span className="text-sm">
              PO: {formatDate(po.po_date)}
            </span>
            {po.expected_date && (
              <span className="text-xs text-muted-foreground">
                Expected: {formatDate(po.expected_date)}
              </span>
            )}
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * TOTALS
     * ========================================================
     */

    columnHelper.accessor("total", {
      header: ({ column }) => (
        <SortableHeader label="Total" column={column} />
      ),

      cell: ({ row }) => {
        const po = row.original;

        const formatCurrency = (amount: number) => {
          return new Intl.NumberFormat("en-US", {
            style: "currency",
            currency: "USD",
          }).format(amount);
        };

        return (
          <div className="flex flex-col">
            <span className="font-medium text-emerald-600">
              {formatCurrency(po.total)}
            </span>
            <span className="text-xs text-muted-foreground">
              Tax: {formatCurrency(po.tax_total)}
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
        const po = row.original;

        return (
          <div className="flex items-center justify-end gap-1">
            {/* VIEW */}
            {actions.onView && (
              <Tooltip>
                <TooltipTrigger >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => actions.onView?.(po)}
                    aria-label={`View ${po.po_number}`}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>View details</TooltipContent>
              </Tooltip>
            )}

            {/* EDIT - Only for DRAFT status */}
            {actions.onEdit && po.status === "DRAFT" && (
              <Tooltip>
                <TooltipTrigger >
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => actions.onEdit?.(po)}
                    aria-label={`Edit ${po.po_number}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Edit purchase order</TooltipContent>
              </Tooltip>
            )}
          </div>
        );
      },
    }),
  ]);
}