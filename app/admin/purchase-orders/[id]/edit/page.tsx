"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter, useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import { ArrowLeft, Loader2, Save, X, Plus, Trash2, ChevronsUpDown, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { PurchaseOrder, PurchaseOrderLine } from "../../columns";

// Helper to get company ID from localStorage
const getCompanyId = () => {
  try {
    const userStr = localStorage.getItem("user");
    if (userStr) {
      const user = JSON.parse(userStr);
      return user?.company_id || null;
    }
  } catch (e) {
    console.error("Failed to get user from localStorage:", e);
  }
  return null;
};

interface Product {
  id: number;
  name: string;
  sku: string;
  tax_code_id: number | null;
  tax_code?: {
    id: number;
    code: string;
    name: string;
    rate: string | number;
    tax_type: string;
  };
  purchase_price: string | number;
  selling_price: string | number;
  unit_of_measure: string;
  is_active: boolean;
}

interface LineItem {
  id: string | number;
  productId: string;
  product?: Product;
  quantity: number;
  unitCostInclusive: number;
  discountAmount: number;
  taxCodeId: string;
  taxRate: number;
  unitCostExclusive: number;
  exclusiveAmount: number;
  taxableAmount: number;
  taxAmount: number;
  inclusiveAmount: number;
}

interface SearchableSelectProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: Array<{
    id: number;
    name: string;
    code?: string;
    [key: string]: any;
  }>;
  placeholder: string;
  displayField?: string;
  searchPlaceholder?: string;
  required?: boolean;
  disabled?: boolean;
}

function SearchableSelect({
  label,
  value,
  onValueChange,
  options,
  placeholder,
  displayField = "name",
  searchPlaceholder = "Search...",
  required = false,
  disabled = false,
}: SearchableSelectProps) {
  const [open, setOpen] = useState(false);

  const selectedOption = options.find(
    (opt) => String(opt.id) === value
  );

  return (
    <div className="space-y-2">
      <Label>
        {label} {required && "*"}
      </Label>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger >
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            disabled={disabled}
          >
            {selectedOption ? (
              <span className="truncate">
                {selectedOption[displayField]}
                {selectedOption.code && ` (${selectedOption.code})`}
              </span>
            ) : (
              <span className="text-muted-foreground">
                {placeholder}
              </span>
            )}

            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-full min-w-[240px] p-0">
          <Command>
            <CommandInput placeholder={searchPlaceholder} />

            <CommandList>
              <CommandEmpty>No results found.</CommandEmpty>

              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.id}
                    value={`${option[displayField]} ${option.code ?? ""}`}
                    onSelect={() => {
                      onValueChange(
                        String(option.id) === value
                          ? ""
                          : String(option.id)
                      );
                      setOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        value === String(option.id)
                          ? "opacity-100"
                          : "opacity-0"
                      )}
                    />

                    <span>
                      {option[displayField]}
                      {option.code && ` (${option.code})`}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
}

const EMPTY_LINE = (): LineItem => ({
  id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  productId: "",
  quantity: 1,
  unitCostInclusive: 0,
  discountAmount: 0,
  taxCodeId: "none",
  taxRate: 0,
  unitCostExclusive: 0,
  exclusiveAmount: 0,
  taxableAmount: 0,
  taxAmount: 0,
  inclusiveAmount: 0,
});

