"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Save,
  RefreshCw,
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

import type { Customer } from "../../columns";

const STATUS_STYLES: Record<Customer["status"], string> = {
  ACTIVE:
    "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  BLOCKED:
    "bg-red-500/10 text-red-600 border-red-500/20",
  INACTIVE:
    "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
};

export default function CustomerEditPage() {
  const params = useParams();
  const router = useRouter();

  const customerId = String(params.id);

  const [customer, setCustomer] =
    useState<Customer | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState({
    customerCode: "",
    customerName: "",
    phone: "",
    email: "",
    address: "",
    taxNumber: "",
    creditLimit: "0",
    creditDays: "0",
  });

  useEffect(() => {
    fetchCustomer();
  }, [customerId]);

  async function fetchCustomer() {
    try {
      setIsLoading(true);

      const response = await apiFetch(
        `/customers/${customerId}`
      );

      const data =
        response instanceof Response
          ? await response.json()
          : response;

      setCustomer(data);

      setForm({
        customerCode: data.customer_code ?? "",
        customerName: data.customer_name ?? "",
        phone: data.phone ?? "",
        email: data.email ?? "",
        address: data.address ?? "",
        taxNumber: data.tax_number ?? "",
        creditLimit: String(data.credit_limit ?? 0),
        creditDays: String(data.credit_days ?? 0),
      });
    } catch (error: any) {
      console.error("Failed to fetch customer:", error);

      toast.add({
        type: "error",
        description:
          error?.message ||
          "Failed to load customer.",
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

    if (!form.customerCode.trim()) {
      toast.add({
        type: "error",
        description: "Customer code is required.",
      });
      return;
    }

    if (!form.customerName.trim()) {
      toast.add({
        type: "error",
        description: "Customer name is required.",
      });
      return;
    }

    try {
      setIsSaving(true);

      await apiFetch(`/customers/${customerId}`, {
        method: "PATCH",
        body: JSON.stringify({
          customerCode: form.customerCode.trim(),
          customerName: form.customerName.trim(),
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          address: form.address.trim() || null,
          taxNumber: form.taxNumber.trim() || null,
          creditLimit: Number(form.creditLimit || 0),
          creditDays: Number(form.creditDays || 0),
        }),
      });

      toast.add({
        type: "success",
        description:
          "Customer updated successfully.",
      });

      router.push(
        `/admin/customers/${customerId}`
      );
      router.refresh();
    } catch (error: any) {
      console.error(
        "Failed to update customer:",
        error
      );

      toast.add({
        type: "error",
        description:
          error?.message ||
          "Failed to update customer.",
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

  if (!customer) {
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
            Customer not found.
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
              Edit Customer
            </h1>

            <p className="text-sm text-muted-foreground">
              Update customer information and credit terms.
            </p>
          </div>
        </div>

        <Badge
          variant="outline"
          className={STATUS_STYLES[customer.status]}
        >
          {customer.status}
        </Badge>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid gap-6 lg:grid-cols-3">

          {/* Main details */}

          <Card className="lg:col-span-2">

            <CardHeader>
              <CardTitle>
                Customer Information
              </CardTitle>
            </CardHeader>

            <CardContent>

              <FieldSet>
                <FieldGroup>

                  <div className="grid gap-4 sm:grid-cols-2">

                    <Field>
                      <FieldLabel htmlFor="customerCode">
                        Customer Code
                      </FieldLabel>

                      <Input
                        id="customerCode"
                        value={form.customerCode}
                        onChange={(e) =>
                          updateField(
                            "customerCode",
                            e.target.value
                          )
                        }
                        autoComplete="off"
                        required
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="customerName">
                        Customer Name
                      </FieldLabel>

                      <Input
                        id="customerName"
                        value={form.customerName}
                        onChange={(e) =>
                          updateField(
                            "customerName",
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
                    Receivable Account
                  </FieldLabel>

                  <Input
                    value={
                      customer.receivable_account_id ??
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