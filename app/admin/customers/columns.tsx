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
 * Customer type
 * ============================================================ */

export interface Customer {
  id: number;
  company_id: number;

  customer_code: string;
  customer_name: string;

  phone?: string | null;
  email?: string | null;
  address?: string | null;
  tax_number?: string | null;

  credit_limit: number;
  credit_days: number;

  status: "ACTIVE" | "BLOCKED" | "INACTIVE";

  receivable_account_id?: number | null;

  created_at?: string;
  updated_at?: string;
}

/* ============================================================
 * Status styles
 * ============================================================ */

const STATUS_STYLES: Record<Customer["status"], string> = {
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

type CustomerCellContext = CellContext<
  DataTableFeatures,
  Customer
>;

/* ============================================================
 * Column actions
 * ============================================================ */

interface GetColumnsArgs {
  actionLoadingId: number | null;

  onChangeStatus: (
    customer: Customer,
    status: Customer["status"]
  ) => void;

  onView: (customer: Customer) => void;

  onEdit: (customer: Customer) => void;

  onDelete: (customer: Customer) => void;
}

/* ============================================================
 * Customer columns
 * ============================================================ */

export function getColumns({
  actionLoadingId,
  onChangeStatus,
  onView,
  onEdit,
  onDelete,
}: GetColumnsArgs): ColumnDef<DataTableFeatures, Customer>[] {
  return [
    /* --------------------------------------------------------
     * Customer Code
     * -------------------------------------------------------- */

    {
      accessorKey: "customer_code",
      header: "Code",

      cell: ({ row }: CustomerCellContext) => (
        <span className="font-mono text-sm text-muted-foreground">
          {row.original.customer_code}
        </span>
      ),
    },

    /* --------------------------------------------------------
     * Customer
     * -------------------------------------------------------- */

    {
      accessorKey: "customer_name",
      header: "Customer",

      cell: ({ row }: CustomerCellContext) => (
        <div className="min-w-0">
          <p className="truncate font-medium">
            {row.original.customer_name}
          </p>

          {row.original.tax_number && (
            <p className="truncate text-xs text-muted-foreground">
              Tax ID: {row.original.tax_number}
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

      cell: ({ row }: CustomerCellContext) => (
        <div className="min-w-0 text-sm">
          {row.original.email && (
            <p className="truncate">
              {row.original.email}
            </p>
          )}

          {row.original.phone && (
            <p className="truncate text-muted-foreground">
              {row.original.phone}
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
     * Credit Limit
     * -------------------------------------------------------- */

    {
      accessorKey: "credit_limit",
      header: "Credit Limit",

      cell: ({ row }: CustomerCellContext) => (
        <span className="tabular-nums">
          {Number(
            row.original.credit_limit ?? 0
          ).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </span>
      ),
    },

    /* --------------------------------------------------------
     * Credit Days
     * -------------------------------------------------------- */

    {
      accessorKey: "credit_days",
      header: "Credit Days",

      cell: ({ row }: CustomerCellContext) => (
        <span className="tabular-nums">
          {row.original.credit_days ?? 0}
        </span>
      ),
    },

    /* --------------------------------------------------------
     * Status
     * -------------------------------------------------------- */

    {
      accessorKey: "status",
      header: "Status",

      cell: ({ row }: CustomerCellContext) => {
        const status: Customer["status"] = row.original.status;

        return (
          <Badge
            variant="outline"
            className={STATUS_STYLES[status]}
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

      cell: ({ row }: CustomerCellContext) => {
        const customer = row.original;

        const isLoading =
          actionLoadingId === customer.id;

        return (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger >
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  disabled={isLoading}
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
                  onClick={() => onView(customer)}
                >
                  View
                </DropdownMenuItem>

                {/* Edit */}

                <DropdownMenuItem
                  onClick={() => onEdit(customer)}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                {/* Set Active */}

                {customer.status !== "ACTIVE" && (
                  <DropdownMenuItem
                    onClick={() =>
                      onChangeStatus(
                        customer,
                        "ACTIVE"
                      )
                    }
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    Set Active
                  </DropdownMenuItem>
                )}

                {/* Block */}

                {customer.status !== "BLOCKED" && (
                  <DropdownMenuItem
                    onClick={() =>
                      onChangeStatus(
                        customer,
                        "BLOCKED"
                      )
                    }
                  >
                    <Ban className="mr-2 h-4 w-4" />
                    Block
                  </DropdownMenuItem>
                )}

                {/* Set Inactive */}

                {customer.status !== "INACTIVE" && (
                  <DropdownMenuItem
                    onClick={() =>
                      onChangeStatus(
                        customer,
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
                  onClick={() => onDelete(customer)}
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