export default function EditPurchaseOrderPage() {
  const router = useRouter();
  const params = useParams();
  const poId = params.id as string;

  const [po, setPo] = useState<PurchaseOrder | null>(null);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingWarehouses, setIsLoadingWarehouses] = useState(false);

  const [formData, setFormData] = useState({
    branchId: "",
    supplierId: "",
    poDate: "",
    expectedDate: "",
    warehouseId: "",
    notes: "",
  });

  const [lines, setLines] = useState<LineItem[]>([]);

  const fetchData = async () => {
    try {
      setIsLoading(true);

      const companyId = getCompanyId();
      if (!companyId) {
        toast.add({
          type: "error",
          description: "Could not find company information. Please log in again.",
        });
        router.push("/admin/purchase-orders");
        return;
      }

      const [poData, suppliersData, branchesData, productsData] = await Promise.all([
        apiFetch<PurchaseOrder>(`/purchase-orders/${poId}`),
        apiFetch<any[]>("/suppliers"),
        apiFetch<any[]>(`/companies/${companyId}/branches?is_active=true`),
        apiFetch<Product[]>("/products?isActive=true"),
      ]);

      setPo(poData);
      setSuppliers(suppliersData || []);
      setBranches(branchesData || []);
      setProducts(productsData || []);

      // Fetch warehouses for the branch
      if (poData.branch_id) {
        try {
          const branchWarehouses = (await apiFetch<any[]>(
            `/branches/${poData.branch_id}/warehouses/active`
          )) || [];
          setWarehouses(branchWarehouses);
        } catch (error) {
          console.error("Failed to fetch warehouses:", error);
          setWarehouses([]);
        }
      }

      setFormData({
        branchId: String(poData.branch_id),
        supplierId: String(poData.supplier_id),
        poDate: poData.po_date,
        expectedDate: poData.expected_date || "",
        warehouseId: String(poData.warehouse_id),
        notes: poData.notes || "",
      });

      // Convert lines to the same format as create page
      const convertedLines = (poData.lines || []).map((line: PurchaseOrderLine) => {
        const product = productsData?.find((p: Product) => p.id === line.product_id);
        const taxRate = line.tax_code_id 
          ? (taxCodes?.find((t: any) => t.id === line.tax_code_id)?.rate || 0)
          : 0;
        
        // Calculate the inclusive price from the exclusive price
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

        return {
          id: line.id,
          productId: String(line.product_id),
          product,
          quantity,
          unitCostInclusive,
          discountAmount,
          taxCodeId: line.tax_code_id ? String(line.tax_code_id) : "none",
          taxRate,
          unitCostExclusive,
          exclusiveAmount,
          taxableAmount,
          taxAmount,
          inclusiveAmount,
        };
      });

      setLines(convertedLines.length > 0 ? convertedLines : [EMPTY_LINE()]);
    } catch (error) {
      console.error("Failed to fetch purchase order data:", error);
      toast.add({
        type: "error",
        description: "Failed to fetch purchase order data",
      });
      router.push("/admin/purchase-orders");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch tax codes separately to avoid circular dependency
  const [taxCodes, setTaxCodes] = useState<any[]>([]);
  
  useEffect(() => {
    const fetchTaxCodes = async () => {
      try {
        const data = await apiFetch<any[]>("/tax-codes");
        setTaxCodes(data || []);
      } catch (error) {
        console.error("Failed to fetch tax codes:", error);
      }
    };
    fetchTaxCodes();
  }, []);

  // Fetch warehouses when branch changes
  useEffect(() => {
    const fetchWarehousesByBranch = async () => {
      if (!formData.branchId) {
        setWarehouses([]);
        return;
      }

      setIsLoadingWarehouses(true);
      setFormData((prev) => ({ ...prev, warehouseId: "" }));

      try {
        const branchId = Number(formData.branchId);
        const branchWarehouses = (await apiFetch<any[]>(
          `/branches/${branchId}/warehouses/active`
        )) || [];
        setWarehouses(branchWarehouses);
      } catch (error) {
        console.error("Failed to fetch warehouses:", error);
        setWarehouses([]);
        toast.add({
          type: "error",
          description: "Failed to load warehouses for the selected branch.",
        });
      } finally {
        setIsLoadingWarehouses(false);
      }
    };

    fetchWarehousesByBranch();
  }, [formData.branchId]);

  useEffect(() => {
    if (poId) {
      fetchData();
    }
  }, [poId]);

  const supplierOptions = useMemo(
    () =>
      suppliers
        .filter((s) => s.status === "ACTIVE")
        .map((s) => ({
          ...s,
          name: s.supplier_name,
          code: s.supplier_code,
        })),
    [suppliers]
  );

  const branchOptions = useMemo(() => branches, [branches]);

  const warehouseOptions = useMemo(() => {
    return warehouses.filter((w) =>
      formData.branchId
        ? Number(w.branch_id) === Number(formData.branchId)
        : false
    );
  }, [warehouses, formData.branchId]);

  const productOptions = useMemo(
    () =>
      products
        .filter((p) => p.is_active !== false)
        .map((p) => ({
          ...p,
          code: p.sku,
        })),
    [products]
  );

  const calculateLineTotals = useCallback(
    (line: LineItem): LineItem => {
      const quantity = Number(line.quantity) || 0;
      const unitCostInclusive = Number(line.unitCostInclusive) || 0;
      const discountAmount = Number(line.discountAmount) || 0;
      const taxRate = Number(line.taxRate) || 0;

      const unitCostExclusive =
        taxRate > 0
          ? unitCostInclusive / (1 + taxRate / 100)
          : unitCostInclusive;

      const exclusiveAmount = quantity * unitCostExclusive;
      const taxableAmount = exclusiveAmount - discountAmount;
      const taxAmount = taxableAmount * (taxRate / 100);
      const inclusiveAmount = taxableAmount + taxAmount;

      return {
        ...line,
        unitCostExclusive,
        exclusiveAmount,
        taxableAmount,
        taxAmount,
        inclusiveAmount,
      };
    },
    []
  );

  const handleAddLine = () => {
    setLines((prev) => [...prev, EMPTY_LINE()]);
  };

  const handleRemoveLine = (index: number) => {
    if (lines.length === 1) {
      toast.add({
        type: "error",
        description: "You must have at least one line item.",
      });
      return;
    }
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleProductSelect = (index: number, productId: string) => {
    const product = products.find((p) => String(p.id) === productId);

    const unitCostInclusive = product?.purchase_price
      ? Number(product.purchase_price)
      : 0;

    const taxCodeId = product?.tax_code_id
      ? String(product.tax_code_id)
      : "none";

    const taxRate = product?.tax_code?.rate
      ? Number(product.tax_code.rate)
      : 0;

    const updatedLine: LineItem = {
      ...lines[index],
      productId,
      product,
      unitCostInclusive,
      taxCodeId,
      taxRate,
    };

    const calculatedLine = calculateLineTotals(updatedLine);
    setLines((prev) => {
      const next = [...prev];
      next[index] = calculatedLine;
      return next;
    });
  };

  const handleLineChange = (
    index: number,
    field: "quantity" | "unitCostInclusive" | "discountAmount",
    value: number
  ) => {
    const updatedLine = { ...lines[index], [field]: value };
    const calculatedLine = calculateLineTotals(updatedLine);
    setLines((prev) => {
      const next = [...prev];
      next[index] = calculatedLine;
      return next;
    });
  };

  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => {
        acc.exclusiveTotal += line.exclusiveAmount;
        acc.discountTotal += Number(line.discountAmount) || 0;
        acc.taxTotal += line.taxAmount;
        acc.inclusiveTotal += line.inclusiveAmount;
        return acc;
      },
      { exclusiveTotal: 0, discountTotal: 0, taxTotal: 0, inclusiveTotal: 0 }
    );
  }, [lines]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      // Update header
      await apiFetch(`/purchase-orders/${poId}`, {
        method: "PATCH",
        body: JSON.stringify({
          branchId: Number(formData.branchId),
          supplierId: Number(formData.supplierId),
          poDate: formData.poDate,
          expectedDate: formData.expectedDate || null,
          warehouseId: Number(formData.warehouseId),
          notes: formData.notes || null,
        }),
      });

      // Update lines
      const linePayload = lines
        .filter((line) => line.productId && line.quantity > 0)
        .map((line) => ({
          productId: Number(line.productId),
          quantity: line.quantity,
          unitCost: line.unitCostExclusive,
          discountAmount: line.discountAmount,
          taxCodeId: line.taxCodeId !== "none" ? Number(line.taxCodeId) : null,
        }));

      await apiFetch(`/purchase-orders/${poId}/lines`, {
        method: "PUT",
        body: JSON.stringify({ lines: linePayload }),
      });

      toast.add({
        type: "success",
        description: "Purchase order updated successfully.",
      });

      router.push(`/admin/purchase-orders/${poId}`);
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to update purchase order.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount || 0);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-96" />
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

  if (po.status !== "DRAFT") {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-muted-foreground">
          This purchase order has been {po.status.toLowerCase()} and cannot be edited.
        </p>
        <Button onClick={() => router.push(`/admin/purchase-orders/${poId}`)} className="mt-4">
          View Purchase Order
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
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
            <BreadcrumbLink href={`/admin/purchase-orders/${poId}`}>
              {po.po_number}
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>Edit</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => router.push(`/admin/purchase-orders/${poId}`)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit Purchase Order</h1>
          <p className="text-sm text-muted-foreground">
            Update the details for {po.po_number}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Header Information */}
        <Card>
          <CardHeader>
            <CardTitle>Purchase Order Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>PO Number</Label>
                <div className="text-sm text-muted-foreground py-2 px-3 border rounded-md bg-muted">
                  {po.po_number} (Cannot be changed)
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="poDate">PO Date *</Label>
                <Input
                  id="poDate"
                  type="date"
                  value={formData.poDate}
                  onChange={(e) =>
                    setFormData({ ...formData, poDate: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expectedDate">Expected Date</Label>
                <Input
                  id="expectedDate"
                  type="date"
                  value={formData.expectedDate}
                  onChange={(e) =>
                    setFormData({ ...formData, expectedDate: e.target.value })
                  }
                  min={formData.poDate}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Supplier & Location */}
        <Card>
          <CardHeader>
            <CardTitle>Supplier & Location</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SearchableSelect
                label="Branch"
                value={formData.branchId}
                onValueChange={(value) => {
                  setFormData({
                    ...formData,
                    branchId: value,
                    warehouseId: "",
                  });
                }}
                options={branchOptions}
                placeholder="Select branch"
                searchPlaceholder="Search branches..."
                displayField="name"
                required
              />

              <SearchableSelect
                label="Supplier"
                value={formData.supplierId}
                onValueChange={(value) =>
                  setFormData({ ...formData, supplierId: value })
                }
                options={supplierOptions}
                placeholder="Select supplier"
                searchPlaceholder="Search suppliers..."
                displayField="name"
                required
              />

              <SearchableSelect
                label="Warehouse"
                value={formData.warehouseId}
                onValueChange={(value) =>
                  setFormData({ ...formData, warehouseId: value })
                }
                options={warehouseOptions}
                placeholder={
                  !formData.branchId
                    ? "Select a branch first"
                    : isLoadingWarehouses
                    ? "Loading warehouses..."
                    : warehouseOptions.length === 0
                    ? "No warehouses available"
                    : "Select warehouse"
                }
                searchPlaceholder="Search warehouses..."
                displayField="name"
                required
                disabled={!formData.branchId || isLoadingWarehouses}
              />

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Additional notes..."
                  rows={3}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Line Items */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Line Items</CardTitle>
              <Button type="button" variant="outline" size="sm" onClick={handleAddLine}>
                <Plus className="h-4 w-4 mr-1" />
                Add Line
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {lines.map((line, index) => (
                <div key={line.id} className="p-4 border rounded-lg space-y-4 relative">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                    <div className="md:col-span-2">
                      <SearchableSelect
                        label="Product"
                        value={line.productId}
                        onValueChange={(value) => handleProductSelect(index, value)}
                        options={productOptions}
                        placeholder="Search product..."
                        searchPlaceholder="Search by name or SKU..."
                        displayField="name"
                        required
                      />
                    </div>

                    <div>
                      <Label>Quantity</Label>
                      <Input
                        type="number"
                        value={line.quantity}
                        onChange={(e) =>
                          handleLineChange(index, "quantity", Number(e.target.value))
                        }
                        min="1"
                        step="1"
                        className="mt-2"
                        disabled={!line.productId}
                      />
                    </div>

                    <div>
                      <Label>Unit Cost (Incl. Tax)</Label>
                      <Input
                        type="number"
                        value={line.unitCostInclusive}
                        onChange={(e) =>
                          handleLineChange(index, "unitCostInclusive", Number(e.target.value))
                        }
                        min="0"
                        step="0.01"
                        className="mt-2"
                        disabled={!line.productId}
                      />
                      <p className="mt-1 text-xs text-muted-foreground">
                        From the product&apos;s price — editable per order.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <Label>Discount</Label>
                      <Input
                        type="number"
                        value={line.discountAmount}
                        onChange={(e) =>
                          handleLineChange(index, "discountAmount", Number(e.target.value))
                        }
                        min="0"
                        step="0.01"
                        className="mt-2"
                        disabled={!line.productId}
                      />
                    </div>

                    <div className="flex items-end pb-1">
                      <div>
                        <Label className="block mb-2">Tax Code</Label>
                        {line.product?.tax_code ? (
                          <Badge variant="outline" className="font-mono">
                            {line.product.tax_code.code} ·{" "}
                            {Number(line.product.tax_code.rate)}%
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">
                            {line.productId ? "No tax" : "—"}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Breakdown */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-2 border-t">
                    <div className="text-center p-3 bg-muted/30 rounded-lg">
                      <p className="text-xs text-muted-foreground">Exclusive Amount</p>
                      <p className="text-sm font-semibold">{formatCurrency(line.exclusiveAmount)}</p>
                    </div>
                    <div className="text-center p-3 bg-muted/30 rounded-lg">
                      <p className="text-xs text-muted-foreground">Discount</p>
                      <p className="text-sm font-semibold text-red-600">
                        -{formatCurrency(line.discountAmount)}
                      </p>
                    </div>
                    <div className="text-center p-3 bg-muted/30 rounded-lg">
                      <p className="text-xs text-muted-foreground">Tax Amount</p>
                      <p className="text-sm font-semibold">{formatCurrency(line.taxAmount)}</p>
                    </div>
                    <div className="text-center p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/30">
                      <p className="text-xs text-muted-foreground">Inclusive Amount</p>
                      <p className="text-sm font-bold text-emerald-600">
                        {formatCurrency(line.inclusiveAmount)}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 h-8 w-8 text-red-500 hover:text-red-700"
                    onClick={() => handleRemoveLine(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}

              {lines.length === 0 && (
                <div className="text-center py-8 text-muted-foreground border rounded-lg">
                  No line items added yet. Click "Add Line" to add products.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Order Summary */}
        {lines.some((l) => l.productId) && (
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">Exclusive Total</p>
                  <p className="text-xl font-bold">{formatCurrency(totals.exclusiveTotal)}</p>
                </div>
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">Discount Total</p>
                  <p className="text-xl font-bold text-red-600">
                    -{formatCurrency(totals.discountTotal)}
                  </p>
                </div>
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">Tax Total</p>
                  <p className="text-xl font-bold">{formatCurrency(totals.taxTotal)}</p>
                </div>
                <div className="text-center p-4 bg-emerald-500/10 rounded-lg border-2 border-emerald-500/30">
                  <p className="text-sm text-muted-foreground">Grand Total (Incl. Tax)</p>
                  <p className="text-2xl font-bold text-emerald-600">
                    {formatCurrency(totals.inclusiveTotal)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(`/admin/purchase-orders/${poId}`)}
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
    </div>
  );
}