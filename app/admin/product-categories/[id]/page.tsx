"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";
import {
  ArrowLeft,
  Edit,
  FolderTree,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronRight,
  Calendar,
  User,
  Code,
  Building2,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { DataTable } from "@/components/data-table";
import { getColumns as getChildColumns, type ProductCategory } from "../columns";

type CategoryDetail = ProductCategory & {
  parent_category?: ProductCategory | null;
  children?: ProductCategory[];
  created_by_user?: { name: string; email: string };
  updated_by_user?: { name: string; email: string };
};

export default function CategoryDetailPage() {
  const router = useRouter();
  const params = useParams();
  const categoryId = params.id as string;

  const [category, setCategory] = useState<CategoryDetail | null>(null);
  const [children, setChildren] = useState<ProductCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isChildrenLoading, setIsChildrenLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [toggleActiveCategory, setToggleActiveCategory] =
    useState<ProductCategory | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const fetchCategory = async () => {
    try {
      setIsLoading(true);
      const fetched = await apiFetch<CategoryDetail>(
        `/product-categories/${categoryId}`
      );
      setCategory(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch category details",
      });
      router.push("/admin/product-categories");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchChildren = async () => {
    try {
      setIsChildrenLoading(true);
      const fetched = await apiFetch<ProductCategory[]>(
        `/product-categories/${categoryId}/children`
      );
      setChildren(fetched);
    } catch (error) {
      toast.add({
        type: "error",
        title: "Error",
        description: "Failed to fetch subcategories",
      });
    } finally {
      setIsChildrenLoading(false);
    }
  };

  useEffect(() => {
    if (categoryId) {
      fetchCategory();
      fetchChildren();
    }
  }, [categoryId]);

  const handleToggleStatus = async (categoryToToggle: ProductCategory) => {
    const isCurrentlyActive = categoryToToggle.is_active !== false;
    const nextStatus = !isCurrentlyActive;

    setActionLoadingId(categoryToToggle.id);
    try {
      await apiFetch(`/product-categories/${categoryToToggle.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: nextStatus }),
      });
      toast.add({
        type: "success",
        description: `${categoryToToggle.name} ${
          isCurrentlyActive ? "deactivated" : "activated"
        } successfully.`,
      });
      setToggleActiveCategory(null);
      await fetchCategory();
      await fetchChildren();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to change category status.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleUpdateCategory = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);

    try {
      const parentCategoryId = formData.get("parentCategoryId");
      const payload = {
        name: formData.get("name"),
        parentCategoryId:
          parentCategoryId && parentCategoryId !== "none"
            ? Number(parentCategoryId)
            : null,
      };

      await apiFetch(`/product-categories/${categoryId}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description: "Category updated successfully.",
      });

      setIsEditDialogOpen(false);
      await fetchCategory();
      await fetchChildren();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to update category.",
      });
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

  if (!category) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-muted-foreground">Category not found</p>
        <Button onClick={() => router.push("/admin/product-categories")} className="mt-4">
          Return to Categories
        </Button>
      </div>
    );
  }

  const isActive = category.is_active !== false;

  // Child columns with toggle status support
  const childColumns = getChildColumns({
    actionLoadingId,
    onToggleStatus: (child) => setToggleActiveCategory(child),
    onView: (child) => router.push(`/admin/product-categories/${child.id}`),
    onEdit: (child) => router.push(`/admin/product-categories/${child.id}`),
  });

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
            <BreadcrumbLink href="/admin/product-categories">
              Product Categories
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{category.name}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.push("/admin/product-categories")}
            className="mt-1"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">
                {category.name}
              </h1>
              <Badge
                variant="outline"
                className={
                  isActive
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
                    : "border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900"
                }
              >
                <span
                  className={[
                    "h-1.5",
                    "w-1.5",
                    "rounded-full",
                    isActive ? "bg-emerald-500" : "bg-zinc-400",
                  ].join(" ")}
                />
                {isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              <Code className="inline h-3 w-3 mr-1" />
              {category.code}
              {category.parent_category && (
                <>
                  <span className="mx-2">•</span>
                  <FolderTree className="inline h-3 w-3 mr-1" />
                  Parent: {category.parent_category.name}
                </>
              )}
            </p>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogTrigger >
              <Button className="gap-2">
                <Edit className="h-4 w-4" />
                Edit Category
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Edit Category</DialogTitle>
                <DialogDescription>
                  Update the category details.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleUpdateCategory}>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 py-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Category Code</label>
                    <div className="text-sm text-muted-foreground py-2 px-3 border rounded-md bg-muted">
                      {category.code} (Cannot be changed)
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="name" className="text-sm font-medium">
                      Category Name
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      defaultValue={category.name}
                      className="w-full px-3 py-2 border rounded-md"
                      required
                    />
                  </div>
                  <div className="space-y-2 sm:col-span-2">
                    <label htmlFor="parentCategoryId" className="text-sm font-medium">
                      Parent Category
                    </label>
                    <select
                      id="parentCategoryId"
                      name="parentCategoryId"
                      defaultValue={
                        category.parent_category_id
                          ? String(category.parent_category_id)
                          : "none"
                      }
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      <option value="none">Top Level (No Parent)</option>
                      {/* Fetch all categories for parent selection */}
                      {/* This would need a fetch all categories call */}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">Save Changes</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Button
            variant={isActive ? "destructive" : "default"}
            onClick={() => setToggleActiveCategory(category)}
            className="gap-2"
          >
            {isActive ? (
              <>
                <XCircle className="h-4 w-4" />
                Deactivate
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Activate
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <div className="rounded-lg bg-primary/10 p-2">
              <FolderTree className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-semibold leading-none">
                {children.length}
              </p>
              <p className="text-xs text-muted-foreground">Subcategories</p>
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
                {children.filter((c) => c.is_active !== false).length}
              </p>
              <p className="text-xs text-muted-foreground">Active Subcategories</p>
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
                {new Date(category.created_at).toLocaleDateString()}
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
                {category.created_by_user?.name || "System"}
              </p>
              <p className="text-xs text-muted-foreground">Created By</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subcategories Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FolderTree className="h-5 w-5" />
            Subcategories
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isChildrenLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-9 w-full max-w-xs" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : children.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FolderTree className="h-12 w-12 text-muted-foreground/50" />
              <h3 className="mt-4 text-lg font-semibold">No Subcategories</h3>
              <p className="text-sm text-muted-foreground">
                This category doesn't have any subcategories yet.
              </p>
              <Button
                onClick={() => router.push("/admin/product-categories?create=true")}
                className="mt-4"
              >
                Add Subcategory
              </Button>
            </div>
          ) : (
            <DataTable
                columns={childColumns}
                data={children}
                searchPlaceholder="Search subcategories..." searchValue={""} onSearchChange={function (value: string): void {
                    throw new Error("Function not implemented.");
                } }            />
          )}
        </CardContent>
      </Card>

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
              onClick={() => {
                if (toggleActiveCategory) {
                  handleToggleStatus(toggleActiveCategory);
                }
              }}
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
    </div>
  );
}