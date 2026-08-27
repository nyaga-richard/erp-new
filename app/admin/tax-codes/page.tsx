"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  Percent,
  CheckCircle2,
  Loader2,
  Plus,
  XCircle,
  Calculator,
  Receipt,
  Building2,
} from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getColumns, type TaxCode } from "./columns";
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

export default function TaxCodesPage() {
  const [taxCodes, setTaxCodes] = useState<TaxCode[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [taxTypeFilter, setTaxTypeFilter] = useState<string>("all");
  const [recoverableFilter, setRecoverableFilter] = useState<string>("all");

  const [toggleActiveTaxCode, setToggleActiveTaxCode] = useState<TaxCode | null>(
    null
  );
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [accounts, setAccounts] = useState<any[]>([]);

  const router = useRouter();

  const fetchTaxCodes = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<TaxCode[]>("/tax-codes");
      console.log("Fetched tax codes:", fetched);
      setTaxCodes(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch tax codes",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      const fetched = await apiFetch<any[]>("/chart-of-accounts");
      setAccounts(fetched);
    } catch (error) {
      console.error("Failed to fetch accounts:", error);
    }
  };

  useEffect(() => {
    fetchTaxCodes();
    fetchAccounts();
  }, []);

  const taxTypeOptions = useMemo(
    () => Array.from(new Set(taxCodes.map((t) => t.tax_type))).sort(),
    [taxCodes]
  );

  const filteredTaxCodes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const safeString = (value: unknown): string =>
      String(value ?? "").toLowerCase();

    return taxCodes.filter((taxCode) => {
      const matchesQuery =
        !query ||
        safeString(taxCode.code).includes(query) ||
        safeString(taxCode.name).includes(query);

      const isActive = taxCode.is_active !== false;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && isActive) ||
        (statusFilter === "inactive" && !isActive);

      const matchesTaxType =
        taxTypeFilter === "all" ||
        taxCode.tax_type === taxTypeFilter;

      const matchesRecoverable =
        recoverableFilter === "all" ||
        (recoverableFilter === "recoverable" && taxCode.is_recoverable) ||
        (recoverableFilter === "non-recoverable" && !taxCode.is_recoverable);

      return matchesQuery && matchesStatus && matchesTaxType && matchesRecoverable;
    });
  }, [taxCodes, searchQuery, statusFilter, taxTypeFilter, recoverableFilter]);

  const isFiltered =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    taxTypeFilter !== "all" ||
    recoverableFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setTaxTypeFilter("all");
    setRecoverableFilter("all");
  };

  const stats = useMemo(() => {
    const active = taxCodes.filter((t) => t.is_active !== false).length;
    const vat = taxCodes.filter((t) => t.tax_type === "VAT").length;
    const recoverable = taxCodes.filter((t) => t.is_recoverable).length;
    return {
      total: taxCodes.length,
      active,
      inactive: taxCodes.length - active,
      vat,
      recoverable,
    };
  }, [taxCodes]);

  const handleConfirmToggleActive = async () => {
    if (!toggleActiveTaxCode) return;
    const isCurrentlyActive = toggleActiveTaxCode.is_active !== false;
    const nextStatus = !isCurrentlyActive;

    setActionLoadingId(toggleActiveTaxCode.id);
    try {
      await apiFetch(`/tax-codes/${toggleActiveTaxCode.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextStatus }),
      });
      toast.add({
        type: "success",
        description: `${toggleActiveTaxCode.name} ${
          isCurrentlyActive ? "deactivated" : "activated"
        } successfully.`,
      });
      setToggleActiveTaxCode(null);
      await fetchTaxCodes();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to change tax code status.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateTaxCode = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);

    setIsCreating(true);

    try {
      const payload = {
        code: formData.get("code"),
        name: formData.get("name"),
        taxType: formData.get("taxType"),
        rate: Number(formData.get("rate")) || 0,
        inputAccountId: formData.get("inputAccountId") ? Number(formData.get("inputAccountId")) : null,
        outputAccountId: formData.get("outputAccountId") ? Number(formData.get("outputAccountId")) : null,
        payableAccountId: formData.get("payableAccountId") ? Number(formData.get("payableAccountId")) : null,
        isRecoverable: formData.get("isRecoverable") === "on",
        isCompound: formData.get("isCompound") === "on",
        effectiveFrom: formData.get("effectiveFrom"),
        effectiveTo: formData.get("effectiveTo") || null,
        isActive: formData.get("isActive") === "on",
      };

      await apiFetch("/tax-codes", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description: "Tax code created successfully.",
      });

      form.reset();
      setCreateOpen(false);
      await fetchTaxCodes();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to create tax code.",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const columns = useMemo(
    () =>
      getColumns({
        actionLoadingId,
        onToggleStatus: (taxCode: any) => setToggleActiveTaxCode(taxCode),
        onView: (taxCode: { id: any; }) => router.push(`/admin/tax-codes/${taxCode.id}`),
        onEdit: (taxCode: { id: any; }) => router.push(`/admin/tax-codes/${taxCode.id}`),
      }),
    [actionLoadingId, router]
  );

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Tax Codes</h1>
            <p className="text-sm text-muted-foreground">
              Manage tax codes, rates, and accounting configurations for your
              company.
            </p>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger >
              <Button className="gap-2 shrink-0">
                <Plus className="h-4 w-4" />
                Add New Tax Code
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Tax Code</DialogTitle>
                <DialogDescription>
                  Define a new tax code for your company.
                </DialogDescription>
              </DialogHeader>
              <FieldSet>
                <form onSubmit={handleCreateTaxCode}>
                  <FieldGroup>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="code">Code *</FieldLabel>
                        <Input
                          id="code"
                          name="code"
                          autoComplete="off"
                          placeholder="VAT-STD"
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="name">Name *</FieldLabel>
                        <Input
                          id="name"
                          name="name"
                          autoComplete="off"
                          placeholder="Standard VAT"
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="taxType">Tax Type *</FieldLabel>
                        <Select name="taxType" required>
                          <SelectTrigger id="taxType">
                            <SelectValue placeholder="Select tax type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="VAT">VAT</SelectItem>
                              <SelectItem value="GST">GST</SelectItem>
                              <SelectItem value="SALES_TAX">Sales Tax</SelectItem>
                              <SelectItem value="USE_TAX">Use Tax</SelectItem>
                              <SelectItem value="WITHHOLDING">Withholding</SelectItem>
                              <SelectItem value="CUSTOM">Custom</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="rate">Rate (%) *</FieldLabel>
                        <Input
                          id="rate"
                          name="rate"
                          type="number"
                          step="0.01"
                          min="0"
                          defaultValue="0"
                          autoComplete="off"
                          placeholder="0.00"
                          required
                        />
                      </Field>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <Field>
                        <FieldLabel htmlFor="inputAccountId">
                          Input Account
                        </FieldLabel>
                        <Select name="inputAccountId" defaultValue="none">
                          <SelectTrigger id="inputAccountId">
                            <SelectValue placeholder="Select account" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="none">None</SelectItem>
                              {accounts
                                .filter((a) => a.account_type === "ASSET")
                                .map((account) => (
                                  <SelectItem
                                    key={account.id}
                                    value={String(account.id)}
                                  >
                                    {account.account_name} ({account.account_code})
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="outputAccountId">
                          Output Account
                        </FieldLabel>
                        <Select name="outputAccountId" defaultValue="none">
                          <SelectTrigger id="outputAccountId">
                            <SelectValue placeholder="Select account" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="none">None</SelectItem>
                              {accounts
                                .filter((a) => a.account_type === "LIABILITY")
                                .map((account) => (
                                  <SelectItem
                                    key={account.id}
                                    value={String(account.id)}
                                  >
                                    {account.account_name} ({account.account_code})
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="payableAccountId">
                          Payable Account
                        </FieldLabel>
                        <Select name="payableAccountId" defaultValue="none">
                          <SelectTrigger id="payableAccountId">
                            <SelectValue placeholder="Select account" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="none">None</SelectItem>
                              {accounts
                                .filter((a) => a.account_type === "LIABILITY")
                                .map((account) => (
                                  <SelectItem
                                    key={account.id}
                                    value={String(account.id)}
                                  >
                                    {account.account_name} ({account.account_code})
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="effectiveFrom">
                          Effective From *
                        </FieldLabel>
                        <Input
                          id="effectiveFrom"
                          name="effectiveFrom"
                          type="date"
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="effectiveTo">
                          Effective To
                        </FieldLabel>
                        <Input
                          id="effectiveTo"
                          name="effectiveTo"
                          type="date"
                        />
                      </Field>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <Field orientation="horizontal">
                        <Switch
                          id="isRecoverable"
                          name="isRecoverable"
                        />
                        <FieldLabel htmlFor="isRecoverable">
                          Recoverable
                        </FieldLabel>
                      </Field>
                      <Field orientation="horizontal">
                        <Switch
                          id="isCompound"
                          name="isCompound"
                        />
                        <FieldLabel htmlFor="isCompound">
                          Compound Tax
                        </FieldLabel>
                      </Field>
                      <Field orientation="horizontal">
                        <Switch
                          id="isActive"
                          name="isActive"
                          defaultChecked
                        />
                        <FieldLabel htmlFor="isActive">
                          Is Active
                        </FieldLabel>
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
                            Creating Tax Code...
                          </>
                        ) : (
                          "Create Tax Code"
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-primary/10 p-2">
                <Percent className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.total}
                </p>
                <p className="text-xs text-muted-foreground">Total tax codes</p>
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
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-blue-500/10 p-2">
                <Receipt className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.vat}
                </p>
                <p className="text-xs text-muted-foreground">VAT/GST</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-purple-500/10 p-2">
                <Calculator className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.recoverable}
                </p>
                <p className="text-xs text-muted-foreground">Recoverable</p>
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
            data={filteredTaxCodes}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by code or name..."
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
                key: "taxType",
                placeholder: "Tax Type",
                value: taxTypeFilter,
                onValueChange: setTaxTypeFilter,
                options: [
                  { label: "All types", value: "all" },
                  ...taxTypeOptions.map((type) => ({
                    label: type,
                    value: type,
                  })),
                ],
              },
              {
                key: "recoverable",
                placeholder: "Recoverable",
                value: recoverableFilter,
                onValueChange: setRecoverableFilter,
                options: [
                  { label: "All", value: "all" },
                  { label: "Recoverable", value: "recoverable" },
                  { label: "Non-Recoverable", value: "non-recoverable" },
                ],
              },
            ]}
          />
        )}
      </div>

      {/* Confirm status toggle */}
      <AlertDialog
        open={!!toggleActiveTaxCode}
        onOpenChange={(open) => !open && setToggleActiveTaxCode(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleActiveTaxCode?.is_active !== false
                ? "Deactivate"
                : "Activate"}{" "}
              {toggleActiveTaxCode?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleActiveTaxCode?.is_active !== false
                ? "This tax code will be hidden from selection until reactivated."
                : "This tax code will be available for selection immediately."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoadingId !== null}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmToggleActive}
              disabled={actionLoadingId !== null}
              className={
                toggleActiveTaxCode?.is_active !== false
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : toggleActiveTaxCode?.is_active !== false ? (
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