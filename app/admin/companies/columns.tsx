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

export type Company = {
  id: number;

  name: string;
  legal_name: string;

  registration_number: string;
  tax_number: string;

  email: string;
  phone: string;
  address: string;

  currency_code: string;

  is_active: boolean;

  createdAt: string;
  updatedAt: string;

  createdBy: string;
  updatedBy: string;
};

export interface CompanyColumnActions {
  /**
   * View company details.
   */
  onView?: (company: Company) => void;

  /**
   * Edit company.
   */
  onEdit?: (company: Company) => void;

  /**
   * Activate / deactivate company.
   */
  onToggleStatus: (company: Company) => void;

  /**
   * ID of the company currently performing
   * an asynchronous action.
   */
  actionLoadingId: number | null;
}

const columnHelper =
  createColumnHelper<DataTableFeatures, Company>();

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
      onClick={() =>
        column.toggleSorting?.(sorted === "asc")
      }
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

export function getColumns(
  actions: CompanyColumnActions
) {
  return columnHelper.columns([
    /**
     * ========================================================
     * SELECT
     * ========================================================
     */

    columnHelper.display({
      id: "select",

      header: ({ table }) => {
        const isAll =
          table.getIsAllPageRowsSelected();

        const isSome =
          table.getIsSomePageRowsSelected();

        return (
          <Checkbox
            checked={isAll}
            indeterminate={isSome && !isAll}
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(
                !!value
              )
            }
            aria-label="Select all companies"
          />
        );
      },

      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) =>
            row.toggleSelected(!!value)
          }
          aria-label={`Select ${
            row.original.name
          }`}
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
                active
                  ? "bg-emerald-500"
                  : "bg-zinc-400",
              ].join(" ")}
            />

            {active ? "Active" : "Inactive"}
          </Badge>
        );
      },
    }),

    /**
     * ========================================================
     * COMPANY
     * ========================================================
     */

    columnHelper.accessor("name", {
      header: ({ column }) => (
        <SortableHeader
          label="Company"
          column={column}
        />
      ),

      sortFn: "text",

      cell: ({ row }) => {
        const company = row.original;

        return (
          <div className="flex min-w-0 flex-col">
            <span className="font-medium truncate">
              {company.name || "—"}
            </span>

            <span className="truncate text-xs text-muted-foreground">
              {company.legal_name || "—"}
            </span>
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * CONTACT
     * ========================================================
     */

    columnHelper.accessor("email", {
      header: "Contact",

      cell: ({ row }) => {
        const company = row.original;

        return (
          <div className="flex flex-col text-sm">
            <span className="truncate">
              {company.email || "—"}
            </span>

            <span className="text-xs text-muted-foreground">
              {company.phone || "—"}
            </span>
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * REGISTRATION
     * ========================================================
     */

    columnHelper.accessor(
      "registration_number",
      {
        header: "Registration",

        cell: ({ row }) => {
          const company = row.original;

          return (
            <div className="flex flex-col text-sm">
              <span>
                {company.registration_number || "—"}
              </span>

              <span className="text-xs text-muted-foreground">
                Tax {company.tax_number || "—"}
              </span>
            </div>
          );
        },
      }
    ),

    /**
     * ========================================================
     * ADDRESS
     * ========================================================
     */

    columnHelper.accessor("address", {
      header: "Address",

      cell: ({ getValue }) => {
        const address = getValue();

        return (
          <span className="line-clamp-1 max-w-[220px] text-sm text-muted-foreground">
            {address || "—"}
          </span>
        );
      },
    }),

    /**
     * ========================================================
     * CURRENCY
     * ========================================================
     */

    columnHelper.accessor("currency_code", {
      header: ({ column }) => (
        <SortableHeader
          label="Currency"
          column={column}
        />
      ),

      sortFn: "text",

      cell: ({ getValue }) => {
        const currency = getValue();

        return (
          <Badge
            variant="secondary"
            className="font-mono"
          >
            {currency || "—"}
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

      header: () => (
        <span className="sr-only">
          Actions
        </span>
      ),

      cell: ({ row }) => {
        const company = row.original;

        const active =
          company.is_active !== false;

        const isLoading =
          actions.actionLoadingId ===
          company.id;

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
                    onClick={() =>
                      actions.onView?.(company)
                    }
                    aria-label={`View ${company.name}`}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>

                <TooltipContent>
                  View details
                </TooltipContent>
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
                    onClick={() =>
                      actions.onEdit?.(company)
                    }
                    aria-label={`Edit ${company.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>

                <TooltipContent>
                  Edit company
                </TooltipContent>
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
                  onClick={() =>
                    actions.onToggleStatus(
                      company
                    )
                  }
                  aria-label={
                    active
                      ? `Deactivate ${company.name}`
                      : `Activate ${company.name}`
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
                {active
                  ? "Deactivate"
                  : "Activate"}
              </TooltipContent>
            </Tooltip>
          </div>
        );
      },
    }),
  ]);
}