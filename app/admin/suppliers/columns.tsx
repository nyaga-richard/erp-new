"use client";

import {
  type CellContext,
  type ColumnDef,
} from "@tanstack/react-table";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  Ban,
  CheckCircle2,
  Loader2,
  MoreHorizontal,
  Pencil,
  Trash2,
  XCircle,
} from "lucide-react";

import type { DataTableFeatures } from "@/components/data-table-features";

/* ============================================================
 * Supplier type
 * ============================================================ */

export interface Supplier {
  id: number;
  company_id: number;

  supplier_code: string;
  supplier_name: string;

  phone?: string | null;
  email?: string | null;
  address?: string | null;
  tax_number?: string | null;

  payment_terms_days: number;

  status:
    | "ACTIVE"
    | "BLOCKED"
    | "INACTIVE";

  payable_account_id?: number | null;

  created_by?: number | null;
  updated_by?: number | null;

  created_at?: string;
  updated_at?: string;
}

/* ============================================================
 * Status styles
 * ============================================================ */

const STATUS_STYLES: Record<
  Supplier["status"],
  string
> = {
  ACTIVE:
    "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/10",

  BLOCKED:
    "bg-red-500/10 text-red-600 hover:bg-red-500/10",

  INACTIVE:
    "bg-zinc-500/10 text-zinc-500 hover:bg-zinc-500/10",
};

/* ============================================================
 * Cell context
 * ============================================================ */

type SupplierCellContext = CellContext<
  DataTableFeatures,
  Supplier
>;

/* ============================================================
 * Column actions
 * ============================================================ */

interface GetColumnsArgs {
  actionLoadingId: number | null;

  onChangeStatus: (
    supplier: Supplier,
    status: Supplier["status"]
  ) => void;

  onView: (
    supplier: Supplier
  ) => void;

  onEdit: (
    supplier: Supplier
  ) => void;

  onDelete: (
    supplier: Supplier
  ) => void;
}

/* ============================================================
 * Supplier columns
 * ============================================================ */

export function getColumns({
  actionLoadingId,
  onChangeStatus,
  onView,
  onEdit,
  onDelete,
}: GetColumnsArgs): ColumnDef<
  DataTableFeatures,
  Supplier
>[] {
  return [
    /* --------------------------------------------------------
     * Supplier Code
     * -------------------------------------------------------- */

    {
      accessorKey:
        "supplier_code",

      header: "Code",

      cell: ({
        row,
      }: SupplierCellContext) => (
        <span className="font-mono text-sm text-muted-foreground">
          {
            row.original
              .supplier_code
          }
        </span>
      ),
    },

    /* --------------------------------------------------------
     * Supplier
     * -------------------------------------------------------- */

    {
      accessorKey:
        "supplier_name",

      header: "Supplier",

      cell: ({
        row,
      }: SupplierCellContext) => (
        <div className="min-w-0">
          <p className="truncate font-medium">
            {
              row.original
                .supplier_name
            }
          </p>

          {row.original
            .tax_number && (
            <p className="truncate text-xs text-muted-foreground">
              Tax ID:{" "}
              {
                row.original
                  .tax_number
              }
            </p>
          )}
        </div>
      ),
    },

    /* --------------------------------------------------------
     * Contact
     * -------------------------------------------------------- */

    {
      id: "contact",

      header: "Contact",

      cell: ({
        row,
      }: SupplierCellContext) => (
        <div className="min-w-0 text-sm">
          {row.original.email && (
            <p className="truncate">
              {
                row.original.email
              }
            </p>
          )}

          {row.original.phone && (
            <p className="truncate text-muted-foreground">
              {
                row.original.phone
              }
            </p>
          )}

          {!row.original.email &&
            !row.original.phone && (
              <span className="text-muted-foreground">
                —
              </span>
            )}
        </div>
      ),
    },

    /* --------------------------------------------------------
     * Payment Terms
     * -------------------------------------------------------- */

    {
      accessorKey:
        "payment_terms_days",

      header: "Payment Terms",

      cell: ({
        row,
      }: SupplierCellContext) => {
        const days = Number(
          row.original
            .payment_terms_days ?? 0
        );

        return (
          <span className="tabular-nums">
            {days === 0
              ? "Immediate"
              : `${days} days`}
          </span>
        );
      },
    },

    /* --------------------------------------------------------
     * Payable Account
     * -------------------------------------------------------- */

    {
      accessorKey:
        "payable_account_id",

      header: "Payable Account",

      cell: ({
        row,
      }: SupplierCellContext) => (
        <span className="font-mono text-sm text-muted-foreground">
          {row.original
            .payable_account_id
            ? `#${row.original.payable_account_id}`
            : "—"}
        </span>
      ),
    },

    /* --------------------------------------------------------
     * Status
     * -------------------------------------------------------- */

    {
      accessorKey: "status",

      header: "Status",

      cell: ({
        row,
      }: SupplierCellContext) => {
        const status: Supplier["status"] =
          row.original.status;

        return (
          <Badge
            variant="outline"
            className={
              STATUS_STYLES[status]
            }
          >
            {status}
          </Badge>
        );
      },
    },

    /* --------------------------------------------------------
     * Actions
     * -------------------------------------------------------- */

    {
      id: "actions",

      header: "",

      cell: ({
        row,
      }: SupplierCellContext) => {
        const supplier =
          row.original;

        const isLoading =
          actionLoadingId ===
          supplier.id;

        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  disabled={
                    isLoading
                  }
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <MoreHorizontal className="h-4 w-4" />
                  )}
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end">

                {/* View */}

                <DropdownMenuItem
                  onClick={() =>
                    onView(supplier)
                  }
                >
                  View
                </DropdownMenuItem>

                {/* Edit */}

                <DropdownMenuItem
                  onClick={() =>
                    onEdit(supplier)
                  }
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                {/* Active */}

                {supplier.status !==
                  "ACTIVE" && (
                  <DropdownMenuItem
                    onClick={() =>
                      onChangeStatus(
                        supplier,
                        "ACTIVE"
                      )
                    }
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Set Active
                  </DropdownMenuItem>
                )}

                {/* Block */}

                {supplier.status !==
                  "BLOCKED" && (
                  <DropdownMenuItem
                    onClick={() =>
                      onChangeStatus(
                        supplier,
                        "BLOCKED"
                      )
                    }
                  >
                    <Ban className="mr-2 h-4 w-4" />
                    Block
                  </DropdownMenuItem>
                )}

                {/* Inactive */}

                {supplier.status !==
                  "INACTIVE" && (
                  <DropdownMenuItem
                    onClick={() =>
                      onChangeStatus(
                        supplier,
                        "INACTIVE"
                      )
                    }
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Set Inactive
                  </DropdownMenuItem>
                )}

                <DropdownMenuSeparator />

                {/* Delete */}

                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={() =>
                    onDelete(supplier)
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