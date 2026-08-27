"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  ArrowLeft,
  CalendarDays,
  Lock,
  Unlock,
  Loader2,
  Calendar,
  User,
  Clock,
  CheckCircle2,
  XCircle,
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

type PeriodDetail = {
  id: number;
  company_id: number;
  period_name: string;
  start_date: string;
  end_date: string;
  status: "OPEN" | "CLOSED";
  created_at: string;
  updated_at: string;
  created_by: string;
  updated_by: string;
  created_by_user?: { name: string; email: string };
  updated_by_user?: { name: string; email: string };
};

export default function PeriodDetailPage() {
  const router = useRouter();
  const params = useParams();
  const periodId = params.id as string;

  const [period, setPeriod] = useState<PeriodDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionType, setActionType] = useState<"close" | "reopen" | "delete">(
    "close"
  );
  const [showActionDialog, setShowActionDialog] = useState(false);

  const fetchPeriod = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<PeriodDetail>(
        `/accounting-periods/${periodId}`
      );
      setPeriod(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch period details",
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

  const handleAction = async () => {
    if (!period) return;

    setActionLoading(true);
    try {
      let endpoint = "";
      let method = "PATCH";
      let successMessage = "";

      if (actionType === "close") {
        endpoint = `/accounting-periods/${period.id}/close`;
        successMessage = `${period.period_name} closed successfully.`;
      } else if (actionType === "reopen") {
        endpoint = `/accounting-periods/${period.id}/reopen`;
        successMessage = `${period.period_name} reopened successfully.`;
      } else if (actionType === "delete") {
        endpoint = `/accounting-periods/${period.id}`;
        method = "DELETE";
        successMessage = `${period.period_name} deleted successfully.`;
      }

      await apiFetch(endpoint, { method });

      toast.add({
        type: "success",
        description: successMessage,
      });

      setShowActionDialog(false);

      if (actionType === "delete") {
        router.push("/admin/accounting-periods");
      } else {
        await fetchPeriod();
      }
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || `Failed to ${actionType} accounting period.`,
      });
    } finally {
      setActionLoading(false);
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

  if (!period) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-muted-foreground">Accounting period not found</p>
        <Button
          onClick={() => router.push("/admin/accounting-periods")}
          className="mt-4"
        >
          Return to Periods
        </Button>
      </div>
    );
  }

  const isOpen = period.status === "OPEN";

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const calculateDuration = () => {
    const start = new Date(period.start_date);
    const end = new Date(period.end_date);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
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
            <BreadcrumbLink href="/admin/accounting-periods">
              Accounting Periods
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{period.period_name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push("/admin/accounting-periods")}
            className="mt-1"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">
                {period.period_name}
              </h1>
              <Badge
                variant="outline"
                className={
                  isOpen
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
                    : "border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
                }
              >
                <span
                  className={[
                    "h-1.5",
                    "w-1.5",
                    "rounded-full",
                    isOpen ? "bg-emerald-500" : "bg-zinc-400",
                  ].join(" ")}
                />
                {isOpen ? "Open" : "Closed"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              <Calendar className="inline h-3 w-3 mr-1" />
              {formatDate(period.start_date)} → {formatDate(period.end_date)}
              <span className="mx-2">•</span>
              {calculateDuration()} days
            </p>
          </div>
        </div>

        <div className="flex gap-2 shrink-0">
          {isOpen ? (
            <>
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => router.push(`/admin/accounting-periods/${period.id}/edit`)}
              >
                Edit Period
              </Button>
              <Button
                variant="destructive"
                className="gap-2"
                onClick={() => {
                  setActionType("delete");
                  setShowActionDialog(true);
                }}
              >
                <XCircle className="h-4 w-4" />
                Delete
              </Button>
              <Button
                className="gap-2 bg-orange-500 hover:bg-orange-600"
                onClick={() => {
                  setActionType("close");
                  setShowActionDialog(true);
                }}
              >
                <Lock className="h-4 w-4" />
                Close Period
              </Button>
            </>
          ) : (
            <Button
              className="gap-2"
              onClick={() => {
                setActionType("reopen");
                setShowActionDialog(true);
              }}
            >
              <Unlock className="h-4 w-4" />
              Reopen Period
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-primary/10 p-2">
              <CalendarDays className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-semibold leading-none">
                {calculateDuration()}
              </p>
              <p className="text-xs text-muted-foreground">Duration (days)</p>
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
                {isOpen ? "Open" : "Closed"}
              </p>
              <p className="text-xs text-muted-foreground">Status</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-blue-500/10 p-2">
              <Calendar className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs font-medium leading-none">
                {new Date(period.created_at).toLocaleDateString()}
              </p>
              <p className="text-xs text-muted-foreground">Created</p>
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
                {period.created_by_user?.name || "System"}
              </p>
              <p className="text-xs text-muted-foreground">Created By</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Period Details */}
      <Card>
        <CardHeader>
          <CardTitle>Period Information</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Period Name
              </dt>
              <dd className="mt-1 text-sm">{period.period_name}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Status
              </dt>
              <dd className="mt-1">
                <Badge
                  variant="outline"
                  className={
                    isOpen
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-zinc-200 bg-zinc-50 text-zinc-500"
                  }
                >
                  {isOpen ? "Open" : "Closed"}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Start Date
              </dt>
              <dd className="mt-1 text-sm">{formatDate(period.start_date)}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                End Date
              </dt>
              <dd className="mt-1 text-sm">{formatDate(period.end_date)}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Duration
              </dt>
              <dd className="mt-1 text-sm">{calculateDuration()} days</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Company ID
              </dt>
              <dd className="mt-1 text-sm">{period.company_id}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Created At
              </dt>
              <dd className="mt-1 text-sm">
                {new Date(period.created_at).toLocaleString()}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-muted-foreground">
                Updated At
              </dt>
              <dd className="mt-1 text-sm">
                {new Date(period.updated_at).toLocaleString()}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Action Confirmation Dialog */}
      <AlertDialog open={showActionDialog} onOpenChange={setShowActionDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {actionType === "close" && `Close ${period.period_name}?`}
              {actionType === "reopen" && `Reopen ${period.period_name}?`}
              {actionType === "delete" && `Delete ${period.period_name}?`}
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
            <AlertDialogCancel disabled={actionLoading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAction}
              disabled={actionLoading}
              className={
                actionType === "delete"
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : actionType === "close"
                  ? "bg-orange-500 hover:bg-orange-600"
                  : ""
              }
            >
              {actionLoading ? (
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
    </div>
  );
}