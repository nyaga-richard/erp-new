"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";

import {
  Ban,
  CheckCircle2,
  Loader2,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { getColumns, type Supplier } from "./columns";
import { DataTable } from "../../../components/data-table";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from "@/components/ui/field";

import { Input } from "@/components/ui/input";

/* ============================================================
 * Status action copy
 * ============================================================ */

const STATUS_ACTION_COPY: Record<
  Supplier["status"],
  {
    verb: string;
    description: string;
  }
> = {
  ACTIVE: {
    verb: "activate",
    description:
      "This supplier will be available for new transactions again.",
  },

  BLOCKED: {
    verb: "block",
    description:
      "This supplier will be prevented from new transactions until unblocked.",
  },

  INACTIVE: {
    verb: "deactivate",
    description:
      "This supplier will be marked inactive.",
  },
};

/* ============================================================
 * Suppliers Page
 * ============================================================ */

export default function SuppliersPage() {
  const router = useRouter();

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [statusChange, setStatusChange] = useState<{
    supplier: Supplier;
    nextStatus: Supplier["status"];
  } | null>(null);

  const [deleteSupplier, setDeleteSupplier] =
    useState<Supplier | null>(null);

  const [actionLoadingId, setActionLoadingId] =
    useState<number | null>(null);

  const [isCreating, setIsCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  /* ==========================================================
   * Fetch suppliers
   * ========================================================== */

  const fetchSuppliers = async () => {
    try {
      setIsLoading(true);

      const fetched = await apiFetch<Supplier[]>("/suppliers");

      const rawList = Array.isArray(fetched)
        ? fetched
        : [];

      /**
       * Normalize PostgreSQL numeric IDs and numeric fields.
       */
      const list: Supplier[] = rawList.map(
        (supplier: any) => ({
          ...supplier,

          id: Number(supplier.id),

          company_id: Number(
            supplier.company_id
          ),

          payment_terms_days: Number(
            supplier.payment_terms_days ?? 0
          ),

          payable_account_id:
            supplier.payable_account_id ===
              null ||
            supplier.payable_account_id ===
              undefined
              ? null
              : Number(
                  supplier.payable_account_id
                ),
        })
      );

      setSuppliers(list);
    } catch (error: any) {
      console.error(
        "Failed to fetch suppliers:",
        error
      );

      toast.add({
        type: "error",
        title: "Error",
        description:
          error?.message ||
          "Failed to fetch suppliers.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  /* ==========================================================
   * Filtering
   * ========================================================== */

  const filteredSuppliers = useMemo(() => {
    const query =
      searchQuery.trim().toLowerCase();

    const safeString = (
      value: unknown
    ): string =>
      String(value ?? "").toLowerCase();

    return suppliers.filter((supplier) => {
      const matchesQuery =
        !query ||
        safeString(
          supplier.supplier_code
        ).includes(query) ||
        safeString(
          supplier.supplier_name
        ).includes(query) ||
        safeString(
          supplier.email
        ).includes(query) ||
        safeString(
          supplier.phone
        ).includes(query) ||
        safeString(
          supplier.tax_number
        ).includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        supplier.status.toLowerCase() ===
          statusFilter;

      return (
        matchesQuery &&
        matchesStatus
      );
    });
  }, [
    suppliers,
    searchQuery,
    statusFilter,
  ]);

  const isFiltered =
    searchQuery.trim() !== "" ||
    statusFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  /* ==========================================================
   * Statistics
   * ========================================================== */

  const stats = useMemo(() => {
    const active = suppliers.filter(
      (supplier) =>
        supplier.status === "ACTIVE"
    ).length;

    const blocked = suppliers.filter(
      (supplier) =>
        supplier.status === "BLOCKED"
    ).length;

    const inactive = suppliers.filter(
      (supplier) =>
        supplier.status === "INACTIVE"
    ).length;

    return {
      total: suppliers.length,
      active,
      blocked,
      inactive,
    };
  }, [suppliers]);

  /* ==========================================================
   * Create supplier
   * ========================================================== */

  const handleCreateSupplier = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);

    setIsCreating(true);

    try {
      const payload = {
        supplierCode: String(
          formData.get("supplierCode") ||
            ""
        ).trim(),

        supplierName: String(
          formData.get("supplierName") ||
            ""
        ).trim(),

        phone:
          String(
            formData.get("phone") || ""
          ).trim() || null,

        email:
          String(
            formData.get("email") || ""
          ).trim() || null,

        address:
          String(
            formData.get("address") ||
              ""
          ).trim() || null,

        taxNumber:
          String(
            formData.get("taxNumber") ||
              ""
          ).trim() || null,

        paymentTermsDays: Number(
          formData.get(
            "paymentTermsDays"
          ) || 0
        ),
      };

      await apiFetch("/suppliers", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description:
          "Supplier created successfully.",
      });

      form.reset();

      setCreateOpen(false);

      await fetchSuppliers();
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err.message ||
          "Failed to create supplier.",
      });
    } finally {
      setIsCreating(false);
    }
  };

  /* ==========================================================
   * Status change
   * ========================================================== */

  const handleConfirmStatusChange =
    async () => {
      if (!statusChange) return;

      const {
        supplier,
        nextStatus,
      } = statusChange;

      setActionLoadingId(
        supplier.id
      );

      try {
        await apiFetch(
          `/suppliers/${supplier.id}/status`,
          {
            method: "PATCH",
            body: JSON.stringify({
              status: nextStatus,
            }),
          }
        );

        toast.add({
          type: "success",
          description: `${
            supplier.supplier_name
          } ${
            STATUS_ACTION_COPY[
              nextStatus
            ].verb
          }d successfully.`,
        });

        setStatusChange(null);

        await fetchSuppliers();
      } catch (err: any) {
        toast.add({
          type: "error",
          description:
            err.message ||
            "Failed to change supplier status.",
        });
      } finally {
        setActionLoadingId(null);
      }
    };

  /* ==========================================================
   * Delete supplier
   * ========================================================== */

  const handleConfirmDelete =
    async () => {
      if (!deleteSupplier) return;

      setActionLoadingId(
        deleteSupplier.id
      );

      try {
        await apiFetch(
          `/suppliers/${deleteSupplier.id}`,
          {
            method: "DELETE",
          }
        );

        toast.add({
          type: "success",
          description: `${
            deleteSupplier.supplier_name
          } deleted successfully.`,
        });

        setDeleteSupplier(null);

        await fetchSuppliers();
      } catch (err: any) {
        toast.add({
          type: "error",
          description:
            err.message ||
            "Failed to delete supplier.",
        });
      } finally {
        setActionLoadingId(null);
      }
    };

  /* ==========================================================
   * Columns
   * ========================================================== */

  const columns = useMemo(
    () =>
      getColumns({
        actionLoadingId,

        onChangeStatus: (
          supplier,
          nextStatus
        ) =>
          setStatusChange({
            supplier,
            nextStatus,
          }),

        onView: (supplier) =>
          router.push(
            `/admin/suppliers/${supplier.id}`
          ),

        onEdit: (supplier) =>
          router.push(
            `/admin/suppliers/${supplier.id}`
          ),

        onDelete: (supplier) =>
          setDeleteSupplier(
            supplier
          ),
      }),
    [actionLoadingId, router]
  );

  /* ==========================================================
   * Render
   * ========================================================== */

  return (
    <TooltipProvider>
      <div className="space-y-6">

        {/* ====================================================
         * Header
         * ==================================================== */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Supplier Management
            </h1>

            <p className="text-sm text-muted-foreground">
              Manage suppliers, their contact
              details, payment terms, and
              status.
            </p>
          </div>

          {/* ==================================================
           * Create Supplier Dialog
           * ================================================== */}

          <Dialog
            open={createOpen}
            onOpenChange={setCreateOpen}
          >
            <DialogTrigger>
              <Button className="gap-2 shrink-0">
                <UserPlus className="h-4 w-4" />
                Add New Supplier
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  Create Supplier
                </DialogTitle>

                <DialogDescription>
                  Add a new supplier. A payable
                  account will be created
                  automatically for them.
                </DialogDescription>
              </DialogHeader>

              <FieldSet>
                <form
                  onSubmit={
                    handleCreateSupplier
                  }
                >
                  <FieldGroup>

                    {/* Code / Name */}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="supplierCode">
                          Supplier Code
                        </FieldLabel>

                        <Input
                          id="supplierCode"
                          name="supplierCode"
                          autoComplete="off"
                          placeholder="SUP-001"
                          required
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="supplierName">
                          Supplier Name
                        </FieldLabel>

                        <Input
                          id="supplierName"
                          name="supplierName"
                          autoComplete="off"
                          placeholder="ABC Suppliers Ltd"
                          required
                        />
                      </Field>
                    </div>

                    {/* Email / Phone */}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="email">
                          Email
                        </FieldLabel>

                        <Input
                          id="email"
                          name="email"
                          type="email"
                          autoComplete="off"
                          placeholder="accounts@supplier.com"
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="phone">
                          Phone
                        </FieldLabel>

                        <Input
                          id="phone"
                          name="phone"
                          autoComplete="off"
                          placeholder="+254 700 000000"
                        />
                      </Field>
                    </div>

                    {/* Address / Tax */}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="address">
                          Address
                        </FieldLabel>

                        <Input
                          id="address"
                          name="address"
                          autoComplete="off"
                          placeholder="123 Main St, Nairobi"
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="taxNumber">
                          Tax Number
                        </FieldLabel>

                        <Input
                          id="taxNumber"
                          name="taxNumber"
                          autoComplete="off"
                          placeholder="P000111222A"
                        />
                      </Field>
                    </div>

                    {/* Payment Terms */}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="paymentTermsDays">
                          Payment Terms
                        </FieldLabel>

                        <Input
                          id="paymentTermsDays"
                          name="paymentTermsDays"
                          type="number"
                          min="0"
                          step="1"
                          defaultValue="0"
                        />

                        <p className="text-xs text-muted-foreground">
                          Number of days before
                          supplier payment is due.
                        </p>
                      </Field>
                    </div>

                    {/* Submit */}

                    <Field orientation="horizontal">
                      <Button
                        type="submit"
                        className="gap-2 px-5"
                        disabled={isCreating}
                      >
                        {isCreating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Creating Supplier...
                          </>
                        ) : (
                          "Create Supplier"
                        )}
                      </Button>
                    </Field>

                  </FieldGroup>
                </form>
              </FieldSet>
            </DialogContent>
          </Dialog>
        </div>

        {/* ====================================================
         * Statistics
         * ==================================================== */}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {/* Total */}

          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-primary/10 p-2">
                <Users className="h-5 w-5 text-primary" />
              </div>

              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.total}
                </p>

                <p className="text-xs text-muted-foreground">
                  Total suppliers
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Active */}

          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-emerald-500/10 p-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>

              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.active}
                </p>

                <p className="text-xs text-muted-foreground">
                  Active
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Blocked */}

          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-red-500/10 p-2">
                <Ban className="h-5 w-5 text-red-600" />
              </div>

              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.blocked}
                </p>

                <p className="text-xs text-muted-foreground">
                  Blocked
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Inactive */}

          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-zinc-500/10 p-2">
                <XCircle className="h-5 w-5 text-zinc-500" />
              </div>

              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.inactive}
                </p>

                <p className="text-xs text-muted-foreground">
                  Inactive
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ====================================================
         * Table
         * ==================================================== */}

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-full max-w-xs" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={filteredSuppliers}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by name, code, email, or phone..."
            isFiltered={isFiltered}
            onResetFilters={resetFilters}
            filters={[
              {
                key: "status",
                placeholder: "Status",
                value: statusFilter,
                onValueChange:
                  setStatusFilter,
                options: [
                  {
                    label: "All statuses",
                    value: "all",
                  },
                  {
                    label: "Active",
                    value: "active",
                  },
                  {
                    label: "Blocked",
                    value: "blocked",
                  },
                  {
                    label: "Inactive",
                    value: "inactive",
                  },
                ],
              },
            ]}
          />
        )}
      </div>

      {/* ======================================================
       * Confirm status change
       * ====================================================== */}

      <AlertDialog
        open={!!statusChange}
        onOpenChange={(open) =>
          !open &&
          setStatusChange(null)
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusChange &&
                `${
                  STATUS_ACTION_COPY[
                    statusChange
                      .nextStatus
                  ].verb[0].toUpperCase() +
                  STATUS_ACTION_COPY[
                    statusChange
                      .nextStatus
                  ].verb.slice(1)
                } ${
                  statusChange.supplier
                    .supplier_name
                }?`}
            </AlertDialogTitle>

            <AlertDialogDescription>
              {statusChange &&
                STATUS_ACTION_COPY[
                  statusChange.nextStatus
                ].description}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={
                actionLoadingId !== null
              }
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleConfirmStatusChange
              }
              disabled={
                actionLoadingId !== null
              }
              className={
                statusChange?.nextStatus ===
                "BLOCKED"
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Confirm"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ======================================================
       * Confirm delete
       * ====================================================== */}

      <AlertDialog
        open={!!deleteSupplier}
        onOpenChange={(open) =>
          !open &&
          setDeleteSupplier(null)
        }
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete{" "}
              {deleteSupplier?.supplier_code}{" "}
              —{" "}
              {
                deleteSupplier?.supplier_name
              }
              ?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This supplier cannot be deleted
              if they are referenced by
              existing accounting
              transactions.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={
                actionLoadingId !== null
              }
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleConfirmDelete
              }
              disabled={
                actionLoadingId !== null
              }
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Delete Supplier"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}