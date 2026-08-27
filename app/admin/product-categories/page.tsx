"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  FolderTree,
  CheckCircle2,
  Loader2,
  FolderPlus,
  XCircle,
  FolderOpen,
} from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getColumns, type ProductCategory } from "./columns";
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

export default function ProductCategoriesPage() {
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [parentFilter, setParentFilter] = useState<string>("all");

  const [toggleActiveCategory, setToggleActiveCategory] =
    useState<ProductCategory | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const router = useRouter();

  const fetchCategories = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<ProductCategory[]>("/product-categories");
      console.log("Fetched categories:", fetched);
      setCategories(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch product categories",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Get unique parent category IDs for filter
  const parentOptions = useMemo(() => {
    const parentIds = new Set<number | null>();
    categories.forEach((cat) => {
      parentIds.add(cat.parent_category_id);
    });
    return Array.from(parentIds)
      .filter((id): id is number => id !== null)
      .sort((a, b) => a - b);
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const safeString = (value: unknown): string =>
      String(value ?? "").toLowerCase();

    return categories.filter((category) => {
      const matchesQuery =
        !query ||
        safeString(category.name).includes(query) ||
        safeString(category.code).includes(query);

      const isActive = category.is_active !== false;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && isActive) ||
        (statusFilter === "inactive" && !isActive);

      const matchesParent =
        parentFilter === "all" ||
        (parentFilter === "none" && category.parent_category_id === null) ||
        Number(category.parent_category_id) === Number(parentFilter);

      return matchesQuery && matchesStatus && matchesParent;
    });
  }, [categories, searchQuery, statusFilter, parentFilter]);

  const isFiltered =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    parentFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setParentFilter("all");
  };

  const stats = useMemo(() => {
    const active = categories.filter((c) => c.is_active !== false).length;
    const topLevel = categories.filter((c) => c.parent_category_id === null)
      .length;
    return {
      total: categories.length,
      active,
      inactive: categories.length - active,
      topLevel,
    };
  }, [categories]);

  const handleConfirmToggleActive = async () => {
    if (!toggleActiveCategory) return;
    const isCurrentlyActive = toggleActiveCategory.is_active !== false;
    const nextStatus = !isCurrentlyActive;

    setActionLoadingId(toggleActiveCategory.id);
    try {
      await apiFetch(`/product-categories/${toggleActiveCategory.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextStatus }),
      });
      toast.add({
        type: "success",
        description: `${toggleActiveCategory.name} ${
          isCurrentlyActive ? "deactivated" : "activated"
        } successfully.`,
      });
      setToggleActiveCategory(null);
      await fetchCategories();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to change category status.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);

    setIsCreating(true);

    try {
      const parentCategoryId = formData.get("parentCategoryId");
      const payload = {
        code: formData.get("code"),
        name: formData.get("name"),
        parentCategoryId:
          parentCategoryId && parentCategoryId !== "none"
            ? Number(parentCategoryId)
            : null,
        isActive: formData.get("isActive") === "on",
      };

      await apiFetch("/product-categories", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description: "Product category created successfully.",
      });

      form.reset();
      setCreateOpen(false);
      await fetchCategories();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to create product category.",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const columns = useMemo(
    () =>
      getColumns({
        actionLoadingId,
        onToggleStatus: (category) => setToggleActiveCategory(category),
        onView: (category) =>
          router.push(`/admin/product-categories/${category.id}`),
        onEdit: (category) =>
          router.push(`/admin/product-categories/${category.id}`),
        onViewChildren: (category) =>
          router.push(`/admin/product-categories/${category.id}/children`),
      }),
    [actionLoadingId, router]
  );

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Product Categories
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage product categories, subcategories, and their activation
              status.
            </p>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger>
              <Button className="gap-2 shrink-0">
                <FolderPlus className="h-4 w-4" />
                Add New Category
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Product Category</DialogTitle>
                <DialogDescription>
                  Add a new product category or subcategory to organize your
                  products.
                </DialogDescription>
              </DialogHeader>
              <FieldSet>
                <form onSubmit={handleCreateCategory}>
                  <FieldGroup>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field>
                        <FieldLabel htmlFor="code">Category Code</FieldLabel>
                        <Input
                          id="code"
                          name="code"
                          autoComplete="off"
                          placeholder="BEV-001"
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="name">Category Name</FieldLabel>
                        <Input
                          id="name"
                          name="name"
                          autoComplete="off"
                          placeholder="Beverages"
                          required
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="parentCategoryId">
                          Parent Category
                        </FieldLabel>
                        <Select name="parentCategoryId" defaultValue="none">
                          <SelectTrigger id="parentCategoryId">
                            <SelectValue placeholder="Select parent category" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="none">
                                Top Level (No Parent)
                              </SelectItem>
                              {categories
                                .filter((c) => c.parent_category_id === null)
                                .map((category) => (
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
                    </div>
                    <Field orientation="horizontal">
                      <Switch id="isActive" name="isActive" defaultChecked />
                      <FieldLabel htmlFor="isActive">Is Active</FieldLabel>
                    </Field>
                    <Field orientation="horizontal">
                      <Button
                        type="submit"
                        className="gap-2 px-5"
                        disabled={isCreating}
                      >
                        {isCreating ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Creating Category...
                          </>
                        ) : (
                          "Create Category"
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
                <FolderTree className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.total}
                </p>
                <p className="text-xs text-muted-foreground">
                  Total categories
                </p>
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
                <FolderOpen className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-semibold leading-none">
                  {stats.topLevel}
                </p>
                <p className="text-xs text-muted-foreground">Top-level</p>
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
            data={filteredCategories}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search by name or code..."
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
                key: "parent",
                placeholder: "Parent Category",
                value: parentFilter,
                onValueChange: setParentFilter,
                options: [
                  { label: "All categories", value: "all" },
                  { label: "Top-level only", value: "none" },
                  ...parentOptions.map((id) => {
                    const category = categories.find((c) => c.id === id);
                    return {
                      label: category?.name || `Category ${id}`,
                      value: String(id),
                    };
                  }),
                ],
              },
            ]}
          />
        )}
      </div>

      {/* Confirm status toggle */}
      <AlertDialog
        open={!!toggleActiveCategory}
        onOpenChange={(open) => !open && setToggleActiveCategory(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleActiveCategory?.is_active !== false
                ? "Deactivate"
                : "Activate"}{" "}
              {toggleActiveCategory?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {toggleActiveCategory?.is_active !== false
                ? "This category will be hidden from product selection until reactivated."
                : "This category will be available for product selection immediately."}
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
                toggleActiveCategory?.is_active !== false
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : toggleActiveCategory?.is_active !== false ? (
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