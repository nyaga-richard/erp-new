"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  CalendarDays,
  CheckCircle2,
  Loader2,
  Plus,
  XCircle,
  Clock,
  Lock,
  Unlock,
} from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getColumns, type AccountingPeriod } from "./columns";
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

import { Field, FieldGroup, FieldLabel, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function AccountingPeriodsPage() {
  const [periods, setPeriods] = useState<AccountingPeriod[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [actionPeriod, setActionPeriod] = useState<AccountingPeriod | null>(
    null
  );
  const [actionType, setActionType] = useState<"close" | "reopen" | "delete">(
    "close"
  );
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const router = useRouter();

  const fetchPeriods = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<AccountingPeriod[]>("/accounting-periods");
      console.log("Fetched periods:", fetched);
      setPeriods(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch accounting periods",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPeriods();
  }, []);

  const filteredPeriods = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const safeString = (value: unknown): string =>
      String(value ?? "").toLowerCase();

    return periods.filter((period) => {
      const matchesQuery =
        !query ||
        safeString(period.period_name).includes(query) ||
        safeString(period.start_date).includes(query) ||
        safeString(period.end_date).includes(query);

      const matchesStatus =
        statusFilter === "all" || period.status === statusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [periods, searchQuery, statusFilter]);

  const isFiltered = searchQuery.trim() !== "" || statusFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const stats = useMemo(() => {
    const open = periods.filter((p) => p.status === "OPEN").length;
    const closed = periods.filter((p) => p.status === "CLOSED").length;
    return {
      total: periods.length,
      open,
      closed,
    };
  }, [periods]);

  const handleAction = async () => {
    if (!actionPeriod) return;

    setActionLoadingId(actionPeriod.id);
    try {
      let endpoint = "";
      let method = "PATCH";
      let successMessage = "";

      if (actionType === "close") {
        endpoint = `/accounting-periods/${actionPeriod.id}/close`;
        successMessage = `${actionPeriod.period_name} closed successfully.`;
      } else if (actionType === "reopen") {
        endpoint = `/accounting-periods/${actionPeriod.id}/reopen`;
        successMessage = `${actionPeriod.period_name} reopened successfully.`;
      } else if (actionType === "delete") {
        endpoint = `/accounting-periods/${actionPeriod.id}`;
        method = "DELETE";
        successMessage = `${actionPeriod.period_name} deleted successfully.`;
      }

      await apiFetch(endpoint, { method });

      toast.add({
        type: "success",
        description: successMessage,
      });

      setActionPeriod(null);
      await fetchPeriods();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || `Failed to ${actionType} accounting period.`,
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreatePeriod = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);

    setIsCreating(true);

    try {
      const payload = {
        periodName: formData.get("periodName"),
        startDate: formData.get("startDate"),
        endDate: formData.get("endDate"),
      };

      await apiFetch("/accounting-periods", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description: "Accounting period created successfully.",
      });

      form.reset();
      setCreateOpen(false);
      await fetchPeriods();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to create accounting period.",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const columns = useMemo(
    () =>
      getColumns({
        actionLoadingId,
        onClose: (period) => {
          setActionPeriod(period);
          setActionType("close");
        },
        onReopen: (period) => {
          setActionPeriod(period);
          setActionType("reopen");
        },
        onDelete: (period) => {
          setActionPeriod(period);
          setActionType("delete");
        },
        onView: (period) =>
          router.push(`/admin/accounting-periods/${period.id}`),
        onEdit: (period) =>
          router.push(`/admin/accounting-periods/${period.id}`),
      }),
    [actionLoadingId, router]
  );

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Accounting Periods
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage accounting periods, open/close cycles, and fiscal periods.
            </p>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger >
              <Button className="gap-2 shrink-0">
                <Plus className="h-4 w-4" />
                New Period
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Accounting Period</DialogTitle>
                <DialogDescription>
                  Define a new accounting period for your company.
                </DialogDescription>
              </DialogHeader>
              <FieldSet>
                <form onSubmit={handleCreatePeriod}>
                  <FieldGroup>
                    <div className="grid grid-cols-1 gap-4">
                      <Field>
                        <FieldLabel htmlFor="periodName">
                          Period Name
                        </FieldLabel>
                        <Input
                          id="periodName"
                          name="periodName"
                          autoComplete="off"
                          placeholder="Q1 2026"
                          required
                        />
                      </Field>
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Field>
                          <FieldLabel htmlFor="startDate">
                            Start Date
                          </FieldLabel>
                          <Input
                            id="startDate"
                            name="startDate"
                            type="date"
                            required
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor="endDate">End Date</FieldLabel>
                          <Input
                            id="endDate"
                            name="endDate"
                            type="date"
                            required
                          />
                        </Field>
                      </div>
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
                            Creating Period...
                          </>
                        ) : (
                          "Create Period"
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-primary/10 p-2">
                <CalendarDays className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.total}
                </p>
                <p className="text-xs text-muted-foreground">
                  Total periods
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-emerald-500/10 p-2">
                <Unlock className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.open}
                </p>
                <p className="text-xs text-muted-foreground">Open</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-zinc-500/10 p-2">
                <Lock className="h-5 w-5 text-zinc-500" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.closed}
                </p>
                <p className="text-xs text-muted-foreground">Closed</p>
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
            data={filteredPeriods}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by period name or dates..."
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
                  { label: "Open", value: "OPEN" },
                  { label: "Closed", value: "CLOSED" },
                ],
              },
            ]}
          />
        )}
      </div>

      {/* Action Confirmation Dialog */}
      <AlertDialog
        open={!!actionPeriod}
        onOpenChange={(open) => !open && setActionPeriod(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {actionType === "close" && "Close"}
              {actionType === "reopen" && "Reopen"}
              {actionType === "delete" && "Delete"}{" "}
              {actionPeriod?.period_name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {actionType === "close" &&
                "This will close the accounting period. No new transactions can be posted to this period."}
              {actionType === "reopen" &&
                "This will reopen the accounting period. Transactions can be posted to this period again."}
              {actionType === "delete" &&
                "This action cannot be undone. The period will be permanently removed."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoadingId !== null}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAction}
              disabled={actionLoadingId !== null}
              className={
                actionType === "delete"
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : actionType === "close"
                  ? "bg-orange-500 hover:bg-orange-600"
                  : ""
              }
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {actionType === "close" && "Close Period"}
                  {actionType === "reopen" && "Reopen Period"}
                  {actionType === "delete" && "Delete Period"}
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}