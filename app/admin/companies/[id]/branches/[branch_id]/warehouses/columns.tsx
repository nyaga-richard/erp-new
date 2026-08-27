"use client";

import {
  type CellContext,
  type ColumnDef,
} from "@tanstack/react-table";

import { Button } from "@/components/ui/button";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  CheckCircle2,
  Loader2,
  MoreHorizontal,
  Pencil,
  Power,
  Trash2,
  XCircle,
} from "lucide-react";

import type { DataTableFeatures } from "@/components/data-table-features";

/* ============================================================
 * Warehouse type
 * ============================================================ */

export interface Warehouse {
  id: number;
  branch_id: number;

  code: string;
  name: string;

  is_active?: boolean;

  created_at?: string;
  updated_at?: string;

  created_by?: number | null;
  updated_by?: number | null;
}

/* ============================================================
 * Cell context
 * ============================================================ */

type WarehouseCellContext = CellContext<
  DataTableFeatures,
  Warehouse
>;

/* ============================================================
 * Column actions
 * ============================================================ */

interface GetColumnsArgs {
  actionLoadingId: number | null;

  onEdit: (
    warehouse: Warehouse
  ) => void;

  onToggleStatus: (
    warehouse: Warehouse
  ) => void;

  onDelete: (
    warehouse: Warehouse
  ) => void;
}

/* ============================================================
 * Warehouse columns
 * ============================================================ */

export function getColumns({
  actionLoadingId,
  onEdit,
  onToggleStatus,
  onDelete,
}: GetColumnsArgs): ColumnDef<
  DataTableFeatures,
  Warehouse
>[] {
  return [
    /* --------------------------------------------------------
     * Code
     * -------------------------------------------------------- */

    {
      accessorKey: "code",

      header: "Code",

      cell: ({
        row,
      }: WarehouseCellContext) => (
        <div className="font-medium">
          {row.original.code}
        </div>
      ),
    },

    /* --------------------------------------------------------
     * Warehouse
     * -------------------------------------------------------- */

    {
      accessorKey: "name",

      header: "Warehouse",

      cell: ({
        row,
      }: WarehouseCellContext) => (
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-muted">
            <WarehouseIcon />
          </div>

          <div className="min-w-0">
            <div className="truncate font-medium">
              {row.original.name}
            </div>
          </div>
        </div>
      ),
    },

    /* --------------------------------------------------------
     * Status
     * -------------------------------------------------------- */

    {
      accessorKey: "is_active",

      header: "Status",

      cell: ({
        row,
      }: WarehouseCellContext) => {
        const isActive =
          row.original.is_active !== false;

        return (
          <div>
            {isActive ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-500/10 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                <XCircle className="h-3.5 w-3.5" />
                Inactive
              </span>
            )}
          </div>
        );
      },
    },

    /* --------------------------------------------------------
     * Created
     * -------------------------------------------------------- */

    {
      accessorKey: "created_at",

      header: "Created",

      cell: ({
        row,
      }: WarehouseCellContext) => {
        const value = row.original.created_at;

        if (!value) {
          return (
            <span className="text-muted-foreground">
              —
            </span>
          );
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
          return (
            <span className="text-muted-foreground">
              —
            </span>
          );
        }

        return (
          <span className="text-sm text-muted-foreground">
            {date.toLocaleDateString()}
          </span>
        );
      },
    },

    /* --------------------------------------------------------
     * Actions
     * -------------------------------------------------------- */

    {
      id: "actions",

      header: "",

      enableSorting: false,
      enableHiding: false,

      cell: ({
        row,
      }: WarehouseCellContext) => {
        const warehouse = row.original;

        const isActive =
          warehouse.is_active !== false;

        const isLoading =
          actionLoadingId === warehouse.id;

        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  disabled={isLoading}
                  aria-label={`Actions for ${warehouse.name}`}
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MoreHorizontal className="h-4 w-4" />
                  )}
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-44"
              >

                {/* Edit */}

                <DropdownMenuItem
                  onClick={() =>
                    onEdit(warehouse)
                  }
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>

                {/* Activate / Deactivate */}

                <DropdownMenuItem
                  onClick={() =>
                    onToggleStatus(warehouse)
                  }
                >
                  <Power className="mr-2 h-4 w-4" />
                  {isActive
                    ? "Deactivate"
                    : "Activate"}
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                {/* Delete */}

                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() =>
                    onDelete(warehouse)
                  }
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>

              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];
}

/* ============================================================
 * Warehouse icon
 * ============================================================
 *
 * Kept separate so the column definition stays readable.
 */

function WarehouseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 text-muted-foreground"
      aria-hidden="true"
    >
      <path d="M3 21h18" />
      <path d="M5 21V8l7-4 7 4v13" />
      <path d="M9 21v-5h6v5" />
      <path d="M9 10h.01" />
      <path d="M12 10h.01" />
      <path d="M15 10h.01" />
    </svg>
  );
}