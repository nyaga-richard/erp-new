"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  Package,
  CheckCircle2,
  Loader2,
  Plus,
  XCircle,
  PackageOpen,
  ShoppingBag,
} from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getColumns, type Product } from "./columns";
import { DataTable } from "../../../components/data-table";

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

import { Field, FieldGroup, FieldLabel, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [inventoryFilter, setInventoryFilter] = useState<string>("all");

  const [toggleActiveProduct, setToggleActiveProduct] = useState<Product | null>(
    null
  );
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [taxCodes, setTaxCodes] = useState<any[]>([]);

  const router = useRouter();

  const fetchProducts = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<Product[]>("/products");
      console.log("Fetched products:", fetched);
      setProducts(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch products",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const fetched = await apiFetch<any[]>("/product-categories");
      setCategories(fetched);
    } catch (error) {
      console.error("Failed to fetch categories:", error);
    }
  };

  const fetchAccounts = async () => {
    try {
      const fetched = await apiFetch<any[]>("/chart-of-accounts");
      setAccounts(fetched);
    } catch (error) {
      console.error("Failed to fetch accounts:", error);
    }
  };

  const fetchTaxCodes = async () => {
    try {
      const fetched = await apiFetch<any[]>("/tax-codes");
      setTaxCodes(fetched);
    } catch (error) {
      console.error("Failed to fetch tax codes:", error);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
    fetchAccounts();
    fetchTaxCodes();
  }, []);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const safeString = (value: unknown): string =>
      String(value ?? "").toLowerCase();

    return products.filter((product) => {
      const matchesQuery =
        !query ||
        safeString(product.name).includes(query) ||
        safeString(product.sku).includes(query) ||
        safeString(product.barcode).includes(query);

      const isActive = product.is_active !== false;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && isActive) ||
        (statusFilter === "inactive" && !isActive);

      const matchesInventory =
        inventoryFilter === "all" ||
        (inventoryFilter === "inventory" && product.is_inventory_item) ||
        (inventoryFilter === "non-inventory" && !product.is_inventory_item);

      return matchesQuery && matchesStatus && matchesInventory;
    });
  }, [products, searchQuery, statusFilter, inventoryFilter]);

  const isFiltered =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    inventoryFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setInventoryFilter("all");
  };

  const stats = useMemo(() => {
    const active = products.filter((p) => p.is_active !== false).length;
    const inventory = products.filter((p) => p.is_inventory_item).length;
    return {
      total: products.length,
      active,
      inactive: products.length - active,
      inventory,
    };
  }, [products]);

  const handleConfirmToggleActive = async () => {
    if (!toggleActiveProduct) return;
    const isCurrentlyActive = toggleActiveProduct.is_active !== false;
    const nextStatus = !isCurrentlyActive;

    setActionLoadingId(toggleActiveProduct.id);
    try {
      await apiFetch(`/products/${toggleActiveProduct.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextStatus }),
      });
      toast.add({
        type: "success",
        description: `${toggleActiveProduct.name} ${
          isCurrentlyActive ? "deactivated" : "activated"
        } successfully.`,
      });
      setToggleActiveProduct(null);
      await fetchProducts();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to change product status.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);

    setIsCreating(true);

    try {
      const payload = {
        sku: formData.get("sku"),
        name: formData.get("name"),
        categoryId: formData.get("categoryId") ? Number(formData.get("categoryId")) : null,
        taxCodeId: formData.get("taxCodeId") ? Number(formData.get("taxCodeId")) : null,
        unitOfMeasure: formData.get("unitOfMeasure") || "UNIT",
        barcode: formData.get("barcode") || null,
        isInventoryItem: formData.get("isInventoryItem") === "on",
        isActive: formData.get("isActive") === "on",
        purchasePrice: Number(formData.get("purchasePrice")) || 0,
        sellingPrice: Number(formData.get("sellingPrice")) || 0,
        inventoryAccountId: formData.get("inventoryAccountId") ? Number(formData.get("inventoryAccountId")) : null,
        cogsAccountId: formData.get("cogsAccountId") ? Number(formData.get("cogsAccountId")) : null,
        salesAccountId: formData.get("salesAccountId") ? Number(formData.get("salesAccountId")) : null,
      };

      await apiFetch("/products", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description: "Product created successfully.",
      });

      form.reset();
      setCreateOpen(false);
      await fetchProducts();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to create product.",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const columns = useMemo(
    () =>
      getColumns({
        actionLoadingId,
        onToggleStatus: (product) => setToggleActiveProduct(product),
        onView: (product) => router.push(`/admin/products/${product.id}`),
        onEdit: (product) => router.push(`/admin/products/${product.id}`),
      }),
    [actionLoadingId, router]
  );

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Products</h1>
            <p className="text-sm text-muted-foreground">
              Manage products, their details, pricing, and inventory status.
            </p>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger >
              <Button className="gap-2 shrink-0">
                <Plus className="h-4 w-4" />
                Add New Product
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Product</DialogTitle>
                <DialogDescription>
                  Add a new product to your inventory.
                </DialogDescription>
              </DialogHeader>
              <FieldSet>
                <form onSubmit={handleCreateProduct}>
                  <FieldGroup>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="sku">SKU *</FieldLabel>
                        <Input
                          id="sku"
                          name="sku"
                          autoComplete="off"
                          placeholder="PRD-001"
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="name">Product Name *</FieldLabel>
                        <Input
                          id="name"
                          name="name"
                          autoComplete="off"
                          placeholder="Wireless Mouse"
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="categoryId">Category</FieldLabel>
                        <Select name="categoryId" defaultValue="none">
                          <SelectTrigger id="categoryId">
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="none">No Category</SelectItem>
                              {categories.map((category) => (
                                <SelectItem
                                  key={category.id}
                                  value={String(category.id)}
                                >
                                  {category.name}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="taxCodeId">Tax Code</FieldLabel>
                        <Select name="taxCodeId" defaultValue="none">
                          <SelectTrigger id="taxCodeId">
                            <SelectValue placeholder="Select tax code" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="none">No Tax Code</SelectItem>
                              {taxCodes.map((taxCode) => (
                                <SelectItem
                                  key={taxCode.id}
                                  value={String(taxCode.id)}
                                >
                                  {taxCode.code} - {taxCode.name} ({taxCode.rate}%)
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="unitOfMeasure">Unit of Measure</FieldLabel>
                        <Select name="unitOfMeasure" defaultValue="UNIT">
                          <SelectTrigger id="unitOfMeasure">
                            <SelectValue placeholder="Select unit" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="UNIT">Unit</SelectItem>
                              <SelectItem value="KG">Kilogram</SelectItem>
                              <SelectItem value="G">Gram</SelectItem>
                              <SelectItem value="L">Liter</SelectItem>
                              <SelectItem value="ML">Milliliter</SelectItem>
                              <SelectItem value="M">Meter</SelectItem>
                              <SelectItem value="CM">Centimeter</SelectItem>
                              <SelectItem value="BOX">Box</SelectItem>
                              <SelectItem value="PACK">Pack</SelectItem>
                              <SelectItem value="SET">Set</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="barcode">Barcode</FieldLabel>
                        <Input
                          id="barcode"
                          name="barcode"
                          autoComplete="off"
                          placeholder="1234567890123"
                        />
                      </Field>
                      <div className="space-y-4">
                        <Field orientation="horizontal">
                          <Switch
                            id="isInventoryItem"
                            name="isInventoryItem"
                            defaultChecked
                          />
                          <FieldLabel htmlFor="isInventoryItem">
                            Inventory Item
                          </FieldLabel>
                        </Field>
                        <Field orientation="horizontal">
                          <Switch id="isActive" name="isActive" defaultChecked />
                          <FieldLabel htmlFor="isActive">Is Active</FieldLabel>
                        </Field>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="purchasePrice">Purchase Price</FieldLabel>
                        <Input
                          id="purchasePrice"
                          name="purchasePrice"
                          type="number"
                          step="0.01"
                          min="0"
                          defaultValue="0"
                          autoComplete="off"
                          placeholder="0.00"
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="sellingPrice">Selling Price</FieldLabel>
                        <Input
                          id="sellingPrice"
                          name="sellingPrice"
                          type="number"
                          step="0.01"
                          min="0"
                          defaultValue="0"
                          autoComplete="off"
                          placeholder="0.00"
                        />
                      </Field>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <Field>
                        <FieldLabel htmlFor="inventoryAccountId">
                          Inventory Account
                        </FieldLabel>
                        <Select name="inventoryAccountId" defaultValue="none">
                          <SelectTrigger id="inventoryAccountId">
                            <SelectValue placeholder="Select account" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="none">None</SelectItem>
                              {accounts
                                .filter((a) => a.account_type === "ASSET")
                                .map((account) => (
                                  <SelectItem
                                    key={account.id}
                                    value={String(account.id)}
                                  >
                                    {account.account_name} ({account.account_code})
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="cogsAccountId">
                          COGS Account
                        </FieldLabel>
                        <Select name="cogsAccountId" defaultValue="none">
                          <SelectTrigger id="cogsAccountId">
                            <SelectValue placeholder="Select account" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="none">None</SelectItem>
                              {accounts
                                .filter((a) => a.account_type === "EXPENSE")
                                .map((account) => (
                                  <SelectItem
                                    key={account.id}
                                    value={String(account.id)}
                                  >
                                    {account.account_name} ({account.account_code})
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="salesAccountId">
                          Sales Account
                        </FieldLabel>
                        <Select name="salesAccountId" defaultValue="none">
                          <SelectTrigger id="salesAccountId">
                            <SelectValue placeholder="Select account" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="none">None</SelectItem>
                              {accounts
                                .filter((a) => a.account_type === "REVENUE")
                                .map((account) => (
                                  <SelectItem
                                    key={account.id}
                                    value={String(account.id)}
                                  >
                                    {account.account_name} ({account.account_code})
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                    </div>

                    <Field orientation="horizontal" className="pt-4">
                      <Button
                        type="submit"
                        className="gap-2 px-5"
                        disabled={isCreating}
                      >
                        {isCreating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Creating Product...
                          </>
                        ) : (
                          "Create Product"
                        )}
                      </Button>
                    </Field>
                  </FieldGroup>
                </form>
              </FieldSet>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-primary/10 p-2">
                <Package className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.total}
                </p>
                <p className="text-xs text-muted-foreground">Total products</p>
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
                  {stats.active}
                </p>
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-zinc-500/10 p-2">
                <XCircle className="h-5 w-5 text-zinc-500" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.inactive}
                </p>
                <p className="text-xs text-muted-foreground">Inactive</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-blue-500/10 p-2">
                <ShoppingBag className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.inventory}
                </p>
                <p className="text-xs text-muted-foreground">Inventory items</p>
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
            data={filteredProducts}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by name, SKU, or barcode..."
            isFiltered={isFiltered}
            onResetFilters={resetFilters}
            filters={[
              {
                key: "status",
                placeholder: "Status",
                value: statusFilter,
                onValueChange: setStatusFilter,
                options: [
                  { label: "All statuses", value: "all" },
                  { label: "Active", value: "active" },
                  { label: "Inactive", value: "inactive" },
                ],
              },
              {
                key: "inventory",
                placeholder: "Type",
                value: inventoryFilter,
                onValueChange: setInventoryFilter,
                options: [
                  { label: "All types", value: "all" },
                  { label: "Inventory Items", value: "inventory" },
                  { label: "Non-Inventory", value: "non-inventory" },
                ],
              },
            ]}
          />
        )}
      </div>

      {/* Confirm status toggle */}
      <AlertDialog
        open={!!toggleActiveProduct}
        onOpenChange={(open) => !open && setToggleActiveProduct(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleActiveProduct?.is_active !== false
                ? "Deactivate"
                : "Activate"}{" "}
              {toggleActiveProduct?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleActiveProduct?.is_active !== false
                ? "This product will be hidden from selection until reactivated."
                : "This product will be available for selection immediately."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoadingId !== null}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmToggleActive}
              disabled={actionLoadingId !== null}
              className={
                toggleActiveProduct?.is_active !== false
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : toggleActiveProduct?.is_active !== false ? (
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