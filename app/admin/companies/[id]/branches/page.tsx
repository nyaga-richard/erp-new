"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  GitBranch,
  Landmark,
  Loader2,
  Plus,
  XCircle,
} from "lucide-react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTable } from "@/components/data-table";
import { getColumns, type Branch } from "./columns";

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

interface CompanySummary {
  id: number;
  name: string;
}

export default function BranchesPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const companyId = params.id;

  const [company, setCompany] = useState<CompanySummary | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [createOpen, setCreateOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const [editTarget, setEditTarget] = useState<Branch | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [toggleTarget, setToggleTarget] = useState<Branch | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Branch | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [companyData, branchesData] = await Promise.all([
        apiFetch<CompanySummary>(`/companies/${companyId}`),
        apiFetch<Branch[]>(`/companies/${companyId}/branches`),
      ]);
      setCompany(companyData);
      setBranches(branchesData);
    } catch (error: any) {
      toast.add({ type: "error", description: error.message || "Failed to fetch branches" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (companyId) fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  const filteredBranches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return branches.filter((branch) => {
      const matchesQuery =
        !query ||
        branch.code.toLowerCase().includes(query) ||
        branch.name.toLowerCase().includes(query) ||
        (branch.address || "").toLowerCase().includes(query) ||
        (branch.phone || "").toLowerCase().includes(query);

      const is_active = branch.is_active !== false;
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && is_active) ||
        (statusFilter === "inactive" && !is_active);

      return matchesQuery && matchesStatus;
    });
  }, [branches, searchQuery, statusFilter]);

  const isFiltered = searchQuery.trim() !== "" || statusFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const stats = useMemo(() => {
    const active = branches.filter((b) => b.is_active !== false).length;
    return { total: branches.length, active, inactive: branches.length - active };
  }, [branches]);

    const handleCreateBranch = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);

    setIsCreating(true);

    try {
        const code = formData.get("code");
        const name = formData.get("name");

        if (!code) throw new Error("Branch code is required");
        if (!name) throw new Error("Branch name is required");

        await apiFetch(`/companies/${companyId}/branches`, {
        method: "POST",
        body: JSON.stringify({
            code,
            name,
            address: formData.get("address"),
            phone: formData.get("phone"),
        }),
        });

        toast.add({
        type: "success",
        description: "Branch created successfully.",
        });

        form.reset();
        setCreateOpen(false);

        await fetchData();
    } catch (err: any) {
        toast.add({
        type: "error",
        description: err.message || "Failed to create branch.",
        });
    } finally {
        setIsCreating(false);
    }
    };

  const handleSaveEdit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editTarget) return;
    setIsSaving(true);
    const formData = new FormData(e.currentTarget);
    try {
      await apiFetch(`/companies/${companyId}/branches/${editTarget.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          code: formData.get("code"),
          name: formData.get("name"),
          address: formData.get("address"),
          phone: formData.get("phone"),
        }),
      });

      toast.add({ type: "success", description: "Branch updated successfully." });
      setEditTarget(null);
      await fetchData();
    } catch (err: any) {
      toast.add({ type: "error", description: err.message || "Failed to update branch." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    const isCurrentlyActive = toggleTarget.is_active !== false;
    setActionLoadingId(toggleTarget.id);
    try {
      await apiFetch(`/companies/${companyId}/branches/${toggleTarget.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !isCurrentlyActive }),
      });
      toast.add({
        type: "success",
        description: `${toggleTarget.name} ${isCurrentlyActive ? "deactivated" : "activated"} successfully.`,
      });
      setToggleTarget(null);
      await fetchData();
    } catch (err: any) {
      toast.add({ type: "error", description: err.message || "Failed to change branch status." });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await apiFetch(`/companies/${companyId}/branches/${deleteTarget.id}`, {
        method: "DELETE",
      });
      toast.add({ type: "success", description: `${deleteTarget.name} deleted successfully.` });
      setDeleteTarget(null);
      await fetchData();
    } catch (err: any) {
      toast.add({ type: "error", description: err.message || "Failed to delete branch." });
    } finally {
      setIsDeleting(false);
    }
  };

