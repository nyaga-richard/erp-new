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
import { getColumns, type Customer } from "./columns";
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

const STATUS_ACTION_COPY: Record<
  Customer["status"],
  { verb: string; description: string }
> = {
  ACTIVE: {
    verb: "activate",
    description: "This customer will be available for new transactions again.",
  },
  BLOCKED: {
    verb: "block",
    description:
      "This customer will be prevented from new transactions until unblocked.",
  },
  INACTIVE: {
    verb: "deactivate",
    description: "This customer will be marked inactive.",
  },
};

export default function CustomersPage() {
  const router = useRouter();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [statusChange, setStatusChange] = useState<{
    customer: Customer;
    nextStatus: Customer["status"];
  } | null>(null);

  const [deleteCustomer, setDeleteCustomer] =
    useState<Customer | null>(null);

  const [actionLoadingId, setActionLoadingId] =
    useState<number | null>(null);

  const [isCreating, setIsCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  /**
   * -------------------------------------------------------
   * Fetch customers
   * -------------------------------------------------------
   */

  const fetchCustomers = async () => {
    try {
      setIsLoading(true);

      const fetched = await apiFetch<Customer[]>("/customers");

      const rawList = Array.isArray(fetched) ? fetched : [];

      /**
       * Postgres BIGINT/SERIAL8 id columns are returned as
       * strings by node-postgres. Normalize to numbers up
       * front so every id comparison downstream (row keys,
       * actionLoadingId matching, dialog state, etc.) works
       * consistently.
       */
      const list: Customer[] = rawList.map((customer: any) => ({
        ...customer,
        id: Number(customer.id),
        company_id: Number(customer.company_id),
        credit_limit: Number(customer.credit_limit ?? 0),
        credit_days: Number(customer.credit_days ?? 0),
        receivable_account_id:
          customer.receivable_account_id === null ||
          customer.receivable_account_id === undefined
            ? null
            : Number(customer.receivable_account_id),
      }));

      setCustomers(list);
    } catch (error: any) {
      console.error("Failed to fetch customers:", error);

      toast.add({
        type: "error",
        title: "Error",
        description:
          error?.message || "Failed to fetch customers.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  /**
   * -------------------------------------------------------
   * Filtering
   * -------------------------------------------------------
   */

  const filteredCustomers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const safeString = (value: unknown): string =>
      String(value ?? "").toLowerCase();

    return customers.filter((customer) => {
      const matchesQuery =
        !query ||
        safeString(customer.customer_code).includes(query) ||
        safeString(customer.customer_name).includes(query) ||
        safeString(customer.email).includes(query) ||
        safeString(customer.phone).includes(query) ||
        safeString(customer.tax_number).includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        customer.status.toLowerCase() === statusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [customers, searchQuery, statusFilter]);

  const isFiltered =
    searchQuery.trim() !== "" || statusFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  /**
   * -------------------------------------------------------
   * Statistics
   * -------------------------------------------------------
   */

  const stats = useMemo(() => {
    const active = customers.filter(
      (c) => c.status === "ACTIVE"
    ).length;

    const blocked = customers.filter(
      (c) => c.status === "BLOCKED"
    ).length;

    const inactive = customers.filter(
      (c) => c.status === "INACTIVE"
    ).length;

    return {
      total: customers.length,
      active,
      blocked,
      inactive,
    };
  }, [customers]);

  /**
   * -------------------------------------------------------
   * Create
   * -------------------------------------------------------
   */

  const handleCreateCustomer = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);

    setIsCreating(true);

    try {
      const payload = {
        customerCode: String(
          formData.get("customerCode") || ""
        ).trim(),

        customerName: String(
          formData.get("customerName") || ""
        ).trim(),

        phone:
          String(formData.get("phone") || "").trim() || null,

        email:
          String(formData.get("email") || "").trim() || null,

        address:
          String(formData.get("address") || "").trim() ||
          null,

        taxNumber:
          String(formData.get("taxNumber") || "").trim() ||
          null,

        creditLimit: Number(
          formData.get("creditLimit") || 0
        ),

        creditDays: Number(
          formData.get("creditDays") || 0
        ),
      };

      await apiFetch("/customers", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description: "Customer created successfully.",
      });

      form.reset();
      setCreateOpen(false);

      await fetchCustomers();
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err.message || "Failed to create customer.",
      });
    } finally {
      setIsCreating(false);
    }
  };

  /**
   * -------------------------------------------------------
   * Status change
   * -------------------------------------------------------
   */

  const handleConfirmStatusChange = async () => {
    if (!statusChange) return;

    const { customer, nextStatus } = statusChange;

    setActionLoadingId(customer.id);

    try {
      await apiFetch(`/customers/${customer.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });

      toast.add({
        type: "success",
        description: `${customer.customer_name} ${STATUS_ACTION_COPY[nextStatus].verb}d successfully.`,
      });

      setStatusChange(null);

      await fetchCustomers();
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err.message || "Failed to change customer status.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  /**
   * -------------------------------------------------------
   * Delete
   * -------------------------------------------------------
   */

  const handleConfirmDelete = async () => {
    if (!deleteCustomer) return;

    setActionLoadingId(deleteCustomer.id);

    try {
      await apiFetch(`/customers/${deleteCustomer.id}`, {
        method: "DELETE",
      });

      toast.add({
        type: "success",
        description: `${deleteCustomer.customer_name} deleted successfully.`,
      });

      setDeleteCustomer(null);

      await fetchCustomers();
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err.message || "Failed to delete customer.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  /**
   * -------------------------------------------------------
   * Columns
   * -------------------------------------------------------
   */

  const columns = useMemo(
    () =>
      getColumns({
        actionLoadingId,
        onChangeStatus: (customer, nextStatus) =>
          setStatusChange({ customer, nextStatus }),
        onView: (customer) =>
          router.push(`/admin/customers/${customer.id}`),
        onEdit: (customer) =>
          router.push(`/admin/customers/${customer.id}`),
        onDelete: (customer) => setDeleteCustomer(customer),
      }),
    [actionLoadingId]
  );

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Customer Management
            </h1>

            <p className="text-sm text-muted-foreground">
              Manage customers, their contact details, credit
              terms, and status.
            </p>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger>
              <Button className="gap-2 shrink-0">
                <UserPlus className="h-4 w-4" />
                Add New Customer
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Customer</DialogTitle>
                <DialogDescription>
                  Add a new customer. A receivable account will
                  be created automatically for them.
                </DialogDescription>
              </DialogHeader>

              <FieldSet>
                <form onSubmit={handleCreateCustomer}>
                  <FieldGroup>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="customerCode">
                          Customer Code
                        </FieldLabel>
                        <Input
                          id="customerCode"
                          name="customerCode"
                          autoComplete="off"
                          placeholder="CUST-001"
                          required
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="customerName">
                          Customer Name
                        </FieldLabel>
                        <Input
                          id="customerName"
                          name="customerName"
                          autoComplete="off"
                          placeholder="Acme Traders Ltd"
                          required
                        />
                      </Field>
                    </div>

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
                          placeholder="billing@acme.com"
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

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="creditLimit">
                          Credit Limit
                        </FieldLabel>
                        <Input
                          id="creditLimit"
                          name="creditLimit"
                          type="number"
                          min="0"
                          step="0.01"
                          defaultValue="0"
                        />
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="creditDays">
                          Credit Days
                        </FieldLabel>
                        <Input
                          id="creditDays"
                          name="creditDays"
                          type="number"
                          min="0"
                          step="1"
                          defaultValue="0"
                        />
                      </Field>
                    </div>

                    <Field orientation="horizontal">
                      <Button
                        type="submit"
                        className="gap-2 px-5"
                        disabled={isCreating}
                      >
                        {isCreating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Creating Customer...
                          </>
                        ) : (
                          "Create Customer"
                        )}
                      </Button>
                    </Field>
                  </FieldGroup>
                </form>
              </FieldSet>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                  Total customers
                </p>
              </div>
            </CardContent>
          </Card>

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

        {/* Table */}
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-full max-w-xs" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={filteredCustomers}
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
                onValueChange: setStatusFilter,
                options: [
                  { label: "All statuses", value: "all" },
                  { label: "Active", value: "active" },
                  { label: "Blocked", value: "blocked" },
                  { label: "Inactive", value: "inactive" },
                ],
              },
            ]}
          />
        )}
      </div>

      {/* Confirm status change */}
      <AlertDialog
        open={!!statusChange}
        onOpenChange={(open) => !open && setStatusChange(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusChange &&
                `${
                  STATUS_ACTION_COPY[statusChange.nextStatus]
                    .verb[0]
                    .toUpperCase() +
                  STATUS_ACTION_COPY[
                    statusChange.nextStatus
                  ].verb.slice(1)
                } ${statusChange.customer.customer_name}?`}
            </AlertDialogTitle>

            <AlertDialogDescription>
              {statusChange &&
                STATUS_ACTION_COPY[statusChange.nextStatus]
                  .description}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoadingId !== null}>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={handleConfirmStatusChange}
              disabled={actionLoadingId !== null}
              className={
                statusChange?.nextStatus === "BLOCKED"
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

      {/* Confirm delete */}
      <AlertDialog
        open={!!deleteCustomer}
        onOpenChange={(open) => !open && setDeleteCustomer(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleteCustomer?.customer_code} —{" "}
              {deleteCustomer?.customer_name}?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This customer cannot be deleted if they are
              referenced by existing accounting transactions.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoadingId !== null}>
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
                "Delete Customer"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}