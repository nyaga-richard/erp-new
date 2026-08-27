"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  FileText,
  CheckCircle2,
  Loader2,
  Plus,
  XCircle,
  Clock,
  Truck,
  Package,
} from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getColumns, type PurchaseOrder } from "./columns";
import { DataTable } from "../../../components/data-table";

export default function PurchaseOrdersPage() {
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const router = useRouter();

  const fetchPurchaseOrders = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<PurchaseOrder[]>("/purchase-orders");
      setPurchaseOrders(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch purchase orders",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPurchaseOrders();
  }, []);

  const filteredPurchaseOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const safeString = (value: unknown): string =>
      String(value ?? "").toLowerCase();

    return purchaseOrders.filter((po) => {
      const matchesQuery =
        !query ||
        safeString(po.po_number).includes(query) ||
        safeString(po.supplier?.supplier_name).includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "draft" && po.status === "DRAFT") ||
        (statusFilter === "submitted" && po.status === "SUBMITTED") ||
        (statusFilter === "approved" && po.status === "APPROVED") ||
        (statusFilter === "received" && po.status === "RECEIVED") ||
        (statusFilter === "cancelled" && po.status === "CANCELLED") ||
        (statusFilter === "closed" && po.status === "CLOSED");

      return matchesQuery && matchesStatus;
    });
  }, [purchaseOrders, searchQuery, statusFilter]);

  const isFiltered = searchQuery.trim() !== "" || statusFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const stats = useMemo(() => {
    const draft = purchaseOrders.filter((p) => p.status === "DRAFT").length;
    const submitted = purchaseOrders.filter((p) => p.status === "SUBMITTED").length;
    const approved = purchaseOrders.filter((p) => p.status === "APPROVED").length;
    const received = purchaseOrders.filter((p) => p.status === "RECEIVED").length;
    const cancelled = purchaseOrders.filter((p) => p.status === "CANCELLED").length;
    const closed = purchaseOrders.filter((p) => p.status === "CLOSED").length;
    return {
      total: purchaseOrders.length,
      draft,
      submitted,
      approved,
      received,
      cancelled,
      closed,
    };
  }, [purchaseOrders]);

  const columns = useMemo(
    () =>
      getColumns({
        onView: (po) => router.push(`/admin/purchase-orders/${po.id}`),
        onEdit: (po) => router.push(`/admin/purchase-orders/${po.id}/edit`),
      }),
    [router]
  );

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Purchase Orders</h1>
            <p className="text-sm text-muted-foreground">
              Manage purchase orders, track deliveries, and monitor supplier purchases.
            </p>
          </div>

          <Button 
            className="gap-2 shrink-0"
            onClick={() => router.push("/admin/purchase-orders/create")}
          >
            <Plus className="h-4 w-4" />
            New Purchase Order
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          <Card>
            <CardContent className="flex items-center gap-3 py-3">
              <div className="rounded-lg bg-primary/10 p-2">
                <FileText className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-xl font-semibold leading-none">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-3">
              <div className="rounded-lg bg-zinc-500/10 p-2">
                <FileText className="h-4 w-4 text-zinc-500" />
              </div>
              <div>
                <p className="text-xl font-semibold leading-none">{stats.draft}</p>
                <p className="text-xs text-muted-foreground">Draft</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-3">
              <div className="rounded-lg bg-blue-500/10 p-2">
                <Clock className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <p className="text-xl font-semibold leading-none">{stats.submitted}</p>
                <p className="text-xs text-muted-foreground">Submitted</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-3">
              <div className="rounded-lg bg-emerald-500/10 p-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <div>
                <p className="text-xl font-semibold leading-none">{stats.approved}</p>
                <p className="text-xs text-muted-foreground">Approved</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-3">
              <div className="rounded-lg bg-purple-500/10 p-2">
                <Truck className="h-4 w-4 text-purple-600" />
              </div>
              <div>
                <p className="text-xl font-semibold leading-none">{stats.received}</p>
                <p className="text-xs text-muted-foreground">Received</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-3">
              <div className="rounded-lg bg-red-500/10 p-2">
                <XCircle className="h-4 w-4 text-red-600" />
              </div>
              <div>
                <p className="text-xl font-semibold leading-none">{stats.cancelled}</p>
                <p className="text-xs text-muted-foreground">Cancelled</p>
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
            data={filteredPurchaseOrders}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by PO number or supplier..."
            isFiltered={isFiltered}
            onResetFilters={resetFilters}
            filters={[
              {
                key: "status",
                placeholder: "Status",
                value: statusFilter,
                onValueChange: setStatusFilter,
                options: [
                  { label: "All Statuses", value: "all" },
                  { label: "Draft", value: "draft" },
                  { label: "Submitted", value: "submitted" },
                  { label: "Approved", value: "approved" },
                  { label: "Received", value: "received" },
                  { label: "Cancelled", value: "cancelled" },
                  { label: "Closed", value: "closed" },
                ],
              },
            ]}
          />
        )}
      </div>
    </TooltipProvider>
  );
}