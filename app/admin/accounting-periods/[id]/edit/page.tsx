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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AccountingPeriod } from "../../columns";

export default function EditPeriodPage() {
  const router = useRouter();
  const params = useParams();
  const periodId = params.id as string;

  const [period, setPeriod] = useState<AccountingPeriod | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    periodName: "",
    startDate: "",
    endDate: "",
  });

  const fetchPeriod = async () => {
    try {
      setIsLoading(true);
      const data = await apiFetch<AccountingPeriod>(
        `/accounting-periods/${periodId}`
      );
      setPeriod(data);
      setFormData({
        periodName: data.period_name,
        startDate: data.start_date.split("T")[0],
        endDate: data.end_date.split("T")[0],
      });
    } catch (error) {
      toast.add({
        type: "error",
        description: "Failed to fetch period data",
      });
      router.push("/admin/accounting-periods");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (periodId) {
      fetchPeriod();
    }
  }, [periodId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const payload = {
        periodName: formData.periodName,
        startDate: formData.startDate,
        endDate: formData.endDate,
      };

      await apiFetch(`/accounting-periods/${periodId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description: "Period updated successfully.",
      });

      router.push(`/admin/accounting-periods/${periodId}`);
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to update period.",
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

  if (!period) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-muted-foreground">Period not found</p>
        <Button
          onClick={() => router.push("/admin/accounting-periods")}
          className="mt-4"
        >
          Return to Periods
        </Button>
      </div>
    );
  }

  if (period.status === "CLOSED") {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="text-center">
          <h2 className="text-2xl font-bold">Period is Closed</h2>
          <p className="text-muted-foreground mt-2">
            Closed periods cannot be edited. Please reopen the period first.
          </p>
          <Button
            onClick={() => router.push(`/admin/accounting-periods/${periodId}`)}
            className="mt-4"
          >
            Return to Period Details
          </Button>
        </div>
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
            <BreadcrumbLink href="/admin/accounting-periods">
              Accounting Periods
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href={`/admin/accounting-periods/${periodId}`}>
              {period.period_name}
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
          onClick={() => router.push(`/admin/accounting-periods/${periodId}`)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit Period</h1>
          <p className="text-sm text-muted-foreground">
            Update the details for {period.period_name}
          </p>
        </div>
      </div>

      {/* Edit Form */}
      <Card>
        <CardHeader>
          <CardTitle>Period Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
            {/* Period Name */}
            <div className="space-y-2">
              <Label htmlFor="periodName">Period Name *</Label>
              <Input
                id="periodName"
                value={formData.periodName}
                onChange={(e) =>
                  setFormData({ ...formData, periodName: e.target.value })
                }
                placeholder="Enter period name"
                required
              />
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date *</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) =>
                    setFormData({ ...formData, startDate: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">End Date *</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={formData.endDate}
                  onChange={(e) =>
                    setFormData({ ...formData, endDate: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            {/* Status Info */}
            <div className="rounded-md bg-blue-50 p-4 dark:bg-blue-950/50">
              <div className="flex">
                <div className="flex-shrink-0">
                  <span className="text-blue-400">ℹ️</span>
                </div>
                <div className="ml-3 flex-1 md:flex md:justify-between">
                  <p className="text-sm text-blue-700 dark:text-blue-400">
                    This period is currently <strong>OPEN</strong>. You can
                    change the name and dates as needed.
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  router.push(`/admin/accounting-periods/${periodId}`)
                }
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