"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import { ArrowLeft, Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { TaxCode } from "../../columns";

export default function EditTaxCodePage() {
  const router = useRouter();
  const params = useParams();
  const taxCodeId = params.id as string;

  const [taxCode, setTaxCode] = useState<TaxCode | null>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    taxType: "",
    rate: "",
    inputAccountId: "none",
    outputAccountId: "none",
    payableAccountId: "none",
    isRecoverable: false,
    isCompound: false,
    effectiveFrom: "",
    effectiveTo: "",
  });

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [taxCodeData, accountsData] = await Promise.all([
        apiFetch<TaxCode>(`/tax-codes/${taxCodeId}`),
        apiFetch<any[]>("/chart-of-accounts"),
      ]);

      setTaxCode(taxCodeData);
      setAccounts(accountsData);

      setFormData({
        name: taxCodeData.name,
        taxType: taxCodeData.tax_type,
        rate: String(taxCodeData.rate),
        inputAccountId: taxCodeData.input_account_id
          ? String(taxCodeData.input_account_id)
          : "none",
        outputAccountId: taxCodeData.output_account_id
          ? String(taxCodeData.output_account_id)
          : "none",
        payableAccountId: taxCodeData.payable_account_id
          ? String(taxCodeData.payable_account_id)
          : "none",
        isRecoverable: taxCodeData.is_recoverable,
        isCompound: taxCodeData.is_compound,
        effectiveFrom: taxCodeData.effective_from.split("T")[0],
        effectiveTo: taxCodeData.effective_to
          ? taxCodeData.effective_to.split("T")[0]
          : "",
      });
    } catch (error) {
      toast.add({
        type: "error",
        description: "Failed to fetch tax code data",
      });
      router.push("/admin/tax-codes");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (taxCodeId) {
      fetchData();
    }
  }, [taxCodeId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const payload = {
        name: formData.name,
        taxType: formData.taxType,
        rate: Number(formData.rate),
        inputAccountId:
          formData.inputAccountId !== "none" ? Number(formData.inputAccountId) : null,
        outputAccountId:
          formData.outputAccountId !== "none" ? Number(formData.outputAccountId) : null,
        payableAccountId:
          formData.payableAccountId !== "none" ? Number(formData.payableAccountId) : null,
        isRecoverable: formData.isRecoverable,
        isCompound: formData.isCompound,
        effectiveFrom: formData.effectiveFrom,
        effectiveTo: formData.effectiveTo || null,
      };

      await apiFetch(`/tax-codes/${taxCodeId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description: "Tax code updated successfully.",
      });

      router.push(`/admin/tax-codes/${taxCodeId}`);
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to update tax code.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-96" />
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
            <BreadcrumbLink href={`/admin/tax-codes/${taxCodeId}`}>
              {taxCode.name}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Edit</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.push(`/admin/tax-codes/${taxCodeId}`)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit Tax Code</h1>
          <p className="text-sm text-muted-foreground">
            Update the details for {taxCode.name}
          </p>
        </div>
      </div>

      {/* Edit Form */}
      <Card>
        <CardHeader>
          <CardTitle>Tax Code Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
            {/* Code - Read Only */}
            <div className="space-y-2">
              <Label>Code</Label>
              <div className="text-sm text-muted-foreground py-2 px-3 border rounded-md bg-muted">
                {taxCode.code} (Cannot be changed)
              </div>
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter tax code name"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Tax Type */}
              <div className="space-y-2">
                <Label htmlFor="taxType">Tax Type *</Label>
                <Select
                  value={formData.taxType}
                  onValueChange={(value) =>
                    setFormData({ ...formData, taxType: value ?? "none" })
                  }
                >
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
              </div>

              {/* Rate */}
              <div className="space-y-2">
                <Label htmlFor="rate">Rate (%) *</Label>
                <Input
                  id="rate"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.rate}
                  onChange={(e) =>
                    setFormData({ ...formData, rate: e.target.value })
                  }
                  placeholder="0.00"
                  required
                />
              </div>
            </div>

            {/* Accounting Accounts */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="inputAccountId">Input Account</Label>
                <Select
                  value={formData.inputAccountId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, inputAccountId: value ?? "none" })
                  }
                >
                  <SelectTrigger id="inputAccountId">
                    <SelectValue placeholder="Select account" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">None</SelectItem>
                      {accounts
                        .filter((a) => a.account_type === "ASSET")
                        .map((account) => (
                          <SelectItem key={account.id} value={String(account.id)}>
                            {account.account_name}
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="outputAccountId">Output Account</Label>
                <Select
                  value={formData.outputAccountId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, outputAccountId: value ?? "none" })
                  }
                >
                  <SelectTrigger id="outputAccountId">
                    <SelectValue placeholder="Select account" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">None</SelectItem>
                      {accounts
                        .filter((a) => a.account_type === "LIABILITY")
                        .map((account) => (
                          <SelectItem key={account.id} value={String(account.id)}>
                            {account.account_name}
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="payableAccountId">Payable Account</Label>
                <Select
                  value={formData.payableAccountId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, payableAccountId: value ?? "none"})
                  }
                >
                  <SelectTrigger id="payableAccountId">
                    <SelectValue placeholder="Select account" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">None</SelectItem>
                      {accounts
                        .filter((a) => a.account_type === "LIABILITY")
                        .map((account) => (
                          <SelectItem key={account.id} value={String(account.id)}>
                            {account.account_name}
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Effective Dates */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="effectiveFrom">Effective From *</Label>
                <Input
                  id="effectiveFrom"
                  type="date"
                  value={formData.effectiveFrom}
                  onChange={(e) =>
                    setFormData({ ...formData, effectiveFrom: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="effectiveTo">Effective To</Label>
                <Input
                  id="effectiveTo"
                  type="date"
                  value={formData.effectiveTo}
                  onChange={(e) =>
                    setFormData({ ...formData, effectiveTo: e.target.value })
                  }
                />
              </div>
            </div>

            {/* Flags */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Switch
                  id="isRecoverable"
                  checked={formData.isRecoverable}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isRecoverable: checked })
                  }
                />
                <Label htmlFor="isRecoverable">Recoverable</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="isCompound"
                  checked={formData.isCompound}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isCompound: checked })
                  }
                />
                <Label htmlFor="isCompound">Compound Tax</Label>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(`/admin/tax-codes/${taxCodeId}`)}
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}