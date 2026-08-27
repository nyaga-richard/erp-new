"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";

import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Package,
  Plus,
  Warehouse as WarehouseHeaderIcon,
  XCircle,
} from "lucide-react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { getColumns, type Warehouse } from "./columns";
import { DataTable } from "@/components/data-table";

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
 * Branch summary
 * ============================================================ */

interface BranchSummary {
  id: number;
  company_id: number;
  code: string;
  name: string;
  address?: string | null;
  phone?: string | null;
  is_active?: boolean;
}

/* ============================================================
 * Status action copy
 * ============================================================ */

const TOGGLE_ACTION_COPY = {
  activate: {
    verb: "activate",
    description:
      "This warehouse will be marked active again and can be used for inventory operations.",
  },

  deactivate: {
    verb: "deactivate",
    description:
      "This warehouse will be marked inactive and should no longer be used for new inventory operations.",
  },
};

/* ============================================================
 * Warehouses Page
 * ============================================================ */

export default function WarehousesPage() {
  const params = useParams<{
    id: string;
    branch_id: string;
  }>();

  const router = useRouter();

  const companyId = params.id;
  const branchId = params.branch_id;

  const [branch, setBranch] =
    useState<BranchSummary | null>(null);

  const [warehouses, setWarehouses] =
    useState<Warehouse[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<string>("all");

  const [createOpen, setCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const [editTarget, setEditTarget] =
    useState<Warehouse | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [toggleTarget, setToggleTarget] =
    useState<Warehouse | null>(null);

  const [deleteTarget, setDeleteTarget] =
    useState<Warehouse | null>(null);

  const [actionLoadingId, setActionLoadingId] =
    useState<number | null>(null);

  /* ==========================================================
   * Fetch branch + warehouses
   * ========================================================== */

  const fetchData = useCallback(async () => {
    if (!companyId || !branchId) {
      // Params not resolved yet (or route is missing a
      // segment) — stop the skeleton instead of leaving
      // isLoading stuck true forever with no feedback.
      console.warn(
        "WarehousesPage: missing companyId or branchId from route params",
        { companyId, branchId }
      );
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);

      const [branchData, warehouseData] = await Promise.all([
        apiFetch<BranchSummary>(
          `/companies/${companyId}/branches/${branchId}`
        ),

        apiFetch<Warehouse[]>(
          `/branches/${branchId}/warehouses`
        ),
      ]);

      /**
       * Normalize PostgreSQL numeric IDs. BIGINT/SERIAL8
       * columns are returned as strings by node-postgres,
       * so ids need to be coerced here for downstream
       * comparisons (actionLoadingId matching, row keys,
       * dialog state) to stay type-consistent.
       */
      const normalizedBranch: BranchSummary | null =
        branchData
          ? {
              ...branchData,
              id: Number((branchData as any).id),
              company_id: Number(
                branchData.company_id
              ),
            }
          : null;

      const rawList = Array.isArray(warehouseData)
        ? warehouseData
        : [];

      const normalizedWarehouses: Warehouse[] = rawList.map(
        (warehouse: any) => ({
          ...warehouse,
          id: Number(warehouse.id),
          branch_id: Number(warehouse.branch_id),
        })
      );

      setBranch(normalizedBranch);
      setWarehouses(normalizedWarehouses);
    } catch (error: any) {
      console.error(
        "Failed to fetch warehouse data:",
        error
      );

      toast.add({
        type: "error",
        title: "Error",
        description:
          error?.message ||
          "Failed to fetch warehouses.",
      });
    } finally {
      setIsLoading(false);
    }
  }, [companyId, branchId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  /* ==========================================================
   * Filtering
   * ========================================================== */

  const filteredWarehouses = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const safeString = (value: unknown): string =>
      String(value ?? "").toLowerCase();

    return warehouses.filter((warehouse) => {
      const matchesQuery =
        !query ||
        safeString(warehouse.code).includes(query) ||
        safeString(warehouse.name).includes(query);

      const isActive = warehouse.is_active !== false;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && isActive) ||
        (statusFilter === "inactive" && !isActive);

      return matchesQuery && matchesStatus;
    });
  }, [warehouses, searchQuery, statusFilter]);

  const isFiltered =
    searchQuery.trim() !== "" || statusFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  /* ==========================================================
   * Statistics
   * ========================================================== */

  const stats = useMemo(() => {
    const active = warehouses.filter(
      (warehouse) => warehouse.is_active !== false
    ).length;

    return {
      total: warehouses.length,
      active,
      inactive: warehouses.length - active,
    };
  }, [warehouses]);

  /* ==========================================================
   * Create warehouse
   * ========================================================== */

  const handleCreateWarehouse = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!branchId) {
      return;
    }

    const form = e.currentTarget;
    const formData = new FormData(form);

    const code = String(formData.get("code") ?? "")
      .trim()
      .toUpperCase();

    const name = String(
      formData.get("name") ?? ""
    ).trim();

    if (!code) {
      toast.add({
        type: "error",
        description: "Warehouse code is required.",
      });
      return;
    }

    if (!name) {
      toast.add({
        type: "error",
        description: "Warehouse name is required.",
      });
      return;
    }

    setIsCreating(true);

    try {
      await apiFetch(
        `/branches/${branchId}/warehouses`,
        {
          method: "POST",
          body: JSON.stringify({ code, name }),
        }
      );

      toast.add({
        type: "success",
        description: "Warehouse created successfully.",
      });

      form.reset();
      setCreateOpen(false);

      await fetchData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err.message || "Failed to create warehouse.",
      });
    } finally {
      setIsCreating(false);
    }
  };

  /* ==========================================================
   * Edit warehouse
   * ========================================================== */

  const handleSaveEdit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!editTarget || !branchId) {
      return;
    }

    const formData = new FormData(e.currentTarget);

    const code = String(formData.get("code") ?? "")
      .trim()
      .toUpperCase();

    const name = String(
      formData.get("name") ?? ""
    ).trim();

    if (!code) {
      toast.add({
        type: "error",
        description: "Warehouse code is required.",
      });
      return;
    }

    if (!name) {
      toast.add({
        type: "error",
        description: "Warehouse name is required.",
      });
      return;
    }

    setIsSaving(true);

    try {
      await apiFetch(
        `/branches/${branchId}/warehouses/${editTarget.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ code, name }),
        }
      );

      toast.add({
        type: "success",
        description: "Warehouse updated successfully.",
      });

      setEditTarget(null);

      await fetchData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err.message || "Failed to update warehouse.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  /* ==========================================================
   * Toggle status
   * ========================================================== */

  const handleConfirmToggle = async () => {
    if (!toggleTarget || !branchId) {
      return;
    }

    const isCurrentlyActive =
      toggleTarget.is_active !== false;

    const nextAction = isCurrentlyActive
      ? "deactivate"
      : "activate";

    setActionLoadingId(toggleTarget.id);

    try {
      await apiFetch(
        `/branches/${branchId}/warehouses/${toggleTarget.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            is_active: !isCurrentlyActive,
          }),
        }
      );

      toast.add({
        type: "success",
        description: `${toggleTarget.name} ${TOGGLE_ACTION_COPY[nextAction].verb}d successfully.`,
      });

      setToggleTarget(null);

      await fetchData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err.message ||
          "Failed to change warehouse status.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  /* ==========================================================
   * Delete warehouse
   * ========================================================== */

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !branchId) {
      return;
    }

    setActionLoadingId(deleteTarget.id);

    try {
      await apiFetch(
        `/branches/${branchId}/warehouses/${deleteTarget.id}`,
        {
          method: "DELETE",
        }
      );

      toast.add({
        type: "success",
        description: `${deleteTarget.name} deleted successfully.`,
      });

      setDeleteTarget(null);

      await fetchData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err.message || "Failed to delete warehouse.",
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

        onEdit: (warehouse) => setEditTarget(warehouse),

        onToggleStatus: (warehouse) =>
          setToggleTarget(warehouse),

        onDelete: (warehouse) =>
          setDeleteTarget(warehouse),
      }),
    [actionLoadingId]
  );

  /* ==========================================================
   * Navigation
   * ========================================================== */

  const handleBack = () => {
    if (companyId) {
      router.push(
        `/admin/companies/${companyId}/branches`
      );
    } else {
      router.back();
    }
  };

  /* ==========================================================
   * Render
   * ========================================================== */

  const toggleCopy = toggleTarget
    ? TOGGLE_ACTION_COPY[
        toggleTarget.is_active !== false
          ? "deactivate"
          : "activate"
      ]
    : null;

  return (
    <TooltipProvider>
      <div className="space-y-6">

        {/* ====================================================
         * Back button
         * ==================================================== */}

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="-ml-2 gap-1.5 text-muted-foreground hover:text-foreground"
          onClick={handleBack}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {branch?.name || "branches"}
        </Button>

        {/* ====================================================
         * Header
         * ==================================================== */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <WarehouseHeaderIcon className="h-5 w-5 text-muted-foreground" />

              <h1 className="text-2xl font-bold tracking-tight">
                Warehouses
              </h1>
            </div>

            <p className="mt-1 text-sm text-muted-foreground">
              Manage{" "}
              {branch?.name
                ? `${branch.name}'s`
                : "this branch's"}{" "}
              warehouses and storage locations.
            </p>
          </div>

          {/* ==================================================
           * Create Warehouse Dialog
           * ================================================== */}

          <Dialog
            open={createOpen}
            onOpenChange={setCreateOpen}
          >
            <DialogTrigger>
              <Button className="gap-2 shrink-0">
                <Plus className="h-4 w-4" />
                Add Warehouse
              </Button>
            </DialogTrigger>

            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  Create Warehouse
                </DialogTitle>

                <DialogDescription>
                  Add a new warehouse to{" "}
                  {branch?.name || "this branch"}.
                </DialogDescription>
              </DialogHeader>

              <FieldSet>
                <form onSubmit={handleCreateWarehouse}>
                  <FieldGroup>

                    {/* Code / Name */}

                    <Field>
                      <FieldLabel htmlFor="warehouse-code">
                        Warehouse code
                      </FieldLabel>

                      <Input
                        id="warehouse-code"
                        name="code"
                        autoComplete="off"
                        placeholder="WH-001"
                        required
                        disabled={isCreating}
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="warehouse-name">
                        Warehouse name
                      </FieldLabel>

                      <Input
                        id="warehouse-name"
                        name="name"
                        autoComplete="off"
                        placeholder="Main Warehouse"
                        required
                        disabled={isCreating}
                      />
                    </Field>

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
                            Creating Warehouse...
                          </>
                        ) : (
                          <>
                            <Plus className="h-4 w-4" />
                            Create Warehouse
                          </>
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

          {/* Total */}

          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-primary/10 p-2">
                <Package className="h-5 w-5 text-primary" />
              </div>

              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.total}
                </p>

                <p className="text-xs text-muted-foreground">
                  Total warehouses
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
            data={filteredWarehouses}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by code or warehouse name..."
            isFiltered={isFiltered}
            onResetFilters={resetFilters}
            filters={[
              {
                key: "status",
                placeholder: "Status",
                value: statusFilter,
                onValueChange: setStatusFilter,
                options: [
                  { label: "All statuses", value: "all" },
                  { label: "Active", value: "active" },
                  { label: "Inactive", value: "inactive" },
                ],
              },
            ]}
          />
        )}
      </div>

      {/* ======================================================
       * Edit warehouse
       * ====================================================== */}

      <Dialog
        open={!!editTarget}
        onOpenChange={(open) => {
          if (!open && !isSaving) {
            setEditTarget(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Warehouse</DialogTitle>

            <DialogDescription>
              Update {editTarget?.name || "warehouse"}{" "}
              details.
            </DialogDescription>
          </DialogHeader>

          {editTarget && (
            <FieldSet>
              <form onSubmit={handleSaveEdit}>
                <FieldGroup>
                  <Field>
                    <FieldLabel htmlFor="edit-warehouse-code">
                      Warehouse code
                    </FieldLabel>

                    <Input
                      id="edit-warehouse-code"
                      name="code"
                      defaultValue={editTarget.code}
                      autoComplete="off"
                      required
                      disabled={isSaving}
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="edit-warehouse-name">
                      Warehouse name
                    </FieldLabel>

                    <Input
                      id="edit-warehouse-name"
                      name="name"
                      defaultValue={editTarget.name}
                      autoComplete="off"
                      required
                      disabled={isSaving}
                    />
                  </Field>

                  <Field orientation="horizontal">
                    <Button
                      type="submit"
                      className="gap-2 px-5"
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </Button>
                  </Field>
                </FieldGroup>
              </form>
            </FieldSet>
          )}
        </DialogContent>
      </Dialog>

      {/* ======================================================
       * Confirm status toggle
       * ====================================================== */}

      <AlertDialog
        open={!!toggleTarget}
        onOpenChange={(open) => {
          if (!open && actionLoadingId === null) {
            setToggleTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleCopy &&
                `${
                  toggleCopy.verb[0].toUpperCase() +
                  toggleCopy.verb.slice(1)
                } ${toggleTarget?.name}?`}
            </AlertDialogTitle>

            <AlertDialogDescription>
              {toggleCopy?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={actionLoadingId !== null}
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={handleConfirmToggle}
              disabled={actionLoadingId !== null}
              className={
                toggleTarget?.is_active !== false
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : toggleTarget?.is_active !== false ? (
                "Deactivate"
              ) : (
                "Activate"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ======================================================
       * Confirm delete
       * ====================================================== */}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && actionLoadingId === null) {
            setDeleteTarget(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleteTarget?.name}?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This permanently removes the warehouse. If
              it is referenced by inventory or other
              transactions, the system may prevent
              deletion.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={actionLoadingId !== null}
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={actionLoadingId !== null}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}