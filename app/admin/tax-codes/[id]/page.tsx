"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  ArrowLeft,
  Percent,
  CheckCircle2,
  XCircle,
  Loader2,
  Calendar,
  User,
  Calculator,
  Receipt,
  Building2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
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

type TaxCodeDetail = {
  id: number;
  company_id: number;
  code: string;
  name: string;
  tax_type: string;
  rate: number;
  input_account_id: number | null;
  output_account_id: number | null;
  payable_account_id: number | null;
  is_recoverable: boolean;
  is_compound: boolean;
  effective_from: string;
  effective_to: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by_user?: { name: string; email: string };
  updated_by_user?: { name: string; email: string };
};

export default function TaxCodeDetailPage() {
  const router = useRouter();
  const params = useParams();
  const taxCodeId = params.id as string;

  const [taxCode, setTaxCode] = useState<TaxCodeDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [toggleActiveTaxCode, setToggleActiveTaxCode] =
    useState<TaxCodeDetail | null>(null);

  const fetchTaxCode = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<TaxCodeDetail>(`/tax-codes/${taxCodeId}`);
      setTaxCode(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch tax code details",
      });
      router.push("/admin/tax-codes");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (taxCodeId) {
      fetchTaxCode();
    }
  }, [taxCodeId]);

  const handleToggleStatus = async (taxCodeToToggle: TaxCodeDetail) => {
    const isCurrentlyActive = taxCodeToToggle.is_active !== false;
    const nextStatus = !isCurrentlyActive;

    setActionLoadingId(taxCodeToToggle.id);
    try {
      await apiFetch(`/tax-codes/${taxCodeToToggle.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextStatus }),
      });
      toast.add({
        type: "success",
        description: `${taxCodeToToggle.name} ${
          isCurrentlyActive ? "deactivated" : "activated"
        } successfully.`,
      });
      setToggleActiveTaxCode(null);
      await fetchTaxCode();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to change tax code status.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!taxCode) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-muted-foreground">Tax code not found</p>
        <Button onClick={() => router.push("/admin/tax-codes")} className="mt-4">
          Return to Tax Codes
        </Button>
      </div>
    );
  }

  const isActive = taxCode.is_active !== false;
  const isRecoverable = taxCode.is_recoverable;
  const isCompound = taxCode.is_compound;

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/admin">Admin</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href="/admin/tax-codes">Tax Codes</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{taxCode.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push("/admin/tax-codes")}
            className="mt-1"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight">
                {taxCode.name}
              </h1>
              <Badge
                variant="outline"
                className={
                  isActive
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
                    : "border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
                }
              >
                <span
                  className={[
                    "h-1.5",
                    "w-1.5",
                    "rounded-full",
                    isActive ? "bg-emerald-500" : "bg-zinc-400",
                  ].join(" ")}
                />
                {isActive ? "Active" : "Inactive"}
              </Badge>
              {isRecoverable && (
                <Badge variant="outline" className="border-blue-200 bg-blue-50 text-blue-700">
                  <Calculator className="h-3 w-3 mr-1" />
                  Recoverable
                </Badge>
              )}
              {isCompound && (
                <Badge variant="outline" className="border-purple-200 bg-purple-50 text-purple-700">
                  Compound Tax
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-4 mt-1 text-sm text-muted-foreground">
              <span>
                <Percent className="inline h-3 w-3 mr-1" />
                Code: {taxCode.code}
              </span>
              <span>
                <Receipt className="inline h-3 w-3 mr-1" />
                Type: {taxCode.tax_type}
              </span>
              <span>
                <Building2 className="inline h-3 w-3 mr-1" />
                Rate: {taxCode.rate}%
              </span>
            </div>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => router.push(`/admin/tax-codes/${taxCode.id}/edit`)}
          >
            Edit Tax Code
          </Button>
          <Button
            variant={isActive ? "destructive" : "default"}
            onClick={() => setToggleActiveTaxCode(taxCode)}
            className="gap-2"
          >
            {isActive ? (
              <>
                <XCircle className="h-4 w-4" />
                Deactivate
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Activate
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-emerald-500/10 p-2">
              <Percent className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold leading-none">
                {taxCode.rate}%
              </p>
              <p className="text-xs text-muted-foreground">Tax Rate</p>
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
                {taxCode.tax_type}
              </p>
              <p className="text-xs text-muted-foreground">Tax Type</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-orange-500/10 p-2">
              <Calendar className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-xs font-medium leading-none">
                {formatDate(taxCode.effective_from)}
              </p>
              <p className="text-xs text-muted-foreground">Effective From</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-purple-500/10 p-2">
              <User className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs font-medium leading-none truncate">
                {taxCode.created_by_user?.name || "System"}
              </p>
              <p className="text-xs text-muted-foreground">Created By</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tax Code Details */}
      <Card>
        <CardHeader>
          <CardTitle>Tax Code Information</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Code
              </dt>
              <dd className="mt-1 text-sm font-mono">{taxCode.code}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Name
              </dt>
              <dd className="mt-1 text-sm">{taxCode.name}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Tax Type
              </dt>
              <dd className="mt-1 text-sm">
                <Badge variant="secondary">{taxCode.tax_type}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Rate
              </dt>
              <dd className="mt-1 text-sm font-medium text-emerald-600">
                {taxCode.rate}%
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Recoverable
              </dt>
              <dd className="mt-1">
                <Badge
                  variant="outline"
                  className={
                    isRecoverable
                      ? "border-blue-200 bg-blue-50 text-blue-700"
                      : "border-zinc-200 bg-zinc-50 text-zinc-500"
                  }
                >
                  {isRecoverable ? "Yes" : "No"}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Compound Tax
              </dt>
              <dd className="mt-1">
                <Badge
                  variant="outline"
                  className={
                    isCompound
                      ? "border-purple-200 bg-purple-50 text-purple-700"
                      : "border-zinc-200 bg-zinc-50 text-zinc-500"
                  }
                >
                  {isCompound ? "Yes" : "No"}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Effective From
              </dt>
              <dd className="mt-1 text-sm">{formatDate(taxCode.effective_from)}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Effective To
              </dt>
              <dd className="mt-1 text-sm">
                {taxCode.effective_to ? formatDate(taxCode.effective_to) : "No end date"}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Status
              </dt>
              <dd className="mt-1">
                <Badge
                  variant="outline"
                  className={
                    isActive
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-zinc-200 bg-zinc-50 text-zinc-500"
                  }
                >
                  {isActive ? "Active" : "Inactive"}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Created At
              </dt>
              <dd className="mt-1 text-sm">
                {new Date(taxCode.created_at).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Updated At
              </dt>
              <dd className="mt-1 text-sm">
                {new Date(taxCode.updated_at).toLocaleString()}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Accounting Configuration */}
      {(taxCode.input_account_id ||
        taxCode.output_account_id ||
        taxCode.payable_account_id) && (
        <Card>
          <CardHeader>
            <CardTitle>Accounting Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  Input Account
                </dt>
                <dd className="mt-1 text-sm">
                  {taxCode.input_account_id || "Not configured"}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  Output Account
                </dt>
                <dd className="mt-1 text-sm">
                  {taxCode.output_account_id || "Not configured"}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-muted-foreground">
                  Payable Account
                </dt>
                <dd className="mt-1 text-sm">
                  {taxCode.payable_account_id || "Not configured"}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      )}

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
              onClick={() => {
                if (toggleActiveTaxCode) {
                  handleToggleStatus(toggleActiveTaxCode);
                }
              }}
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
    </div>
  );
}