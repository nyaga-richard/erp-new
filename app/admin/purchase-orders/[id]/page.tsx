"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  ArrowLeft,
  FileText,
  CheckCircle2,
  Loader2,
  XCircle,
  Clock,
  Truck,
  Package,
  Building2,
  User,
  Calendar,
  DollarSign,
  Printer,
  Send,
  Check,
  Ban,
  Warehouse,
  Receipt,
  TrendingUp,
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
import type { PurchaseOrder, PurchaseOrderLine } from "../columns";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20",
  SUBMITTED: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  APPROVED: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  PARTIALLY_RECEIVED: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  RECEIVED: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  CANCELLED: "bg-red-500/10 text-red-600 border-red-500/20",
  CLOSED: "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
};

const STATUS_ICONS: Record<string, any> = {
  DRAFT: FileText,
  SUBMITTED: Clock,
  APPROVED: CheckCircle2,
  PARTIALLY_RECEIVED: Truck,
  RECEIVED: Package,
  CANCELLED: XCircle,
  CLOSED: Check,
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  APPROVED: "Approved",
  PARTIALLY_RECEIVED: "Partially Received",
  RECEIVED: "Received",
  CANCELLED: "Cancelled",
  CLOSED: "Closed",
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatDateTime(date: string) {
  return new Date(date).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }: { status: string }) {
  const Icon = STATUS_ICONS[status] || FileText;
  return (
    <Badge variant="outline" className={STATUS_STYLES[status] || ""}>
      <Icon className="h-3 w-3 mr-1" />
      {STATUS_LABELS[status] || status.replace("_", " ")}
    </Badge>
  );
}

