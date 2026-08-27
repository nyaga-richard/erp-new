// app/admin/users/page.tsx
"use client";

import { useEffect, useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";
import {
  UserPlus,
  Loader2,
  ShieldCheck,
  User,
  Pencil,
  KeyRound,
  UserX,
  UserCheck,
  Trash2,
  Shield,
} from "lucide-react";

interface Permission {
  id?: number;
  name?: string;
}

interface UserData {
  id: number;
  full_name: string;
  email: string;
  role: string;
  is_active?: boolean;
  permissions: (string | Permission)[];
}

interface RoleData {
  id: number;
  name: string;
}

export default function UsersPage() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [roles, setRoles] = useState<RoleData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  // Dialog & Alert States
  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserData | null>(null);
  const [resetPassUser, setResetPassUser] = useState<UserData | null>(null);
  const [deleteUser, setDeleteUser] = useState<UserData | null>(null);
  const [toggleActiveUser, setToggleActiveUser] = useState<UserData | null>(null);

  // Form States
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRole, setSelectedRole] = useState("manager");

  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");

  const [newPassword, setNewPassword] = useState("");

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [fetchedUsers, fetchedRoles] = await Promise.all([
        apiFetch<UserData[]>("/admin/users"),
        apiFetch<RoleData[]>("/admin/roles"),
      ]);
      setUsers(fetchedUsers);
      setRoles(fetchedRoles);
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to fetch user management data."
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRoleChange = async (userId: number, roleIdStr: string) => {
    setActionLoadingId(userId);
    try {
      await apiFetch(`/admin/users/${userId}/role`, {
        method: "PATCH",
        body: JSON.stringify({ roleId: Number(roleIdStr) }),
      });
      toast.add({
        type: "success",
        description: "User role updated successfully."
      });
      await fetchData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to update role."
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      await apiFetch("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          role: selectedRole,
        }),
      });

      toast.add({
        type: "success",
        description: "User account created successfully."
      });
      setCreateOpen(false);
      setFullName("");
      setEmail("");
      setPassword("");
      setSelectedRole("manager");
      await fetchData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to create user."
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editUser) return;
    setActionLoadingId(editUser.id);
    try {
      await apiFetch(`/admin/users/${editUser.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          full_name: editName,
          email: editEmail,
        }),
      });
      toast.add({
        type: "success",
        description: "User profile updated successfully."
      });
      setEditUser(null);
      await fetchData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to update user profile."
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPassUser) return;
    setActionLoadingId(resetPassUser.id);
    try {
      await apiFetch(`/admin/users/${resetPassUser.id}/reset-password`, {
        method: "PATCH",
        body: JSON.stringify({ new_password: newPassword }),
      });
      toast.add({
        type: "success",
        description: "Password reset successfully."
      });
      setResetPassUser(null);
      setNewPassword("");
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to reset password."
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleConfirmToggleActive = async () => {
    if (!toggleActiveUser) return;
    const isCurrentlyActive = toggleActiveUser.is_active !== false;
    const nextStatus = !isCurrentlyActive;
    
    setActionLoadingId(toggleActiveUser.id);
    try {
      await apiFetch(`/admin/users/${toggleActiveUser.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: nextStatus }),
      });
      toast.add({
        type: "success",
        description: `User ${toggleActiveUser.email} ${isCurrentlyActive ? "deactivated" : "activated"} successfully.`
      });
      setToggleActiveUser(null);
      await fetchData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to change user account status."
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteUser) return;
    setActionLoadingId(deleteUser.id);
    try {
      await apiFetch(`/admin/users/${deleteUser.id}`, {
        method: "DELETE",
      });
      toast.add({
        type: "success",
        description: "User account deleted successfully."
      });
      setDeleteUser(null);
      await fetchData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to delete user account."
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
            <h1 className="text-2xl font-bold tracking-tight">User Management</h1>
            <p className="text-sm text-muted-foreground">
              Manage user accounts, assign roles, and inspect active permissions.
            </p>
          </div>

          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger>
              <Button className="gap-2 shrink-0">
                <UserPlus className="h-4 w-4" />
                Add New User
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Create User Account</DialogTitle>
                <DialogDescription>
                  Provision a new user and assign their initial system role.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateUser} className="space-y-4 pt-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Full Name</label>
                  <Input
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={isCreating}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email Address</label>
                  <Input
                    type="email"
                    required
                    placeholder="user@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isCreating}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Password</label>
                  <Input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isCreating}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Initial Role</label>
                  <Select
                    value={selectedRole}
                    onValueChange={(value) => setSelectedRole(value ?? "manager")}
                    disabled={isCreating}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {roles.length === 0 ? (
                        <SelectItem value="manager">Manager</SelectItem>
                      ) : (
                        roles.map((r) => (
                          <SelectItem key={r.id} value={r.name}>
                            <span className="capitalize">{r.name}</span>
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <Button type="submit" className="w-full gap-2" disabled={isCreating}>
                  {isCreating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating User...
                    </>
                  ) : (
                    "Create User"
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Users Table */}
        <div className="rounded-md border  shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[60px]">ID</TableHead>
                <TableHead>User Name</TableHead>
                <TableHead>User Email</TableHead>
                <TableHead>Current Role</TableHead>
                <TableHead className="w-[220px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <div className="flex items-center justify-center gap-2 text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Loading users...
                    </div>
                  </TableCell>
                </TableRow>
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    No users found in the system.
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => {
                  const isActive = u.is_active !== false;
                  const isProcessing = actionLoadingId === u.id;

                  return (
                    <TableRow key={u.id} className={!isActive ? "opacity-60 bg-muted" : ""}>
                      <TableCell className="font-mono text-xs">{u.id}</TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-slate-400 shrink-0" />
                          <span>{u.full_name}</span>
                          {!isActive && (
                            <span className="text-[10px] bg-amber-100 text-amber-800 font-semibold px-1.5 py-0.5 rounded">
                              Inactive
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1 rounded-full  px-2.5 py-0.5 text-xs font-semibold capitalize ">
                          <ShieldCheck className="h-3 w-3 " />
                          {u.role}
                        </span>
                      </TableCell>
                      {/* <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {u.permissions && u.permissions.length > 0 ? (
                            u.permissions.map((p, idx) => {
                              const permName = typeof p === "string" ? p : p.name;
                              return (
                                <span
                                  key={idx}
                                  className="rounded bg-muted border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground"
                                >
                                  {permName}
                                </span>
                              );
                            })
                          ) : (
                            <span className="text-xs text-muted-foreground italic">
                              No direct permissions
                            </span>
                          )}
                        </div>
                      </TableCell> */}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {isProcessing ? (
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground mr-2" />
                          ) : (
                            <>
                              {/* Assign Role Dropdown Tooltip */}
                                <Tooltip>
                                <TooltipTrigger>
                                    <div className="inline-block">
                                    <Select
                                        onValueChange={(val) =>
                                        handleRoleChange(u.id, String(val))
                                        }
                                    >
                                        <SelectTrigger
                                        className="h-8 w-8 p-0 flex items-center justify-center hover:bg-muted [&>svg:last-child]:hidden "
                                        >
                                        <Shield className="h-3.5 w-3.5 text-slate-600" />
                                        </SelectTrigger>

                                        <SelectContent align="end">
                                        {roles.map((r) => (
                                            <SelectItem
                                            key={r.id}
                                            value={String(r.id)}
                                            >
                                            <span className="capitalize">
                                                {r.name}
                                            </span>
                                            </SelectItem>
                                        ))}
                                        </SelectContent>
                                    </Select>
                                    </div>
                                </TooltipTrigger>

                                <TooltipContent>
                                    Assign Role
                                </TooltipContent>
                                </Tooltip>

                              {/* Edit Profile Action */}
                              <Tooltip>
                                <TooltipTrigger >
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-slate-600 hover:text-slate-900"
                                    onClick={() => {
                                      setEditUser(u);
                                      setEditName(u.full_name);
                                      setEditEmail(u.email);
                                    }}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Edit User</TooltipContent>
                              </Tooltip>

                              {/* Reset Password Action */}
                              <Tooltip>
                                <TooltipTrigger >
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-slate-600 hover:text-slate-900"
                                    onClick={() => {
                                      setResetPassUser(u);
                                      setNewPassword("");
                                    }}
                                  >
                                    <KeyRound className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Reset Password</TooltipContent>
                              </Tooltip>

                              {/* Activate / Deactivate Toggle Action */}
                              <Tooltip>
                                <TooltipTrigger >
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className={`h-8 w-8 ${
                                      isActive
                                        ? "text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                                        : "text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                                    }`}
                                    onClick={() => setToggleActiveUser(u)}
                                  >
                                    {isActive ? (
                                      <UserX className="h-3.5 w-3.5" />
                                    ) : (
                                      <UserCheck className="h-3.5 w-3.5" />
                                    )}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {isActive ? "Deactivate User" : "Activate User"}
                                </TooltipContent>
                              </Tooltip>

                              {/* Delete User Action */}
                              <Tooltip>
                                <TooltipTrigger>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                    onClick={() => setDeleteUser(u)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Delete User</TooltipContent>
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

        {/* Modal: Edit User Details */}
        <Dialog open={!!editUser} onOpenChange={(val) => !val && setEditUser(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit User Profile</DialogTitle>
              <DialogDescription>
                Update primary personal information for {editUser?.full_name}.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleUpdateUser} className="space-y-4 pt-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Full Name</label>
                <Input
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Email Address</label>
                <Input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditUser(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save Changes</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Modal: Reset Password */}
        <Dialog open={!!resetPassUser} onOpenChange={(val) => !val && setResetPassUser(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Reset User Password</DialogTitle>
              <DialogDescription>
                Set a new temporary password for account: <strong>{resetPassUser?.email}</strong>
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleResetPassword} className="space-y-4 pt-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">New Password</label>
                <Input
                  type="password"
                  required
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setResetPassUser(null)}>
                  Cancel
                </Button>
                <Button type="submit">Reset Password</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Alert Dialog: Activate / Deactivate Toggle Confirmation */}
        <AlertDialog open={!!toggleActiveUser} onOpenChange={(val) => !val && setToggleActiveUser(null)}>
          <AlertDialogContent className="sm:max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {toggleActiveUser?.is_active !== false ? "Deactivate User" : "Activate User"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to{" "}
                <strong>
                  {toggleActiveUser?.is_active !== false ? "deactivate" : "activate"}
                </strong>{" "}
                account <strong>{toggleActiveUser?.email}</strong>?
                {toggleActiveUser?.is_active !== false
                  ? " The user will lose access to system resources until re-activated."
                  : " This will restore the user's access to the system."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setToggleActiveUser(null)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirmToggleActive}
                className={
                  toggleActiveUser?.is_active !== false
                    ? "bg-amber-600 hover:bg-amber-700 text-white"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white"
                }
              >
                Confirm {toggleActiveUser?.is_active !== false ? "Deactivation" : "Activation"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Alert Dialog: Delete User Confirmation */}
        <AlertDialog open={!!deleteUser} onOpenChange={(val) => !val && setDeleteUser(null)}>
          <AlertDialogContent className="sm:max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete User Account</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to permanently delete user account{" "}
                <strong>{deleteUser?.email}</strong>? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeleteUser(null)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteUser}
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