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
  Calculator,
  Receipt,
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

export type TaxCode = {
  id: number;
  company_id: number;
  code: string;
  name: string;
  tax_type: string;
  rate: number;
  input_account_id: number | null;
  output_account_id: number | null;
  payable_account_id: number | null;
  is_recoverable: boolean;
  is_compound: boolean;
  effective_from: string;
  effective_to: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export interface TaxCodeColumnActions {
  /**
   * View tax code details.
   */
  onView?: (taxCode: TaxCode) => void;

  /**
   * Edit tax code.
   */
  onEdit?: (taxCode: TaxCode) => void;

  /**
   * Activate / deactivate tax code.
   */
  onToggleStatus: (taxCode: TaxCode) => void;

  /**
   * ID of the tax code currently performing
   * an asynchronous action.
   */
  actionLoadingId: number | null;
}

const columnHelper = createColumnHelper<DataTableFeatures, TaxCode>();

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

export function getColumns(actions: TaxCodeColumnActions) {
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
            aria-label="Select all tax codes"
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
     * CODE & NAME
     * ========================================================
     */

    columnHelper.accessor("code", {
      header: ({ column }) => (
        <SortableHeader label="Code" column={column} />
      ),

      sortFn: "text",

      cell: ({ row }) => {
        const taxCode = row.original;

        return (
          <div className="flex min-w-0 flex-col">
            <span className="font-mono font-medium text-sm">
              {taxCode.code || "—"}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {taxCode.name}
            </span>
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * TAX TYPE & RATE
     * ========================================================
     */

    columnHelper.accessor("tax_type", {
      header: "Type / Rate",

      cell: ({ row }) => {
        const taxCode = row.original;

        return (
          <div className="flex flex-col gap-1">
            <Badge variant="secondary" className="font-mono text-xs">
              {taxCode.tax_type || "—"}
            </Badge>
            <span className="font-medium text-emerald-600">
              {taxCode.rate}%
            </span>
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * RECOVERABLE
     * ========================================================
     */

    columnHelper.accessor("is_recoverable", {
      header: "Recoverable",

      cell: ({ getValue }) => {
        const isRecoverable = getValue();

        return (
          <Badge
            variant="outline"
            className={
              isRecoverable
                ? "border-blue-200 bg-blue-50 text-blue-700"
                : "border-zinc-200 bg-zinc-50 text-zinc-500"
            }
          >
            {isRecoverable ? "Yes" : "No"}
          </Badge>
        );
      },
    }),

    /**
     * ========================================================
     * EFFECTIVE DATES
     * ========================================================
     */

    columnHelper.accessor("effective_from", {
      header: ({ column }) => (
        <SortableHeader label="Effective" column={column} />
      ),

      cell: ({ row }) => {
        const taxCode = row.original;

        const formatDate = (date: string) => {
          return new Date(date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
        };

        return (
          <div className="flex flex-col text-sm">
            <span>From: {formatDate(taxCode.effective_from)}</span>
            {taxCode.effective_to && (
              <span className="text-xs text-muted-foreground">
                To: {formatDate(taxCode.effective_to)}
              </span>
            )}
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * COMPOUND
     * ========================================================
     */

    columnHelper.accessor("is_compound", {
      header: "Compound",

      cell: ({ getValue }) => {
        const isCompound = getValue();

        return (
          <Badge
            variant="outline"
            className={
              isCompound
                ? "border-purple-200 bg-purple-50 text-purple-700"
                : "border-zinc-200 bg-zinc-50 text-zinc-500"
            }
          >
            {isCompound ? "Yes" : "No"}
          </Badge>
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
        const taxCode = row.original;

        const active = taxCode.is_active !== false;
        const isLoading = actions.actionLoadingId === taxCode.id;

        return (
          <div className="flex items-center justify-end gap-1">
            {/* ================================================= */}
            {/* VIEW */}
            {/* ================================================= */}

            {actions.onView && (
              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => actions.onView?.(taxCode)}
                    aria-label={`View ${taxCode.name}`}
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
                <TooltipTrigger>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => actions.onEdit?.(taxCode)}
                    aria-label={`Edit ${taxCode.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>

                <TooltipContent>Edit tax code</TooltipContent>
              </Tooltip>
            )}

            {/* ================================================= */}
            {/* ACTIVATE / DEACTIVATE */}
            {/* ================================================= */}

            <Tooltip>
              <TooltipTrigger>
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
                  onClick={() => actions.onToggleStatus(taxCode)}
                  aria-label={
                    active
                      ? `Deactivate ${taxCode.name}`
                      : `Activate ${taxCode.name}`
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