"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  RefreshCw,
  Save,
} from "lucide-react";

import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from "@/components/ui/field";

import { Input } from "@/components/ui/input";

import type { Supplier } from "../../columns";

const STATUS_STYLES: Record<Supplier["status"], string> = {
  ACTIVE:
    "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",

  BLOCKED:
    "bg-red-500/10 text-red-600 border-red-500/20",

  INACTIVE:
    "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
};

export default function SupplierEditPage() {
  const params = useParams();
  const router = useRouter();

  const supplierId = String(params.id);

  const [supplier, setSupplier] =
    useState<Supplier | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    supplierCode: "",
    supplierName: "",
    phone: "",
    email: "",
    address: "",
    taxNumber: "",
    creditLimit: "0",
    creditDays: "0",
  });

  useEffect(() => {
    fetchSupplier();
  }, [supplierId]);

  async function fetchSupplier() {
    try {
      setIsLoading(true);

      const response = await apiFetch(
        `/suppliers/${supplierId}`
      );

      const data =
        response instanceof Response
          ? await response.json()
          : response;

      setSupplier(data);

      setForm({
        supplierCode: data.supplier_code ?? "",
        supplierName: data.supplier_name ?? "",
        phone: data.phone ?? "",
        email: data.email ?? "",
        address: data.address ?? "",
        taxNumber: data.tax_number ?? "",
        creditLimit: String(data.credit_limit ?? 0),
        creditDays: String(data.credit_days ?? 0),
      });
    } catch (error: any) {
      console.error(
        "Failed to fetch supplier:",
        error
      );

      toast.add({
        type: "error",
        description:
          error?.message ||
          "Failed to load supplier.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  function updateField(
    field: keyof typeof form,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!form.supplierCode.trim()) {
      toast.add({
        type: "error",
        description: "Supplier code is required.",
      });
      return;
    }

    if (!form.supplierName.trim()) {
      toast.add({
        type: "error",
        description: "Supplier name is required.",
      });
      return;
    }

    try {
      setIsSaving(true);

      await apiFetch(`/suppliers/${supplierId}`, {
        method: "PATCH",
        body: JSON.stringify({
          supplierCode: form.supplierCode.trim(),
          supplierName: form.supplierName.trim(),
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          address: form.address.trim() || null,
          taxNumber: form.taxNumber.trim() || null,
          creditLimit: Number(
            form.creditLimit || 0
          ),
          creditDays: Number(
            form.creditDays || 0
          ),
        }),
      });

      toast.add({
        type: "success",
        description:
          "Supplier updated successfully.",
      });

      router.push(
        `/admin/suppliers/${supplierId}`
      );

      router.refresh();
    } catch (error: any) {
      console.error(
        "Failed to update supplier:",
        error
      );

      toast.add({
        type: "error",
        description:
          error?.message ||
          "Failed to update supplier.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!supplier) {
    return (
      <div className="space-y-4 p-6">

        <Button
          variant="ghost"
          onClick={() => router.back()}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <Card>
          <CardContent className="flex min-h-[250px] items-center justify-center">
            Supplier not found.
          </CardContent>
        </Card>

      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">

      {/* Header */}

      <div className="flex items-center justify-between">

        <div className="flex items-center gap-3">

          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>

          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Edit Supplier
            </h1>

            <p className="text-sm text-muted-foreground">
              Update supplier information and credit terms.
            </p>
          </div>

        </div>

        <Badge
          variant="outline"
          className={STATUS_STYLES[supplier.status]}
        >
          {supplier.status}
        </Badge>

      </div>

      <form onSubmit={handleSubmit}>

        <div className="grid gap-6 lg:grid-cols-3">

          {/* Supplier information */}

          <Card className="lg:col-span-2">

            <CardHeader>
              <CardTitle>
                Supplier Information
              </CardTitle>
            </CardHeader>

            <CardContent>

              <FieldSet>
                <FieldGroup>

                  <div className="grid gap-4 sm:grid-cols-2">

                    <Field>
                      <FieldLabel htmlFor="supplierCode">
                        Supplier Code
                      </FieldLabel>

                      <Input
                        id="supplierCode"
                        value={form.supplierCode}
                        onChange={(e) =>
                          updateField(
                            "supplierCode",
                            e.target.value
                          )
                        }
                        autoComplete="off"
                        required
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="supplierName">
                        Supplier Name
                      </FieldLabel>

                      <Input
                        id="supplierName"
                        value={form.supplierName}
                        onChange={(e) =>
                          updateField(
                            "supplierName",
                            e.target.value
                          )
                        }
                        autoComplete="off"
                        required
                      />
                    </Field>

                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">

                    <Field>
                      <FieldLabel htmlFor="email">
                        Email
                      </FieldLabel>

                      <Input
                        id="email"
                        type="email"
                        value={form.email}
                        onChange={(e) =>
                          updateField(
                            "email",
                            e.target.value
                          )
                        }
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="phone">
                        Phone
                      </FieldLabel>

                      <Input
                        id="phone"
                        value={form.phone}
                        onChange={(e) =>
                          updateField(
                            "phone",
                            e.target.value
                          )
                        }
                      />
                    </Field>

                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">

                    <Field>
                      <FieldLabel htmlFor="address">
                        Address
                      </FieldLabel>

                      <Input
                        id="address"
                        value={form.address}
                        onChange={(e) =>
                          updateField(
                            "address",
                            e.target.value
                          )
                        }
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="taxNumber">
                        Tax Number
                      </FieldLabel>

                      <Input
                        id="taxNumber"
                        value={form.taxNumber}
                        onChange={(e) =>
                          updateField(
                            "taxNumber",
                            e.target.value
                          )
                        }
                      />
                    </Field>

                  </div>

                </FieldGroup>
              </FieldSet>

            </CardContent>
          </Card>

          {/* Credit / accounting */}

          <Card>

            <CardHeader>
              <CardTitle>
                Credit & Accounting
              </CardTitle>
            </CardHeader>

            <CardContent>

              <FieldGroup>

                <Field>
                  <FieldLabel htmlFor="creditLimit">
                    Credit Limit
                  </FieldLabel>

                  <Input
                    id="creditLimit"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.creditLimit}
                    onChange={(e) =>
                      updateField(
                        "creditLimit",
                        e.target.value
                      )
                    }
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="creditDays">
                    Credit Days
                  </FieldLabel>

                  <Input
                    id="creditDays"
                    type="number"
                    min="0"
                    step="1"
                    value={form.creditDays}
                    onChange={(e) =>
                      updateField(
                        "creditDays",
                        e.target.value
                      )
                    }
                  />
                </Field>

                <Field>
                  <FieldLabel>
                    Payable Account
                  </FieldLabel>

                  <Input
                    value={
                      supplier.payable_account_id ??
                      "—"
                    }
                    disabled
                    className="font-mono"
                  />

                  <p className="text-xs text-muted-foreground">
                    This accounting account is managed
                    automatically.
                  </p>
                </Field>

              </FieldGroup>

            </CardContent>
          </Card>

        </div>

        {/* Actions */}

        <div className="mt-6 flex justify-end gap-2">

          <Button
            type="button"
            variant="outline"
            disabled={isSaving}
            onClick={() => router.back()}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>

        </div>

      </form>
    </div>
  );
}