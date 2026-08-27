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
  ChevronRight,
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

export type ProductCategory = {
  id: number;
  company_id: number;
  code: string;
  name: string;
  parent_category_id: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
};

export interface ProductCategoryColumnActions {
  /**
   * View category details.
   */
  onView?: (category: ProductCategory) => void;

  /**
   * Edit category.
   */
  onEdit?: (category: ProductCategory) => void;

  /**
   * Activate / deactivate category.
   */
  onToggleStatus: (category: ProductCategory) => void;

  /**
   * View children of this category.
   */
  onViewChildren?: (category: ProductCategory) => void;

  /**
   * ID of the category currently performing
   * an asynchronous action.
   */
  actionLoadingId: number | null;
}

const columnHelper = createColumnHelper<DataTableFeatures, ProductCategory>();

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

export function getColumns(actions: ProductCategoryColumnActions) {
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
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
            aria-label="Select all categories"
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
     * CODE
     * ========================================================
     */

    columnHelper.accessor("code", {
      header: ({ column }) => (
        <SortableHeader label="Code" column={column} />
      ),

      sortFn: "text",

      cell: ({ getValue }) => {
        const code = getValue();

        return (
          <Badge variant="secondary" className="font-mono">
            {code || "—"}
          </Badge>
        );
      },
    }),

    /**
     * ========================================================
     * CATEGORY NAME
     * ========================================================
     */

    columnHelper.accessor("name", {
      header: ({ column }) => (
        <SortableHeader label="Category Name" column={column} />
      ),

      sortFn: "text",

      cell: ({ row }) => {
        const category = row.original;

        return (
          <div className="flex min-w-0 flex-col">
            <span className="font-medium truncate">
              {category.name || "—"}
            </span>
            {category.parent_category_id && (
              <span className="truncate text-xs text-muted-foreground">
                Subcategory
              </span>
            )}
          </div>
        );
      },
    }),

    /**
     * ========================================================
     * PARENT CATEGORY
     * ========================================================
     */

    columnHelper.accessor("parent_category_id", {
      header: ({ column }) => (
        <SortableHeader label="Parent Category" column={column} />
      ),

      sortFn: (rowA, rowB) => {
        const a = rowA.original.parent_category_id ?? -1;
        const b = rowB.original.parent_category_id ?? -1;
        return a - b;
      },

      cell: ({ row, table }) => {
        const category = row.original;
        const allCategories = table.options.data as ProductCategory[];

        if (!category.parent_category_id) {
          return (
            <span className="text-sm text-muted-foreground">—</span>
          );
        }

        const parent = allCategories.find(
          (c) => c.id === category.parent_category_id
        );

        return (
          <span className="text-sm">{parent?.name || `Category ${category.parent_category_id}`}</span>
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
        const category = row.original;

        const active = category.is_active !== false;

        const isLoading = actions.actionLoadingId === category.id;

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
                    onClick={() => actions.onView?.(category)}
                    aria-label={`View ${category.name}`}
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
                    onClick={() => actions.onEdit?.(category)}
                    aria-label={`Edit ${category.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>

                <TooltipContent>Edit category</TooltipContent>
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
                  onClick={() => actions.onToggleStatus(category)}
                  aria-label={
                    active
                      ? `Deactivate ${category.name}`
                      : `Activate ${category.name}`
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