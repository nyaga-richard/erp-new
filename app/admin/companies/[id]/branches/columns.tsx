"use client";

import { createColumnHelper } from "@tanstack/react-table";
import {
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Pencil,
  Power,
  PowerOff,
  Trash2,
  Loader2,
  Landmark,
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
import { PathParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";

export type Branch = {
  id: number;
  companyId: number;
  code: string;
  name: string;
  address: string;
  phone: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
};

export interface BranchColumnActions {
  /**
   * Company ID is required to construct:
   *
   * /admin/companies/:companyId/branches/:branchId/warehouses
   */
  companyId: string;

  onEdit: (branch: Branch) => void;
  onToggleStatus: (branch: Branch) => void;
  onDelete: (branch: Branch) => void;

  /**
   * Optional callback if you prefer navigation to be
   * handled by the page instead of directly here.
   */
  onViewWarehouses?: (branch: Branch) => void;

  actionLoadingId: number | null;
}

const columnHelper = createColumnHelper<DataTableFeatures, Branch>();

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

export function getColumns(actions: BranchColumnActions) {
  return columnHelper.columns([
    /**
     * ============================================================
     * SELECT
     * ============================================================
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
            aria-label="Select all"
          />
        );
      },

      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) =>
            row.toggleSelected(!!value)
          }
          aria-label="Select row"
        />
      ),
    }),

    /**
     * ============================================================
     * STATUS
     * ============================================================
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
                ? "gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
                : "gap-1.5 border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
            }
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                active
                  ? "bg-emerald-500"
                  : "bg-zinc-400"
              }`}
            />

            {active ? "Active" : "Inactive"}
          </Badge>
        );
      },
    }),

    /**
     * ============================================================
     * CODE
     * ============================================================
     */
    columnHelper.accessor("code", {
      header: ({ column }) => (
        <SortableHeader
          label="Code"
          column={column}
        />
      ),

      sortFn: "text",

      cell: ({ getValue }) => (
        <Badge
          variant="secondary"
          className="font-mono"
        >
          {getValue()}
        </Badge>
      ),
    }),

    /**
     * ============================================================
     * BRANCH
     * ============================================================
     */
    columnHelper.accessor("name", {
      header: ({ column }) => (
        <SortableHeader
          label="Branch"
          column={column}
        />
      ),

      sortFn: "text",

      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">
            {row.original.name}
          </span>

          <span className="line-clamp-1 max-w-[280px] text-xs text-muted-foreground">
            {row.original.address || "—"}
          </span>
        </div>
      ),
    }),

    /**
     * ============================================================
     * PHONE
     * ============================================================
     */
    columnHelper.accessor("phone", {
      header: "Phone",

      cell: ({ getValue }) => (
        <span className="text-sm">
          {getValue() || "—"}
        </span>
      ),
    }),

    /**
     * ============================================================
     * ACTIONS
     * ============================================================
     */
    columnHelper.display({
      id: "actions",

      header: () => (
        <span className="sr-only">
          Actions
        </span>
      ),

      cell: ({ row }) => {
        const branch = row.original;

        const isLoading =
          actions.actionLoadingId === branch.id;

        const active =
          branch.is_active !== false;

        /**
         * Construct the nested warehouse route.
         *
         * Example:
         *
         * /admin/companies/5/branches/12/warehouses
         */
        console.log(actions.companyId);
        const warehousesUrl =
          `/admin/companies/${actions.companyId}` +
          `/branches/${branch.id}/warehouses`;

        return (
          <div className="flex items-center justify-end gap-1">
            {/* ================================================= */}
            {/* VIEW WAREHOUSES */}
            {/* ================================================= */}

            <Tooltip>
              <TooltipTrigger >
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    if (actions.onViewWarehouses) {
                      actions.onViewWarehouses(branch);
                      return;
                    }

                    window.location.href =
                      warehousesUrl;
                  }}
                >
                  <Landmark className="h-4 w-4" />
                </Button>
              </TooltipTrigger>

              <TooltipContent>
                View warehouses
              </TooltipContent>
            </Tooltip>

            {/* ================================================= */}
            {/* EDIT */}
            {/* ================================================= */}

            <Tooltip>
              <TooltipTrigger >
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() =>
                    actions.onEdit(branch)
                  }
                >
                  <Pencil className="h-4 w-4" />
                </Button>
              </TooltipTrigger>

              <TooltipContent>
                Edit branch
              </TooltipContent>
            </Tooltip>

            {/* ================================================= */}
            {/* ACTIVATE / DEACTIVATE */}
            {/* ================================================= */}

            <Tooltip>
              <TooltipTrigger >
                <Button
                  variant="ghost"
                  size="icon"
                  className={`h-8 w-8 ${
                    active
                      ? "text-destructive hover:text-destructive"
                      : "text-emerald-600 hover:text-emerald-600"
                  }`}
                  disabled={isLoading}
                  onClick={() =>
                    actions.onToggleStatus(branch)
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

            {/* ================================================= */}
            {/* DELETE */}
            {/* ================================================= */}

            <Tooltip>
              <TooltipTrigger >
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={() =>
                    actions.onDelete(branch)
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>

              <TooltipContent>
                Delete branch
              </TooltipContent>
            </Tooltip>
          </div>
        );
      },
    }),
  ]);
}