"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";

import {
  ArrowLeft,
  Building2,
  Calendar,
  Copy,
  CreditCard,
  FileText,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Power,
  PowerOff,
  User,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";

import {
  TooltipProvider,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Company {
  id: number;
  name: string;
  legal_name: string;
  registration_number: string;
  tax_number: string;
  email: string;
  phone: string;
  address: string;
  currency_code: string;
  is_active: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
}

function formatDate(value?: string) {
  if (!value) return "—";

  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function CopyButton({
  value,
  label,
}: {
  value?: string;
  label: string;
}) {
  if (!value) return null;

  return (
    <Tooltip>
      <TooltipTrigger>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
          onClick={() => {
            navigator.clipboard.writeText(value);

            toast.add({
              description: `${label} copied to clipboard`,
            });
          }}
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>
      </TooltipTrigger>

      <TooltipContent>
        Copy {label.toLowerCase()}
      </TooltipContent>
    </Tooltip>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
  copyable,
}: {
  icon: React.ElementType;
  label: string;
  value?: string;
  copyable?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-3">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 rounded-md bg-muted p-1.5">
          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            {label}
          </p>

          <p className="text-sm font-medium">
            {value || "—"}
          </p>
        </div>
      </div>

      {copyable && (
        <CopyButton
          value={value}
          label={label}
        />
      )}
    </div>
  );
}

export default function CompanyDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const companyId = params?.id;

  const [company, setCompany] = useState<Company | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [confirmToggle, setConfirmToggle] = useState(false);
  const [isToggling, setIsToggling] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const fetchCompany = async () => {
    if (!companyId) return;

    try {
      setIsLoading(true);
      setNotFound(false);

      const data = await apiFetch<Company>(
        `/companies/${companyId}`
      );

      setCompany(data);
    } catch (err: any) {
      if (err?.status === 404) {
        setNotFound(true);
      } else {
        toast.add({
          type: "error",
          description:
            err?.message || "Failed to load company.",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (companyId) {
      fetchCompany();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId]);

  const handleToggleActive = async () => {
    if (!company) return;

    const isCurrentlyActive =
      company.is_active !== false;

    setIsToggling(true);

    try {
      await apiFetch(
        `/companies/${company.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({
            is_active: !isCurrentlyActive,
          }),
        }
      );

      toast.add({
        type: "success",
        description: `${company.name} ${
          isCurrentlyActive
            ? "deactivated"
            : "activated"
        } successfully.`,
      });

      setConfirmToggle(false);

      await fetchCompany();
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err?.message ||
          "Failed to change company status.",
      });
    } finally {
      setIsToggling(false);
    }
  };

  const handleSaveEdit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!company) return;

    setIsSaving(true);

    const formData = new FormData(e.currentTarget);

    try {
      const payload = {
        name: formData.get("name"),
        legal_name: formData.get("legalName"),
        registration_number: formData.get(
          "registrationNumber"
        ),
        tax_number: formData.get("taxId"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        address: formData.get("address"),
        currency_code: formData.get("currencyCode"),
      };

      await apiFetch(
        `/companies/${company.id}`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );

      toast.add({
        type: "success",
        description:
          "Company updated successfully.",
      });

      setEditOpen(false);

      await fetchCompany();
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err?.message ||
          "Failed to update company.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  /*
   * ---------------------------------------------------------
   * Loading
   * ---------------------------------------------------------
   */

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-40" />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-72 lg:col-span-2" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  /*
   * ---------------------------------------------------------
   * Not found
   * ---------------------------------------------------------
   */

  if (notFound || !company) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <div className="rounded-full bg-muted p-3">
          <Building2 className="h-6 w-6 text-muted-foreground" />
        </div>

        <div>
          <p className="font-medium">
            Company not found
          </p>

          <p className="text-sm text-muted-foreground">
            It may have been removed, or the link is
            incorrect.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="mt-2 gap-2"
          onClick={() =>
            router.push("/admin/companies")
          }
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to companies
        </Button>
      </div>
    );
  }

  const active = company.is_active !== false;

  /*
   * ---------------------------------------------------------
   * Navigation handlers
   * ---------------------------------------------------------
   */

  const handleViewBranches = () => {
    router.push(
      `/admin/companies/${company.id}/branches`
    );
  };

  const handleViewCostCenters = () => {
    router.push(
      `/admin/companies/${company.id}/cost-centers`
    );
  };

  /*
   * ---------------------------------------------------------
   * Page
   * ---------------------------------------------------------
   */

  return (
    <TooltipProvider>
      <div className="space-y-6">

        {/* =====================================================
            BACK
        ===================================================== */}

        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 gap-1.5 text-muted-foreground hover:text-foreground"
          onClick={() =>
            router.push("/admin/companies")
          }
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to companies
        </Button>

        {/* =====================================================
            HEADER
        ===================================================== */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">

          {/* Company identity */}

          <div className="flex items-start gap-4">

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
              <Building2 className="h-6 w-6 text-primary" />
            </div>

            <div>

              <div className="flex items-center gap-2">

                <h1 className="text-2xl font-bold tracking-tight">
                  {company.name}
                </h1>

                <Badge
                  variant="outline"
                  className={
                    active
                      ? "gap-1.5 border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
                      : "gap-1.5 border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
                  }
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      active
                        ? "bg-emerald-500"
                        : "bg-zinc-400"
                    }`}
                  />

                  {active
                    ? "Active"
                    : "Inactive"}
                </Badge>

              </div>

              <p className="text-sm text-muted-foreground">
                {company.legal_name}
              </p>

            </div>
          </div>

          {/* =================================================
              ACTIONS
          ================================================= */}

          <div className="flex flex-wrap items-center gap-2">

            {/* Edit */}

            <Dialog
              open={editOpen}
              onOpenChange={setEditOpen}
            >
              <DialogTrigger >
                <Button
                  variant="outline"
                  className="gap-2"
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
              </DialogTrigger>

              <DialogContent className="sm:max-w-2xl">

                <DialogHeader>
                  <DialogTitle>
                    Edit Company
                  </DialogTitle>

                  <DialogDescription>
                    Update {company.name}'s details.
                  </DialogDescription>
                </DialogHeader>

                <FieldSet>
                  <form
                    onSubmit={handleSaveEdit}
                  >
                    <FieldGroup>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                        <Field>
                          <FieldLabel htmlFor="name">
                            Full name
                          </FieldLabel>

                          <Input
                            id="name"
                            name="name"
                            defaultValue={
                              company.name
                            }
                            required
                          />
                        </Field>

                        <Field>
                          <FieldLabel htmlFor="legalName">
                            Legal name
                          </FieldLabel>

                          <Input
                            id="legalName"
                            name="legalName"
                            defaultValue={
                              company.legal_name
                            }
                            required
                          />
                        </Field>

                        <Field>
                          <FieldLabel htmlFor="taxId">
                            Tax ID
                          </FieldLabel>

                          <Input
                            id="taxId"
                            name="taxId"
                            defaultValue={
                              company.tax_number
                            }
                          />
                        </Field>

                        <Field>
                          <FieldLabel htmlFor="registrationNumber">
                            Registration Number
                          </FieldLabel>

                          <Input
                            id="registrationNumber"
                            name="registrationNumber"
                            defaultValue={
                              company.registration_number
                            }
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
                            defaultValue={
                              company.email
                            }
                            required
                          />
                        </Field>

                        <Field>
                          <FieldLabel htmlFor="phone">
                            Phone
                          </FieldLabel>

                          <Input
                            id="phone"
                            name="phone"
                            defaultValue={
                              company.phone
                            }
                          />
                        </Field>

                        <Field>
                          <FieldLabel htmlFor="address">
                            Address
                          </FieldLabel>

                          <Input
                            id="address"
                            name="address"
                            defaultValue={
                              company.address
                            }
                          />
                        </Field>

                        <Field>
                          <FieldLabel htmlFor="currencyCode">
                            Currency Code
                          </FieldLabel>

                          <Select
                            name="currencyCode"
                            defaultValue={
                              company.currency_code
                            }
                          >
                            <SelectTrigger id="currencyCode">
                              <SelectValue placeholder="Select a currency" />
                            </SelectTrigger>

                            <SelectContent>
                              <SelectGroup>

                                <SelectItem value="USD">
                                  USD
                                </SelectItem>

                                <SelectItem value="EUR">
                                  EUR
                                </SelectItem>

                                <SelectItem value="GBP">
                                  GBP
                                </SelectItem>

                                <SelectItem value="JPY">
                                  JPY
                                </SelectItem>

                                <SelectItem value="KES">
                                  KES
                                </SelectItem>

                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        </Field>

                      </div>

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

              </DialogContent>
            </Dialog>

            {/* =================================================
                BRANCHES
            ================================================= */}

            <Button
              variant="outline"
              type="button"
              className="gap-2"
              onClick={handleViewBranches}
            >
              <Landmark className="h-4 w-4" />
              View Branches
            </Button>

            {/* =================================================
                COST CENTERS
            ================================================= */}

            <Button
              variant="outline"
              type="button"
              className="gap-2"
              onClick={handleViewCostCenters}
            >
              <Landmark className="h-4 w-4" />
              View Cost Centers
            </Button>

            {/* =================================================
                ACTIVATE / DEACTIVATE
            ================================================= */}

            <Button
              variant={
                active
                  ? "destructive"
                  : "default"
              }
              className="gap-2"
              onClick={() =>
                setConfirmToggle(true)
              }
            >
              {active ? (
                <PowerOff className="h-4 w-4" />
              ) : (
                <Power className="h-4 w-4" />
              )}

              {active
                ? "Deactivate"
                : "Activate"}
            </Button>

          </div>
        </div>

        {/* =====================================================
            CONTENT
        ===================================================== */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* ===================================================
              LEFT / MAIN
          =================================================== */}

          <div className="space-y-6 lg:col-span-2">

            {/* Company Information */}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Company Information
                </CardTitle>
              </CardHeader>

              <CardContent className="divide-y">

                <DetailRow
                  icon={Mail}
                  label="Email"
                  value={company.email}
                  copyable
                />

                <DetailRow
                  icon={Phone}
                  label="Phone"
                  value={company.phone}
                  copyable
                />

                <DetailRow
                  icon={MapPin}
                  label="Address"
                  value={company.address}
                />

              </CardContent>
            </Card>

            {/* Compliance */}

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Compliance & Financial
                </CardTitle>
              </CardHeader>

              <CardContent className="divide-y">

                <DetailRow
                  icon={FileText}
                  label="Registration Number"
                  value={
                    company.registration_number
                  }
                  copyable
                />

                <DetailRow
                  icon={FileText}
                  label="Tax Number"
                  value={company.tax_number}
                  copyable
                />

                <DetailRow
                  icon={CreditCard}
                  label="Currency"
                  value={company.currency_code}
                />

              </CardContent>
            </Card>

          </div>

          {/* ===================================================
              RIGHT
          =================================================== */}

          <div className="space-y-6">

            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Record History
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-1 divide-y">

                <DetailRow
                  icon={Calendar}
                  label="Created"
                  value={formatDate(
                    company.createdAt
                  )}
                />

                <DetailRow
                  icon={User}
                  label="Created by"
                  value={company.createdBy}
                />

                <Separator className="my-1" />

                <DetailRow
                  icon={Calendar}
                  label="Last updated"
                  value={formatDate(
                    company.updatedAt
                  )}
                />

                <DetailRow
                  icon={User}
                  label="Updated by"
                  value={company.updatedBy}
                />

              </CardContent>
            </Card>

          </div>

        </div>
      </div>

      {/* =======================================================
          CONFIRM STATUS TOGGLE
      ======================================================= */}

      <AlertDialog
        open={confirmToggle}
        onOpenChange={setConfirmToggle}
      >
        <AlertDialogContent>

          <AlertDialogHeader>

            <AlertDialogTitle>
              {active
                ? "Deactivate"
                : "Activate"}{" "}
              {company.name}?
            </AlertDialogTitle>

            <AlertDialogDescription>
              {active
                ? "This company will lose access until reactivated."
                : "This company will regain access immediately."}
            </AlertDialogDescription>

          </AlertDialogHeader>

          <AlertDialogFooter>

            <AlertDialogCancel
              disabled={isToggling}
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={handleToggleActive}
              disabled={isToggling}
              className={
                active
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {isToggling ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : active ? (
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