export default function PurchaseOrderDetailPage() {
  const router = useRouter();
  const params = useParams();
  const poId = params.id as string;

  const [po, setPo] = useState<PurchaseOrder | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [statusDialog, setStatusDialog] = useState<{ open: boolean; status: string }>({
    open: false,
    status: "",
  });

  const fetchPurchaseOrder = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<PurchaseOrder>(`/purchase-orders/${poId}`);
      setPo(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch purchase order details",
      });
      router.push("/admin/purchase-orders");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (poId) {
      fetchPurchaseOrder();
    }
  }, [poId]);

  const handleStatusChange = async (newStatus: string) => {
    if (!po) return;

    setActionLoading(newStatus);
    try {
      await apiFetch(`/purchase-orders/${po.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });

      toast.add({
        type: "success",
        description: `Purchase order ${newStatus.toLowerCase()} successfully.`,
      });

      setStatusDialog({ open: false, status: "" });
      await fetchPurchaseOrder();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to update status.",
      });
    } finally {
      setActionLoading(null);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!po) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-muted-foreground">Purchase order not found</p>
        <Button onClick={() => router.push("/admin/purchase-orders")} className="mt-4">
          Return to Purchase Orders
        </Button>
      </div>
    );
  }

  const canEdit = po.status === "DRAFT";
  const canSubmit = po.status === "DRAFT";
  const canApprove = po.status === "SUBMITTED";
  const canCancel = po.status !== "CANCELLED" && po.status !== "CLOSED";
  const canClose = po.status === "APPROVED" || po.status === "PARTIALLY_RECEIVED" || po.status === "RECEIVED";

  // Calculate totals from lines for display
  const lineTotals = (po.lines || []).reduce(
    (acc, line) => {
      const taxRate = line.tax_rate || 0;
      const unitCostExclusive = Number(line.unit_cost);
      const quantity = Number(line.quantity);
      const discountAmount = Number(line.discount_amount || 0);
      const exclusiveAmount = unitCostExclusive * quantity;
      const taxableAmount = exclusiveAmount - discountAmount;
      const taxAmount = taxableAmount * (taxRate / 100);
      const inclusiveAmount = taxableAmount + taxAmount;

      acc.exclusiveTotal += exclusiveAmount;
      acc.discountTotal += discountAmount;
      acc.taxTotal += taxAmount;
      acc.inclusiveTotal += inclusiveAmount;
      return acc;
    },
    { exclusiveTotal: 0, discountTotal: 0, taxTotal: 0, inclusiveTotal: 0 }
  );

  return (
    <div className="space-y-6 p-6">
      {/* Breadcrumb - Hidden on print */}
      <div className="print:hidden">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/admin">Admin</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="/admin/purchase-orders">Purchase Orders</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{po.po_number}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between print:block">
        <div className="flex items-start gap-4 print:hidden">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push("/admin/purchase-orders")}
            className="mt-1"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight">
                {po.po_number}
              </h1>
              <StatusBadge status={po.status} />
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Supplier: {po.supplier?.supplier_name || "—"}
            </p>
          </div>
        </div>

        {/* Print Header */}
        <div className="hidden print:block mb-6">
          <div className="border-b pb-4">
            <h1 className="text-2xl font-bold">PURCHASE ORDER</h1>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <p className="text-sm">
                  <strong>PO Number:</strong> {po.po_number}
                </p>
                <p className="text-sm">
                  <strong>Status:</strong> {STATUS_LABELS[po.status] || po.status}
                </p>
                <p className="text-sm">
                  <strong>PO Date:</strong> {formatDate(po.po_date)}
                </p>
              </div>
              <div>
                <p className="text-sm">
                  <strong>Supplier:</strong> {po.supplier?.supplier_name || "—"}
                </p>
                {po.expected_date && (
                  <p className="text-sm">
                    <strong>Expected Date:</strong> {formatDate(po.expected_date)}
                  </p>
                )}
                <p className="text-sm">
                  <strong>Branch:</strong> {po.branch?.name || "—"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap print:hidden">
          {canEdit && (
            <Button
              variant="outline"
              onClick={() => router.push(`/admin/purchase-orders/${po.id}/edit`)}
            >
              Edit PO
            </Button>
          )}
          {canSubmit && (
            <Button
              onClick={() => setStatusDialog({ open: true, status: "SUBMITTED" })}
              className="gap-2"
            >
              <Send className="h-4 w-4" />
              Submit
            </Button>
          )}
          {canApprove && (
            <Button
              onClick={() => setStatusDialog({ open: true, status: "APPROVED" })}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              Approve
            </Button>
          )}
          {canCancel && po.status !== "DRAFT" && (
            <Button
              variant="destructive"
              onClick={() => setStatusDialog({ open: true, status: "CANCELLED" })}
              className="gap-2"
            >
              <Ban className="h-4 w-4" />
              Cancel
            </Button>
          )}
          {canClose && (
            <Button
              onClick={() => setStatusDialog({ open: true, status: "CLOSED" })}
              variant="outline"
              className="gap-2"
            >
              <Check className="h-4 w-4" />
              Close
            </Button>
          )}
          <Button variant="outline" onClick={handlePrint} className="gap-2">
            <Printer className="h-4 w-4" />
            Print
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-blue-500/10 p-2">
              <Building2 className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium leading-none">{po.branch?.name || "—"}</p>
              <p className="text-xs text-muted-foreground">Branch</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-purple-500/10 p-2">
              <Warehouse className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-sm font-medium leading-none">{po.warehouse?.name || "—"}</p>
              <p className="text-xs text-muted-foreground">Warehouse</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-emerald-500/10 p-2">
              <DollarSign className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-lg font-semibold leading-none">{formatCurrency(po.total)}</p>
              <p className="text-xs text-muted-foreground">Total Amount</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-orange-500/10 p-2">
              <Calendar className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <p className="text-sm font-medium leading-none">{formatDate(po.po_date)}</p>
              <p className="text-xs text-muted-foreground">PO Date</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Details */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Line Items</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="px-4 py-2 text-left font-medium">#</th>
                  <th className="px-4 py-2 text-left font-medium">Product</th>
                  <th className="px-4 py-2 text-right font-medium">Qty</th>
                  <th className="px-4 py-2 text-right font-medium">Unit Cost (Excl.)</th>
                  <th className="px-4 py-2 text-right font-medium">Discount</th>
                  <th className="px-4 py-2 text-right font-medium">Tax</th>
                  <th className="px-4 py-2 text-right font-medium">Total (Incl.)</th>
                </tr>
              </thead>
              <tbody>
                {(po.lines || []).map((line: PurchaseOrderLine, index: number) => {
                  const taxRate = line.tax_rate || 0;
                  const unitCostExclusive = Number(line.unit_cost);
                  const unitCostInclusive = taxRate > 0 
                    ? unitCostExclusive * (1 + taxRate / 100)
                    : unitCostExclusive;
                  const quantity = Number(line.quantity);
                  const exclusiveAmount = unitCostExclusive * quantity;
                  const discountAmount = Number(line.discount_amount || 0);
                  const taxableAmount = exclusiveAmount - discountAmount;
                  const taxAmount = taxableAmount * (taxRate / 100);
                  const inclusiveAmount = taxableAmount + taxAmount;

                  return (
                    <tr key={line.id} className="border-b last:border-0 hover:bg-muted/20">
                      <td className="px-4 py-2 text-center text-muted-foreground">
                        {index + 1}
                      </td>
                      <td className="px-4 py-2">
                        <div>
                          <span className="font-medium">{line.product?.name || "—"}</span>
                          <span className="text-xs text-muted-foreground block">
                            SKU: {line.product?.sku || "—"}
                          </span>
                          {line.tax_code && (
                            <Badge variant="outline" className="mt-1 text-xs font-mono">
                              {line.tax_code.code} ({line.tax_code.rate}%)
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-2 text-right">{line.quantity}</td>
                      <td className="px-4 py-2 text-right">{formatCurrency(unitCostExclusive)}</td>
                      <td className="px-4 py-2 text-right">
                        {discountAmount > 0 ? formatCurrency(discountAmount) : "—"}
                      </td>
                      <td className="px-4 py-2 text-right">{formatCurrency(taxAmount)}</td>
                      <td className="px-4 py-2 text-right font-medium text-emerald-600">
                        {formatCurrency(inclusiveAmount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t font-semibold">
                  <td colSpan={4} className="px-4 py-2"></td>
                  <td className="px-4 py-2 text-right">Subtotal:</td>
                  <td className="px-4 py-2 text-right">{formatCurrency(po.subtotal)}</td>
                </tr>
                <tr className="border-t font-semibold">
                  <td colSpan={4} className="px-4 py-2"></td>
                  <td className="px-4 py-2 text-right">Tax Total:</td>
                  <td className="px-4 py-2 text-right">{formatCurrency(po.tax_total)}</td>
                </tr>
                {po.discount_amount > 0 && (
                  <tr className="border-t font-semibold">
                    <td colSpan={4} className="px-4 py-2"></td>
                    <td className="px-4 py-2 text-right">Discount:</td>
                    <td className="px-4 py-2 text-right text-red-600">
                      -{formatCurrency(po.discount_amount)}
                    </td>
                  </tr>
                )}
                <tr className="border-t border-b-2 font-bold">
                  <td colSpan={4} className="px-4 py-2"></td>
                  <td className="px-4 py-2 text-right text-lg">Total:</td>
                  <td className="px-4 py-2 text-right text-lg text-emerald-600">
                    {formatCurrency(po.total)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs text-muted-foreground">Supplier</p>
              <p className="font-medium">{po.supplier?.supplier_name || "—"}</p>
              <p className="text-sm text-muted-foreground">{po.supplier?.supplier_code || "—"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Expected Date</p>
              <p className="font-medium">{po.expected_date ? formatDate(po.expected_date) : "—"}</p>
            </div>
            {po.notes && (
              <div>
                <p className="text-xs text-muted-foreground">Notes</p>
                <p className="text-sm whitespace-pre-wrap">{po.notes}</p>
              </div>
            )}
            <div>
              <p className="text-xs text-muted-foreground">Created</p>
              <p className="text-sm">{formatDateTime(po.created_at)}</p>
              <p className="text-xs text-muted-foreground">by {po.created_by || "System"}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Last Updated</p>
              <p className="text-sm">{formatDateTime(po.updated_at)}</p>
              <p className="text-xs text-muted-foreground">by {po.updated_by || "System"}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Print Footer */}
      <div className="hidden print:block mt-8 border-t pt-4">
        <div className="grid grid-cols-2 gap-8 text-sm">
          <div>
            <p className="font-medium">Prepared By</p>
            <p className="mt-8 border-t pt-1">Signature</p>
            <p className="mt-1 text-xs text-muted-foreground">Date: {new Date().toLocaleDateString()}</p>
          </div>
          <div>
            <p className="font-medium">Authorized By</p>
            <p className="mt-8 border-t pt-1">Signature</p>
            <p className="mt-1 text-xs text-muted-foreground">Date: {new Date().toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {/* Status Change Dialog */}
      <AlertDialog
        open={statusDialog.open}
        onOpenChange={(open) => !open && setStatusDialog({ open: false, status: "" })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusDialog.status === "SUBMITTED" && "Submit Purchase Order?"}
              {statusDialog.status === "APPROVED" && "Approve Purchase Order?"}
              {statusDialog.status === "CANCELLED" && "Cancel Purchase Order?"}
              {statusDialog.status === "CLOSED" && "Close Purchase Order?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusDialog.status === "SUBMITTED" &&
                "This will submit the purchase order for approval."}
              {statusDialog.status === "APPROVED" &&
                "This will approve the purchase order and make it ready for receiving."}
              {statusDialog.status === "CANCELLED" &&
                "This will cancel the purchase order. This action cannot be undone."}
              {statusDialog.status === "CLOSED" &&
                "This will close the purchase order. No further changes can be made."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoading !== null}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleStatusChange(statusDialog.status)}
              disabled={actionLoading !== null}
              className={
                statusDialog.status === "CANCELLED"
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {actionLoading === statusDialog.status ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                statusDialog.status.charAt(0) + statusDialog.status.slice(1).toLowerCase()
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Print CSS */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: visible;
          }
          .print\\:hidden {
            display: none !important;
          }
          .print\\:block {
            display: block !important;
          }
          .print\\:grid-cols-4 {
            grid-template-columns: repeat(4, 1fr) !important;
          }
          .print\\:shadow-none {
            box-shadow: none !important;
          }
          .print\\:border-0 {
            border: 0 !important;
          }
          .no-print {
            display: none !important;
          }
          .print-break-inside-avoid {
            break-inside: avoid;
          }
        }
        @page {
          margin: 1.5cm;
          size: A4 portrait;
        }
      `}</style>
    </div>
  );
}