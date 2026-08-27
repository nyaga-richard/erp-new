"use client";

import { createColumnHelper } from "@tanstack/react-table";
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Eye,
  Pencil,
  Lock,
  Unlock,
  Trash2,
  Loader2,
  Calendar,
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

export type AccountingPeriod = {
  id: number;
  company_id: number;
  period_name: string;
  start_date: string;
  end_date: string;
  status: "OPEN" | "CLOSED";
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
};

export interface AccountingPeriodColumnActions {
  /**
   * View period details.
   */
  onView?: (period: AccountingPeriod) => void;

  /**
   * Edit period.
   */
  onEdit?: (period: AccountingPeriod) => void;

  /**
   * Close period.
   */
  onClose: (period: AccountingPeriod) => void;

  /**
   * Reopen period.
   */
  onReopen: (period: AccountingPeriod) => void;

  /**
   * Delete period.
   */
  onDelete: (period: AccountingPeriod) => void;

  /**
   * ID of the period currently performing
   * an asynchronous action.
   */
  actionLoadingId: number | null;
}

const columnHelper =
  createColumnHelper<DataTableFeatures, AccountingPeriod>();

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

export function getColumns(actions: AccountingPeriodColumnActions) {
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
            aria-label="Select all periods"
          />
        );
      },

      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label={`Select ${row.original.period_name}`}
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

      cell: ({ getValue }) => {
        const status = getValue();

        return (
          <Badge
            variant="outline"
            className={
              status === "OPEN"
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
                status === "OPEN" ? "bg-emerald-500" : "bg-zinc-400",
              ].join(" ")}
            />

            {status === "OPEN" ? "Open" : "Closed"}
          </Badge>
        );
      },
    }),

    /**
     * ========================================================
     * PERIOD NAME
     * ========================================================
     */

    columnHelper.accessor("period_name", {
      header: ({ column }) => (
        <SortableHeader label="Period Name" column={column} />
      ),

      sortFn: "text",

      cell: ({ row }) => {
        const period = row.original;

        return (
          <div className="flex min-w-0 flex-col">
            <span className="font-medium truncate">
              {period.period_name || "—"}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              ID: {period.id}
            </span>
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * DATE RANGE
     * ========================================================
     */

    columnHelper.accessor("start_date", {
      header: "Date Range",

      cell: ({ row }) => {
        const period = row.original;

        const formatDate = (date: string) => {
          return new Date(date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
        };

        return (
          <div className="flex flex-col text-sm">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3 text-muted-foreground" />
              {formatDate(period.start_date)}
            </span>
            <span className="text-xs text-muted-foreground">
              → {formatDate(period.end_date)}
            </span>
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * DURATION
     * ========================================================
     */

    columnHelper.accessor("start_date", {
      id: "duration",
      header: "Duration",

      cell: ({ row }) => {
        const period = row.original;

        const start = new Date(period.start_date);
        const end = new Date(period.end_date);
        const diffTime = Math.abs(end.getTime() - start.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        return (
          <Badge variant="secondary">
            {diffDays} {diffDays === 1 ? "day" : "days"}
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
        const period = row.original;

        const isOpen = period.status === "OPEN";
        const isClosed = period.status === "CLOSED";
        const isLoading = actions.actionLoadingId === period.id;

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
                    onClick={() => actions.onView?.(period)}
                    aria-label={`View ${period.period_name}`}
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

            {actions.onEdit && isOpen && (
              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => actions.onEdit?.(period)}
                    aria-label={`Edit ${period.period_name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>

                <TooltipContent>Edit period</TooltipContent>
              </Tooltip>
            )}

            {/* ================================================= */}
            {/* CLOSE / REOPEN */}
            {/* ================================================= */}

            {isOpen ? (
              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-orange-500 hover:text-orange-600"
                    disabled={isLoading}
                    onClick={() => actions.onClose(period)}
                    aria-label={`Close ${period.period_name}`}
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </Button>
                </TooltipTrigger>

                <TooltipContent>Close period</TooltipContent>
              </Tooltip>
            ) : (
              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-emerald-500 hover:text-emerald-600"
                    disabled={isLoading}
                    onClick={() => actions.onReopen(period)}
                    aria-label={`Reopen ${period.period_name}`}
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Unlock className="h-4 w-4" />
                    )}
                  </Button>
                </TooltipTrigger>

                <TooltipContent>Reopen period</TooltipContent>
              </Tooltip>
            )}

            {/* ================================================= */}
            {/* DELETE */}
            {/* ================================================= */}

            {isOpen && (
              <Tooltip>
                <TooltipTrigger>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    disabled={isLoading}
                    onClick={() => actions.onDelete(period)}
                    aria-label={`Delete ${period.period_name}`}
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </TooltipTrigger>

                <TooltipContent>Delete period</TooltipContent>
              </Tooltip>
            )}
          </div>
        );
      },
    }),
  ]);
}