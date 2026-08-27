"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  ArrowLeft,
  Loader2,
  Plus,
  Trash2,
  ChevronsUpDown,
  Check,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  purchase_price: string | number; // tax-inclusive, per unit
  selling_price: string | number;
  unit_of_measure: string;
  is_active: boolean;
}

interface LineItem {
  id: string;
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
        <PopoverTrigger>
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

export default function CreatePurchaseOrderPage() {
  const router = useRouter();

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingWarehouses, setIsLoadingWarehouses] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingPO, setIsGeneratingPO] = useState(false);

  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [formData, setFormData] = useState({
    poNumber: "",
    poDate: new Date().toISOString().split("T")[0],
    branchId: "",
    supplierId: "",
    warehouseId: "",
    expectedDate: "",
    notes: "",
  });

  const [lines, setLines] = useState<LineItem[]>([EMPTY_LINE()]);

  /**
   * -----------------------------------------------------------
   * Auto-generate the next sequential PO number
   * -----------------------------------------------------------
   */
  const generatePONumber = useCallback(async () => {
    setIsGeneratingPO(true);

    try {
      const existingPOs =
        (await apiFetch<any[]>("/purchase-orders")) || [];

      let highestNumber = 0;

      const prefix = "PO-";
      const year = new Date().getFullYear();
      const yearPrefix = `${prefix}${year}-`;

      existingPOs.forEach((po) => {
        if (
          po.po_number &&
          po.po_number.startsWith(yearPrefix)
        ) {
          const numStr = po.po_number.replace(yearPrefix, "");
          const num = parseInt(numStr, 10);

          if (!isNaN(num) && num > highestNumber) {
            highestNumber = num;
          }
        }
      });

      const nextNumber = highestNumber + 1;
      const paddedNumber = String(nextNumber).padStart(4, "0");

      const newPONumber = `${yearPrefix}${paddedNumber}`;

      setFormData((prev) => ({
        ...prev,
        poNumber: newPONumber,
      }));
    } catch (error) {
      console.error("Failed to generate PO number:", error);

      const timestamp = Date.now()
        .toString()
        .slice(-6);

      setFormData((prev) => ({
        ...prev,
        poNumber: `PO-${new Date().getFullYear()}-${timestamp}`,
      }));
    } finally {
      setIsGeneratingPO(false);
    }
  }, []);

  /**
   * -----------------------------------------------------------
   * Initial page data
   * -----------------------------------------------------------
   *
   * IMPORTANT:
   * Warehouses are intentionally NOT fetched here.
   *
   * They are fetched separately when the user selects a branch.
   */
  const fetchData = async () => {
    try {
      setIsLoading(true);

      const companyId = getCompanyId();

      if (!companyId) {
        toast.add({
          type: "error",
          description:
            "Could not find company information. Please log in again.",
        });

        router.push("/admin/purchase-orders");
        return;
      }

      const [
        suppliersData,
        branchesData,
        productsData,
      ] = await Promise.all([
        apiFetch<any[]>("/suppliers"),
        apiFetch<any[]>(
          `/companies/${companyId}/branches?is_active=true`
        ),
        apiFetch<Product[]>("/products?isActive=true"),
      ]);

      setSuppliers(suppliersData || []);
      setBranches(branchesData || []);
      setProducts(productsData || []);

      // Generate PO number independently of warehouse loading
      await generatePONumber();
    } catch (error) {
      console.error("Failed to fetch data:", error);

      toast.add({
        type: "error",
        description: "Failed to load form data",
      });
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * -----------------------------------------------------------
   * Initial data loading
   * -----------------------------------------------------------
   */
  useEffect(() => {
    fetchData();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * -----------------------------------------------------------
   * Fetch warehouses ONLY after a branch has been selected
   * -----------------------------------------------------------
   */
  useEffect(() => {
    const fetchWarehousesByBranch = async () => {
      // No branch selected
      if (!formData.branchId) {
        setWarehouses([]);
        setIsLoadingWarehouses(false);
        return;
      }

      setIsLoadingWarehouses(true);

      // Clear previous branch's warehouse selection
      setFormData((prev) => ({
        ...prev,
        warehouseId: "",
      }));

      // Clear previous branch's warehouses immediately
      setWarehouses([]);

      try {
        const branchId = Number(formData.branchId);

        const branch = branches.find(
          (b) => Number(b.id) === branchId
        );

        const branchWarehouses =
          (await apiFetch<any[]>(
            `/branches/${branchId}/warehouses/active`
          )) || [];

        const warehousesWithBranch =
          branchWarehouses.map((warehouse) => ({
            ...warehouse,
            branch_name: branch?.name || "",
          }));

        setWarehouses(warehousesWithBranch);
      } catch (error) {
        console.error(
          `Failed to fetch warehouses for branch ${formData.branchId}:`,
          error
        );

        setWarehouses([]);

        toast.add({
          type: "error",
          description:
            "Failed to load warehouses for the selected branch.",
        });
      } finally {
        setIsLoadingWarehouses(false);
      }
    };

    fetchWarehousesByBranch();
  }, [formData.branchId, branches]);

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

  const branchOptions = useMemo(
    () => branches,
    [branches]
  );

  /**
   * Warehouses are already filtered by branch from the API.
   *
   * The additional filter is kept as a safety measure in case
   * the backend returns an unexpected warehouse.
   */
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

  /**
   * -----------------------------------------------------------
   * Line total calculation
   * -----------------------------------------------------------
   *
   * The user edits unitCostInclusive (tax-inclusive per-unit
   * price, defaulted from products.purchase_price). Everything
   * else is derived from that, in this order:
   *
   *   unitCostExclusive = unitCostInclusive / (1 + taxRate/100)
   *   exclusiveAmount    = quantity * unitCostExclusive
   *   taxableAmount       = exclusiveAmount - discountAmount
   *   taxAmount           = taxableAmount * (taxRate / 100)
   *   inclusiveAmount     = taxableAmount + taxAmount
   *
   * unitCostExclusive (not unitCostInclusive) is what gets sent
   * to the backend as "unitCost" — purchase_order_lines.unit_cost
   * is a pre-tax figure, and createPurchaseOrder() computes
   * exclusiveAmount = quantity * unitCost server-side. Sending
   * the inclusive figure there would double-apply tax.
   */
  const calculateLineTotals = useCallback(
    (line: LineItem): LineItem => {
      const quantity = Number(line.quantity) || 0;
      const unitCostInclusive =
        Number(line.unitCostInclusive) || 0;
      const discountAmount =
        Number(line.discountAmount) || 0;
      const taxRate = Number(line.taxRate) || 0;

      const unitCostExclusive =
        taxRate > 0
          ? unitCostInclusive / (1 + taxRate / 100)
          : unitCostInclusive;

      const exclusiveAmount =
        quantity * unitCostExclusive;

      const taxableAmount =
        exclusiveAmount - discountAmount;

      const taxAmount =
        taxableAmount * (taxRate / 100);

      const inclusiveAmount =
        taxableAmount + taxAmount;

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
    setLines((prev) => [
      ...prev,
      EMPTY_LINE(),
    ]);
  };

  const handleRemoveLine = (index: number) => {
    if (lines.length === 1) {
      toast.add({
        type: "error",
        description:
          "You must have at least one line item.",
      });

      return;
    }

    setLines((prev) =>
      prev.filter((_, i) => i !== index)
    );
  };

  /**
   * Selecting a product fills in its inclusive unit cost and
   * locks in its tax code. unitCostInclusive stays editable
   * afterward; taxCodeId does not.
   */
  const handleProductSelect = (
    index: number,
    productId: string
  ) => {
    const product = products.find(
      (p) => String(p.id) === productId
    );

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

    const calculatedLine =
      calculateLineTotals(updatedLine);

    setLines((prev) => {
      const next = [...prev];
      next[index] = calculatedLine;
      return next;
    });
  };

  const handleLineChange = (
    index: number,
    field:
      | "quantity"
      | "unitCostInclusive"
      | "discountAmount",
    value: number
  ) => {
    const updatedLine = {
      ...lines[index],
      [field]: value,
    };

    const calculatedLine =
      calculateLineTotals(updatedLine);

    setLines((prev) => {
      const next = [...prev];
      next[index] = calculatedLine;
      return next;
    });
  };

  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => {
        acc.exclusiveTotal +=
          line.exclusiveAmount;

        acc.discountTotal +=
          Number(line.discountAmount) || 0;

        acc.taxTotal += line.taxAmount;

        acc.inclusiveTotal +=
          line.inclusiveAmount;

        return acc;
      },
      {
        exclusiveTotal: 0,
        discountTotal: 0,
        taxTotal: 0,
        inclusiveTotal: 0,
      }
    );
  }, [lines]);

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (!formData.poNumber) {
      toast.add({
        type: "error",
        description:
          "PO number could not be generated. Try regenerating it.",
      });

      return;
    }

    setIsSaving(true);

    try {
      const validLines = lines
        .filter(
          (line) =>
            line.productId &&
            line.quantity > 0
        )
        .map((line) => ({
          productId: Number(line.productId),
          quantity: line.quantity,

          // unitCostExclusive, NOT unitCostInclusive
          unitCost: line.unitCostInclusive,

          discountAmount:
            line.discountAmount,

          taxCodeId:
            line.taxCodeId !== "none"
              ? Number(line.taxCodeId)
              : null,
        }));

      if (validLines.length === 0) {
        toast.add({
          type: "error",
          description:
            "Please add at least one valid line item.",
        });

        setIsSaving(false);
        return;
      }

      const payload = {
        branchId: Number(formData.branchId),
        supplierId: Number(formData.supplierId),
        poNumber: formData.poNumber,
        poDate: formData.poDate,
        expectedDate:
          formData.expectedDate || null,
        warehouseId:
          Number(formData.warehouseId),
        notes: formData.notes || null,
        lines: validLines,
      };

      await apiFetch("/purchase-orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description:
          "Purchase order created successfully.",
      });

      router.push(
        "/admin/purchase-orders"
      );
    } catch (err: any) {
      toast.add({
        type: "error",
        description:
          err.message ||
          "Failed to create purchase order.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const formatCurrency = (
    amount: number
  ) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "KES",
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

  return (
    <div className="space-y-6 p-6">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/admin">
              Admin
            </BreadcrumbLink>
          </BreadcrumbItem>

          <BreadcrumbSeparator />

          <BreadcrumbItem>
            <BreadcrumbLink href="/admin/purchase-orders">
              Purchase Orders
            </BreadcrumbLink>
          </BreadcrumbItem>

          <BreadcrumbSeparator />

          <BreadcrumbItem>
            <BreadcrumbPage>
              Create
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() =>
            router.push(
              "/admin/purchase-orders"
            )
          }
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Create Purchase Order
          </h1>

          <p className="text-sm text-muted-foreground">
            Create a new purchase order for a
            supplier.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6"
      >
        {/* Header Information */}
        <Card>
          <CardHeader>
            <CardTitle>
              Purchase Order Details
            </CardTitle>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="poNumber">
                  PO Number
                </Label>

                <div className="relative">
                  <Input
                    id="poNumber"
                    value={formData.poNumber}
                    readOnly
                    placeholder="Auto-generating..."
                    className="pr-24 bg-muted"
                  />

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1 h-7 px-2"
                    onClick={
                      generatePONumber
                    }
                    disabled={
                      isGeneratingPO
                    }
                    title="Regenerate"
                  >
                    {isGeneratingPO ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground">
                  Assigned automatically,
                  sequential per year.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="poDate">
                  PO Date *
                </Label>

                <Input
                  id="poDate"
                  type="date"
                  value={formData.poDate}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      poDate: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="expectedDate">
                  Expected Date
                </Label>

                <Input
                  id="expectedDate"
                  type="date"
                  value={
                    formData.expectedDate
                  }
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      expectedDate:
                        e.target.value,
                    })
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
            <CardTitle>
              Supplier & Location
            </CardTitle>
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
                  setFormData({
                    ...formData,
                    supplierId: value,
                  })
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
                  setFormData({
                    ...formData,
                    warehouseId: value,
                  })
                }
                options={warehouseOptions}
                placeholder={
                  !formData.branchId
                    ? "Select a branch first"
                    : isLoadingWarehouses
                    ? "Loading warehouses..."
                    : warehouseOptions.length ===
                      0
                    ? "No warehouses available"
                    : "Select warehouse"
                }
                searchPlaceholder="Search warehouses..."
                displayField="name"
                required
                disabled={
                  !formData.branchId ||
                  isLoadingWarehouses
                }
              />

              <div className="space-y-2">
                <Label htmlFor="notes">
                  Notes
                </Label>

                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      notes: e.target.value,
                    })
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
              <CardTitle>
                Line Items
              </CardTitle>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddLine}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Line
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            <div className="space-y-4">
              {lines.map(
                (line, index) => (
                  <div
                    key={line.id}
                    className="p-4 border rounded-lg space-y-4 relative"
                  >
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                      <div className="md:col-span-2">
                        <SearchableSelect
                          label="Product"
                          value={
                            line.productId
                          }
                          onValueChange={(
                            value
                          ) =>
                            handleProductSelect(
                              index,
                              value
                            )
                          }
                          options={
                            productOptions
                          }
                          placeholder="Search product..."
                          searchPlaceholder="Search by name or SKU..."
                          displayField="name"
                          required
                        />
                      </div>

                      <div>
                        <Label>
                          Quantity
                        </Label>

                        <Input
                          type="number"
                          value={
                            line.quantity
                          }
                          onChange={(e) =>
                            handleLineChange(
                              index,
                              "quantity",
                              Number(
                                e.target.value
                              )
                            )
                          }
                          min="1"
                          step="1"
                          className="mt-2"
                          disabled={
                            !line.productId
                          }
                        />
                      </div>

                      <div>
                        <Label>
                          Unit Cost (Incl. Tax)
                        </Label>

                        <Input
                          type="number"
                          value={
                            line.unitCostInclusive
                          }
                          onChange={(e) =>
                            handleLineChange(
                              index,
                              "unitCostInclusive",
                              Number(
                                e.target.value
                              )
                            )
                          }
                          min="0"
                          step="0.01"
                          className="mt-2"
                          disabled={
                            !line.productId
                          }
                        />

                        <p className="mt-1 text-xs text-muted-foreground">
                          From the product&apos;s
                          price — editable per
                          order.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <Label>
                          Discount
                        </Label>

                        <Input
                          type="number"
                          value={
                            line.discountAmount
                          }
                          onChange={(e) =>
                            handleLineChange(
                              index,
                              "discountAmount",
                              Number(
                                e.target.value
                              )
                            )
                          }
                          min="0"
                          step="0.01"
                          className="mt-2"
                          disabled={
                            !line.productId
                          }
                        />
                      </div>

                      <div className="flex items-end pb-1">
                        <div>
                          <Label className="block mb-2">
                            Tax Code
                          </Label>

                          {line.product?.tax_code ? (
                            <Badge
                              variant="outline"
                              className="font-mono"
                            >
                              {
                                line.product
                                  .tax_code
                                  .code
                              }{" "}
                              ·{" "}
                              {Number(
                                line.product
                                  .tax_code
                                  .rate
                              )}
                              %
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-muted-foreground"
                            >
                              {line.productId
                                ? "No tax"
                                : "—"}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Breakdown: exclusive → discount → tax → inclusive */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-2 border-t">
                      <div className="text-center p-3 bg-muted/30 rounded-lg">
                        <p className="text-xs text-muted-foreground">
                          Exclusive Amount
                        </p>

                        <p className="text-sm font-semibold">
                          {formatCurrency(
                            line.exclusiveAmount
                          )}
                        </p>
                      </div>

                      <div className="text-center p-3 bg-muted/30 rounded-lg">
                        <p className="text-xs text-muted-foreground">
                          Discount
                        </p>

                        <p className="text-sm font-semibold text-red-600">
                          -
                          {formatCurrency(
                            line.discountAmount
                          )}
                        </p>
                      </div>

                      <div className="text-center p-3 bg-muted/30 rounded-lg">
                        <p className="text-xs text-muted-foreground">
                          Tax Amount
                        </p>

                        <p className="text-sm font-semibold">
                          {formatCurrency(
                            line.taxAmount
                          )}
                        </p>
                      </div>

                      <div className="text-center p-3 bg-emerald-500/10 rounded-lg border border-emerald-500/30">
                        <p className="text-xs text-muted-foreground">
                          Inclusive Amount
                        </p>

                        <p className="text-sm font-bold text-emerald-600">
                          {formatCurrency(
                            line.inclusiveAmount
                          )}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 h-8 w-8 text-red-500 hover:text-red-700"
                      onClick={() =>
                        handleRemoveLine(
                          index
                        )
                      }
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )
              )}

              {lines.length === 0 && (
                <div className="text-center py-8 text-muted-foreground border rounded-lg">
                  No line items added yet.
                  Click "Add Line" to add
                  products.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Order Summary */}
        {lines.some(
          (l) => l.productId
        ) && (
          <Card>
            <CardHeader>
              <CardTitle>
                Order Summary
              </CardTitle>
            </CardHeader>

            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Exclusive Total
                  </p>

                  <p className="text-xl font-bold">
                    {formatCurrency(
                      totals.exclusiveTotal
                    )}
                  </p>
                </div>

                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Discount Total
                  </p>

                  <p className="text-xl font-bold text-red-600">
                    -
                    {formatCurrency(
                      totals.discountTotal
                    )}
                  </p>
                </div>

                <div className="text-center p-4 bg-muted/30 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Tax Total
                  </p>

                  <p className="text-xl font-bold">
                    {formatCurrency(
                      totals.taxTotal
                    )}
                  </p>
                </div>

                <div className="text-center p-4 bg-emerald-500/10 rounded-lg border-2 border-emerald-500/30">
                  <p className="text-sm text-muted-foreground">
                    Grand Total (Incl. Tax)
                  </p>

                  <p className="text-2xl font-bold text-emerald-600">
                    {formatCurrency(
                      totals.inclusiveTotal
                    )}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <div className="flex gap-2 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              router.push(
                "/admin/purchase-orders"
              )
            }
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              "Create Purchase Order"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}