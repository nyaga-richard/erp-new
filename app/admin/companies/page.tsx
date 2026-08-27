"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import { Building2, CheckCircle2, Loader2, UserPlus, XCircle } from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getColumns, type Company } from "./columns";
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
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [currencyFilter, setCurrencyFilter] = useState<string>("all");

  const [toggleActiveCompany, setToggleActiveCompany] = useState<Company | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

   const router = useRouter();

  const fetchCompanies = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<Company[]>("/companies");
      console.log("Fetched companies:", fetched);
      setCompanies(fetched);
    } catch (error) {
      toast.add({ type: "error", title: "Error", description: "Failed to fetch companies" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const currencyOptions = useMemo(
    () => Array.from(new Set(companies.map((c) => c.currency_code))).sort(),
    [companies]
  );

 const filteredCompanies = useMemo(() => {
  const query = searchQuery.trim().toLowerCase();

  const safeString = (value: unknown): string =>
    String(value ?? "").toLowerCase();

  return companies.filter((company) => {
    const matchesQuery =
      !query ||
      safeString(company.name).includes(query) ||
      safeString(company.legal_name).includes(query) ||
      safeString(company.registration_number).includes(query) ||
      safeString(company.tax_number).includes(query) ||
      safeString(company.email).includes(query);

    const isActive = company.is_active !== false;

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && isActive) ||
      (statusFilter === "inactive" && !isActive);

    const matchesCurrency =
      currencyFilter === "all" ||
      company.currency_code === currencyFilter;

    return matchesQuery && matchesStatus && matchesCurrency;
  });
}, [companies, searchQuery, statusFilter, currencyFilter]);

const isFiltered =
  searchQuery.trim() !== "" ||
  statusFilter !== "all" ||
  currencyFilter !== "all";

const resetFilters = () => {
  setSearchQuery("");
  setStatusFilter("all");
  setCurrencyFilter("all");
};

  const stats = useMemo(() => {
    const active = companies.filter((c) => c.is_active !== false).length;
    return { total: companies.length, active, inactive: companies.length - active };
  }, [companies]);

  const handleConfirmToggleActive = async () => {
    if (!toggleActiveCompany) return;
    const isCurrentlyActive = toggleActiveCompany.is_active !== false;
    const nextStatus = !isCurrentlyActive;

    setActionLoadingId(toggleActiveCompany.id);
    try {
      await apiFetch(`/companies/${toggleActiveCompany.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: nextStatus }),
      });
      toast.add({
        type: "success",
        description: `${toggleActiveCompany.name} ${isCurrentlyActive ? "deactivated" : "activated"} successfully.`,
      });
      setToggleActiveCompany(null);
      await fetchCompanies();
    } catch (err: any) {
      toast.add({ type: "error", description: err.message || "Failed to change company status." });
    } finally {
      setActionLoadingId(null);
    }
  };

    const handleCreateCompany = async (
    e: React.FormEvent<HTMLFormElement>
    ) => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);

    setIsCreating(true);

    try {
        const payload = {
        name: formData.get("name"),
        legal_name: formData.get("legalName"),
        registration_number: formData.get("registrationNumber"),
        tax_number: formData.get("taxId"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        address: formData.get("address"),
        currencyCode: formData.get("currencyCode"),
        is_active: formData.get("isActive") === "on",
        };

        await apiFetch("/companies", {
        method: "POST",
        body: JSON.stringify(payload),
        });

        toast.add({
        type: "success",
        description: "Company created successfully.",
        });

        // Reset while the form reference is still available
        form.reset();

        // Close the dialog
        setCreateOpen(false);

        // Refresh companies
        await fetchCompanies();
    } catch (err: any) {
        toast.add({
        type: "error",
        description:
            err.message || "Failed to create company.",
        });
    } finally {
        setIsCreating(false);
    }
    };

  const columns = useMemo(
    () =>
      getColumns({
        actionLoadingId,
        onToggleStatus: (company) => setToggleActiveCompany(company),
        onView: (company) => router.push(`/admin/companies/${company.id}`),
        onEdit: (company) => router.push(`/admin/companies/${company.id}`),
      }),
    [actionLoadingId]
  );

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Company Management</h1>
            <p className="text-sm text-muted-foreground">
              Manage companies, their details, and activation status.
            </p>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger >
              <Button className="gap-2 shrink-0">
                <UserPlus className="h-4 w-4" />
                Add New Company
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Company</DialogTitle>
                <DialogDescription>
                  Provision a new company and assign their initial details.
                </DialogDescription>
              </DialogHeader>
              <FieldSet>
                <form onSubmit={handleCreateCompany}>
                  <FieldGroup>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="name">Full name</FieldLabel>
                        <Input id="name" name="name" autoComplete="off" placeholder="ABC Inc." required />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="legalName">Legal name</FieldLabel>
                        <Input id="legalName" name="legalName" autoComplete="off" placeholder="ABC Inc." required />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="taxId">Tax ID</FieldLabel>
                        <Input id="taxId" name="taxId" autoComplete="off" placeholder="123-45-6789" />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="registrationNumber">Registration Number</FieldLabel>
                        <Input id="registrationNumber" name="registrationNumber" autoComplete="off" placeholder="123456789" />
                      </Field>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="email">Email</FieldLabel>
                        <Input id="email" name="email" type="email" autoComplete="off" placeholder="contact@abcinc.com" required />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="phone">Phone</FieldLabel>
                        <Input id="phone" name="phone" autoComplete="off" placeholder="+1 (555) 123-4567" />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="address">Address</FieldLabel>
                        <Input id="address" name="address" autoComplete="off" placeholder="123 Main St, City, Country" />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="currencyCode">Currency Code</FieldLabel>
                        <Select name="currencyCode" defaultValue="KES">
                          <SelectTrigger id="currencyCode">
                            <SelectValue placeholder="Select a currency" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="USD">USD</SelectItem>
                              <SelectItem value="EUR">EUR</SelectItem>
                              <SelectItem value="GBP">GBP</SelectItem>
                              <SelectItem value="JPY">JPY</SelectItem>
                              <SelectItem value="KES">KES</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>
                    <Field orientation="horizontal">
                      <Switch id="isActive" name="isActive" defaultChecked />
                      <FieldLabel htmlFor="isActive">Is Active</FieldLabel>
                    </Field>
                    <Field orientation="horizontal">
                      <Button type="submit" className="gap-2 px-5" disabled={isCreating}>
                        {isCreating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Creating Company...
                          </>
                        ) : (
                          "Create Company"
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
                <Building2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total companies</p>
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
            data={filteredCompanies}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by name, reg. or tax number..."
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
                {
                key: "currency",
                placeholder: "Currency",
                value: currencyFilter,
                onValueChange: setCurrencyFilter,
                options: [
                    { label: "All currencies", value: "all" },
                    ...currencyOptions.map((code) => ({ label: code, value: code })),
                ],
                },
            ]}
            />
        )}
      </div>

      {/* Confirm status toggle */}
      <AlertDialog open={!!toggleActiveCompany} onOpenChange={(open) => !open && setToggleActiveCompany(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleActiveCompany?.is_active !== false ? "Deactivate" : "Activate"} {toggleActiveCompany?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleActiveCompany?.is_active !== false
                ? "This company will lose access until reactivated."
                : "This company will regain access immediately."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoadingId !== null}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmToggleActive}
              disabled={actionLoadingId !== null}
              className={
                toggleActiveCompany?.is_active !== false
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : toggleActiveCompany?.is_active !== false ? (
                "Deactivate"
              ) : (
                "Activate"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}