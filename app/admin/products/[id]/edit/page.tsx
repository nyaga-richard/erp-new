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
import type { Product } from "../../columns";

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [taxCodes, setTaxCodes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    categoryId: "none",
    taxCodeId: "none",
    unitOfMeasure: "UNIT",
    barcode: "",
    isInventoryItem: true,
    purchasePrice: "0",
    sellingPrice: "0",
    inventoryAccountId: "none",
    cogsAccountId: "none",
    salesAccountId: "none",
  });

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [productData, categoriesData, accountsData, taxCodesData] = await Promise.all([
        apiFetch<Product>(`/products/${productId}`),
        apiFetch<any[]>("/product-categories"),
        apiFetch<any[]>("/chart-of-accounts"),
        apiFetch<any[]>("/tax-codes"),
      ]);

      setProduct(productData);
      setCategories(categoriesData);
      setAccounts(accountsData);
      setTaxCodes(taxCodesData);

      setFormData({
        name: productData.name,
        categoryId: productData.category_id ? String(productData.category_id) : "none",
        taxCodeId: productData.tax_code_id ? String(productData.tax_code_id) : "none",
        unitOfMeasure: productData.unit_of_measure || "UNIT",
        barcode: productData.barcode || "",
        isInventoryItem: productData.is_inventory_item,
        purchasePrice: String(productData.purchase_price || 0),
        sellingPrice: String(productData.selling_price || 0),
        inventoryAccountId: productData.inventory_account_id
          ? String(productData.inventory_account_id)
          : "none",
        cogsAccountId: productData.cogs_account_id
          ? String(productData.cogs_account_id)
          : "none",
        salesAccountId: productData.sales_account_id
          ? String(productData.sales_account_id)
          : "none",
      });
    } catch (error) {
      toast.add({
        type: "error",
        description: "Failed to fetch product data",
      });
      router.push("/admin/products");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (productId) {
      fetchData();
    }
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const payload = {
        name: formData.name,
        categoryId: formData.categoryId !== "none" ? Number(formData.categoryId) : null,
        taxCodeId: formData.taxCodeId !== "none" ? Number(formData.taxCodeId) : null,
        unitOfMeasure: formData.unitOfMeasure,
        barcode: formData.barcode || null,
        isInventoryItem: formData.isInventoryItem,
        purchasePrice: Number(formData.purchasePrice),
        sellingPrice: Number(formData.sellingPrice),
        inventoryAccountId:
          formData.inventoryAccountId !== "none" ? Number(formData.inventoryAccountId) : null,
        cogsAccountId:
          formData.cogsAccountId !== "none" ? Number(formData.cogsAccountId) : null,
        salesAccountId:
          formData.salesAccountId !== "none" ? Number(formData.salesAccountId) : null,
      };

      await apiFetch(`/products/${productId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description: "Product updated successfully.",
      });

      router.push(`/admin/products/${productId}`);
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to update product.",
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

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-muted-foreground">Product not found</p>
        <Button onClick={() => router.push("/admin/products")} className="mt-4">
          Return to Products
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
            <BreadcrumbLink href="/admin/products">Products</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink href={`/admin/products/${productId}`}>
              {product.name}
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
          onClick={() => router.push(`/admin/products/${productId}`)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Edit Product</h1>
          <p className="text-sm text-muted-foreground">
            Update the details for {product.name}
          </p>
        </div>
      </div>

      {/* Edit Form */}
      <Card>
        <CardHeader>
          <CardTitle>Product Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
            {/* SKU - Read Only */}
            <div className="space-y-2">
              <Label>SKU</Label>
              <div className="text-sm text-muted-foreground py-2 px-3 border rounded-md bg-muted">
                {product.sku} (Cannot be changed)
              </div>
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Product Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter product name"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Category */}
              <div className="space-y-2">
                <Label htmlFor="categoryId">Category</Label>
                <Select
                  value={formData.categoryId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, categoryId: value ?? "none" })
                  }
                >
                  <SelectTrigger id="categoryId">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">No Category</SelectItem>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={String(category.id)}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              {/* Tax Code */}
              <div className="space-y-2">
                <Label htmlFor="taxCodeId">Tax Code</Label>
                <Select
                  value={formData.taxCodeId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, taxCodeId: value ?? "none" })
                  }
                >
                  <SelectTrigger id="taxCodeId">
                    <SelectValue placeholder="Select tax code" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">No Tax Code</SelectItem>
                      {taxCodes.map((taxCode) => (
                        <SelectItem key={taxCode.id} value={String(taxCode.id)}>
                          {taxCode.code} - {taxCode.name} ({taxCode.rate}%)
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Unit of Measure */}
              <div className="space-y-2">
                <Label htmlFor="unitOfMeasure">Unit of Measure</Label>
                <Select
                  value={formData.unitOfMeasure}
                  onValueChange={(value) =>
                    setFormData({ ...formData, unitOfMeasure: value ?? "UNIT" })
                  }
                >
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
              </div>

              {/* Barcode */}
              <div className="space-y-2">
                <Label htmlFor="barcode">Barcode</Label>
                <Input
                  id="barcode"
                  value={formData.barcode}
                  onChange={(e) =>
                    setFormData({ ...formData, barcode: e.target.value })
                  }
                  placeholder="Enter barcode"
                />
              </div>
            </div>

            {/* Prices */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="purchasePrice">Purchase Price</Label>
                <Input
                  id="purchasePrice"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.purchasePrice}
                  onChange={(e) =>
                    setFormData({ ...formData, purchasePrice: e.target.value })
                  }
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sellingPrice">Selling Price</Label>
                <Input
                  id="sellingPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.sellingPrice}
                  onChange={(e) =>
                    setFormData({ ...formData, sellingPrice: e.target.value })
                  }
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Inventory Type */}
            <div className="flex items-center space-x-2">
              <Switch
                id="isInventoryItem"
                checked={formData.isInventoryItem}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, isInventoryItem: checked })
                }
              />
              <Label htmlFor="isInventoryItem">Inventory Item</Label>
            </div>

            {/* Accounting Accounts */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="inventoryAccountId">Inventory Account</Label>
                <Select
                  value={formData.inventoryAccountId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, inventoryAccountId: value ?? "none" })
                  }
                >
                  <SelectTrigger id="inventoryAccountId">
                    <SelectValue placeholder="Select account" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">None</SelectItem>
                      {accounts
                        .filter((a) => a.account_type === "ASSET")
                        .map((account) => (
                          <SelectItem key={account.id} value={String(account.id)}>
                            {account.account_name} ({account.account_code})
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cogsAccountId">COGS Account</Label>
                <Select
                  value={formData.cogsAccountId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, cogsAccountId: value ?? "none" })
                  }
                >
                  <SelectTrigger id="cogsAccountId">
                    <SelectValue placeholder="Select account" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">None</SelectItem>
                      {accounts
                        .filter((a) => a.account_type === "EXPENSE")
                        .map((account) => (
                          <SelectItem key={account.id} value={String(account.id)}>
                            {account.account_name} ({account.account_code})
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="salesAccountId">Sales Account</Label>
                <Select
                  value={formData.salesAccountId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, salesAccountId: value ?? "none" })
                  }
                >
                  <SelectTrigger id="salesAccountId">
                    <SelectValue placeholder="Select account" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">None</SelectItem>
                      {accounts
                        .filter((a) => a.account_type === "REVENUE")
                        .map((account) => (
                          <SelectItem key={account.id} value={String(account.id)}>
                            {account.account_name} ({account.account_code})
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(`/admin/products/${productId}`)}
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