const columns = useMemo(
  () =>
    getColumns({
      companyId,
      actionLoadingId,
      onEdit: (branch) => setEditTarget(branch),
      onToggleStatus: (branch) => setToggleTarget(branch),
      onDelete: (branch) => setDeleteTarget(branch),
      onViewWarehouses: (branch) => {
        router.push(
          `/admin/companies/${companyId}/branches/${branch.id}/warehouses`
        );
      },
    }),
  [
    companyId,
    actionLoadingId,
    router,
  ]
);

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 gap-1.5 text-muted-foreground hover:text-foreground"
          onClick={() => router.push(`/admin/companies/${companyId}`)}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {company?.name || "company"}
        </Button>

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Branches</h1>
            <p className="text-sm text-muted-foreground">
              Manage {company?.name ? `${company.name}'s` : "this company's"} branches and locations.
            </p>
          </div>



          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger>
              <Button className="gap-2 shrink-0">
                <Plus className="h-4 w-4" />
                Add Branch
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create Branch</DialogTitle>
                <DialogDescription>Add a new branch location for this company.</DialogDescription>
              </DialogHeader>
              <FieldSet>
                <form onSubmit={handleCreateBranch}>
                  <FieldGroup>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="code">Branch code</FieldLabel>
                        <Input id="code" name="code" autoComplete="off" placeholder="NBO-01" required />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="name">Branch name</FieldLabel>
                        <Input id="name" name="name" autoComplete="off" placeholder="Nairobi CBD" required />
                      </Field>
                    </div>
                    <Field>
                      <FieldLabel htmlFor="address">Address</FieldLabel>
                      <Input id="address" name="address" autoComplete="off" placeholder="123 Main St, City" />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="phone">Phone</FieldLabel>
                      <Input id="phone" name="phone" autoComplete="off" placeholder="+254 700 000000" />
                    </Field>
                    <Field orientation="horizontal">
                      <Button type="submit" className="gap-2 px-5" disabled={isCreating}>
                        {isCreating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Creating Branch...
                          </>
                        ) : (
                          "Create Branch"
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
                <GitBranch className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total branches</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-emerald-500/10 p-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">{stats.active}</p>
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-zinc-500/10 p-2">
                <XCircle className="h-5 w-5 text-zinc-500" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">{stats.inactive}</p>
                <p className="text-xs text-muted-foreground">Inactive</p>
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
            data={filteredBranches}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by code, name, address..."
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

      {/* Edit dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Branch</DialogTitle>
            <DialogDescription>Update {editTarget?.name}'s details.</DialogDescription>
          </DialogHeader>
          {editTarget && (
            <FieldSet>
              <form onSubmit={handleSaveEdit}>
                <FieldGroup>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="edit-code">Branch code</FieldLabel>
                      <Input id="edit-code" name="code" defaultValue={editTarget.code} required />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="edit-name">Branch name</FieldLabel>
                      <Input id="edit-name" name="name" defaultValue={editTarget.name} required />
                    </Field>
                  </div>
                  <Field>
                    <FieldLabel htmlFor="edit-address">Address</FieldLabel>
                    <Input id="edit-address" name="address" defaultValue={editTarget.address} />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="edit-phone">Phone</FieldLabel>
                    <Input id="edit-phone" name="phone" defaultValue={editTarget.phone} />
                  </Field>
                  <Field orientation="horizontal">
                    <Button type="submit" className="gap-2 px-5" disabled={isSaving}>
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

      {/* Confirm status toggle */}
      <AlertDialog open={!!toggleTarget} onOpenChange={(open) => !open && setToggleTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleTarget?.is_active !== false ? "Deactivate" : "Activate"} {toggleTarget?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleTarget?.is_active !== false
                ? "This branch will be marked inactive."
                : "This branch will be marked active again."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoadingId !== null}>Cancel</AlertDialogCancel>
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

      {/* Confirm delete */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the branch. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}