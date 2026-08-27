// app/admin/roles/page.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Shield,
  Plus,
  Loader2,
  Eye,
  Trash2,
  KeyRound,
} from "lucide-react";

interface Permission {
  id: number;
  name: string;
}

interface Role {
  id: number;
  name: string;
  permissions?: Permission[];
}

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [deleteRole, setDeleteRole] = useState<Role | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const fetchRoles = async () => {
    try {
      setIsLoading(true);
      const fetchedRoles = await apiFetch<Role[]>("/admin/roles");
      setRoles(fetchedRoles);
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to load system roles."
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;

    setIsCreating(true);
    try {
      await apiFetch("/admin/roles", {
        method: "POST",
        body: JSON.stringify({ name: newRoleName.trim().toLowerCase() }),
      });
      toast.add({
        type: "success",
        description: "Role created successfully."
      });
      setNewRoleName("");
      setCreateOpen(false);
      await fetchRoles();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to create role."
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!deleteRole) return;
    setActionLoadingId(deleteRole.id);
    try {
      await apiFetch(`/admin/roles/${deleteRole.id}`, {
        method: "DELETE",
      });
      toast.add({
        type: "success",
        description: `Role "${deleteRole.name}" deleted successfully.`
      });
      setDeleteRole(null);
      await fetchRoles();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to delete role."
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Roles Management</h1>
            <p className="text-sm text-muted-foreground">
              Define user access roles and configure permission boundaries.
            </p>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger >
              <Button className="gap-2 shrink-0">
                <Plus className="h-4 w-4" />
                Add New Role
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create Access Role</DialogTitle>
                <DialogDescription>
                  Enter a unique identifier name for the new security role.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateRole} className="space-y-4 pt-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Role Name</label>
                  <Input
                    placeholder="e.g. inventory_manager"
                    value={newRoleName}
                    onChange={(e) => setNewRoleName(e.target.value)}
                    disabled={isCreating}
                    required
                  />
                </div>
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCreateOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isCreating || !newRoleName.trim()}>
                    {isCreating ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      "Create Role"
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Roles Table */}
        <div className="rounded-md border  shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[60px]">ID</TableHead>
                <TableHead>Role Name</TableHead>
                <TableHead>Assigned Permissions</TableHead>
                <TableHead className="w-[140px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-32 text-center">
                    <div className="flex items-center justify-center gap-2 text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Loading system roles...
                    </div>
                  </TableCell>
                </TableRow>
              ) : roles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    No roles found in the system.
                  </TableCell>
                </TableRow>
              ) : (
                roles.map((role) => {
                  const permCount = role.permissions?.length || 0;
                  const isProcessing = actionLoadingId === role.id;

                  return (
                    <TableRow key={role.id}>
                      <TableCell className="font-mono text-xs">{role.id}</TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-primary shrink-0" />
                          <span className="capitalize font-semibold">{role.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            <KeyRound className="h-3 w-3 text-slate-500" />
                            {permCount} {permCount === 1 ? "Permission" : "Permissions"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {isProcessing ? (
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground mr-2" />
                          ) : (
                            <>
                              {/* View / Edit Role Route */}
                              <Tooltip>
                                <TooltipTrigger >
                                  <Button
                                    
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-slate-600 hover:text-slate-900"
                                  >
                                    <Link href={`/admin/roles/${role.id}`}>
                                      <Eye className="h-3.5 w-3.5" />
                                    </Link>
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>View & Edit Permissions</TooltipContent>
                              </Tooltip>

                              {/* Delete Role Action */}
                              <Tooltip>
                                <TooltipTrigger >
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                    onClick={() => setDeleteRole(role)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Delete Role</TooltipContent>
                              </Tooltip>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Delete Confirmation Alert */}
        <AlertDialog open={!!deleteRole} onOpenChange={(val) => !val && setDeleteRole(null)}>
          <AlertDialogContent className="sm:max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Security Role</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to permanently delete the <strong>{deleteRole?.name}</strong> role? Users attached to this role may lose access permissions.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeleteRole(null)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteRole}
                className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              >
                Confirm Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}