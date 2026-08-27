// app/admin/roles/[id]/page.tsx
"use client";

import { useEffect, useState, use, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  Shield,
  Save,
  Loader2,
  CheckCircle2,
  KeyRound,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
} from "lucide-react";

interface Permission {
  id: number;
  name: string;
}

interface Role {
  id: number;
  name: string;
  permissions: Permission[];
}

export default function RoleDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const roleId = Number(resolvedParams.id);
  const router = useRouter();

  const [role, setRole] = useState<Role | null>(null);
  const [roleName, setRoleName] = useState("");
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedPermIds, setSelectedPermIds] = useState<number[]>([]);
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});

  const [isLoading, setIsLoading] = useState(true);
  const [isSavingRole, setIsSavingRole] = useState(false);
  const [isSavingPerms, setIsSavingPerms] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Group permissions by their prefix (e.g., "orders:create" or "orders_create" -> group "orders")
  const groupedPermissions = useMemo(() => {
    const groups: Record<string, Permission[]> = {};

    permissions.forEach((perm) => {
      // Split by colon, underscore, or dot
      const parts = perm.name.split(/[:_.]/);
      const category = parts.length > 1 ? parts[0].toLowerCase() : "general";

      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(perm);
    });

    return groups;
  }, [permissions]);

  const fetchRoleData = async () => {
    try {
      setIsLoading(true);
      const [fetchedRole, fetchedPerms] = await Promise.all([
        apiFetch<Role>(`/admin/roles/${roleId}`),
        apiFetch<Permission[]>("/admin/permissions"),
      ]);

      setRole(fetchedRole);
      setRoleName(fetchedRole.name);
      setPermissions(fetchedPerms);

      // Pre-check permissions assigned to this role by default
      const assignedIds = fetchedRole.permissions ? fetchedRole.permissions.map((p) => p.id) : [];
      setSelectedPermIds(assignedIds);

      // Initialize all folders as expanded by default
      const initialFolderState: Record<string, boolean> = {};
      fetchedPerms.forEach((perm) => {
        const parts = perm.name.split(/[:_.]/);
        const category = parts.length > 1 ? parts[0].toLowerCase() : "general";
        initialFolderState[category] = true;
      });
      setExpandedFolders(initialFolderState);

    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to fetch role details."
      });
      router.push("/admin/roles");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (roleId) {
      fetchRoleData();
    }
  }, [roleId]);

  const handleUpdateRoleName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim() || roleName === role?.name) return;

    setIsSavingRole(true);
    try {
      await apiFetch(`/admin/roles/${roleId}`, {
        method: "PATCH",
        body: JSON.stringify({ name: roleName.trim().toLowerCase() }),
      });
      toast.add({
        type: "success",
        description: "Role name updated successfully."
      });
      await fetchRoleData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to update role name."
      });
    } finally {
      setIsSavingRole(false);
    }
  };

  const togglePermission = (permId: number) => {
    setSelectedPermIds((prev) =>
      prev.includes(permId) ? prev.filter((id) => id !== permId) : [...prev, permId]
    );
  };

  const toggleFolder = (folderName: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [folderName]: !prev[folderName],
    }));
  };

  const toggleGroupPermissions = (groupPerms: Permission[]) => {
    const groupIds = groupPerms.map((p) => p.id);
    const allSelected = groupIds.every((id) => selectedPermIds.includes(id));

    if (allSelected) {
      setSelectedPermIds((prev) => prev.filter((id) => !groupIds.includes(id)));
    } else {
      setSelectedPermIds((prev) => Array.from(new Set([...prev, ...groupIds])));
    }
  };

  const handleToggleSelectAll = () => {
    if (selectedPermIds.length === permissions.length) {
      setSelectedPermIds([]);
    } else {
      setSelectedPermIds(permissions.map((p) => p.id));
    }
  };

  const handleSavePermissions = async () => {
    setIsSavingPerms(true);
    setSavedSuccess(false);
    try {
      await apiFetch(`/admin/roles/${roleId}/permissions`, {
        method: "POST",
        body: JSON.stringify({ permissionIds: selectedPermIds }),
      });

      toast.add({
        type: "success",
        description: "Permissions updated successfully."
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
      await fetchRoleData();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to save permissions."
      });
    } finally {
      setIsSavingPerms(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading role configuration...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Navigation Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" className="h-9 w-9">
          <Link href="/admin/roles">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight capitalize flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            {role?.name} Role
          </h1>
          <p className="text-sm text-muted-foreground">
            Configure metadata and granular access permissions for this role.
          </p>
        </div>
      </div>

      {/* Role Details Card */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg">General Settings</CardTitle>
          <CardDescription>Update the identifier name of this security role.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleUpdateRoleName} className="flex gap-3 max-w-md">
            <Input
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              disabled={isSavingRole}
              placeholder="e.g. inventory_manager"
              required
            />
            <Button
              type="submit"
              disabled={isSavingRole || !roleName.trim() || roleName === role?.name}
            >
              {isSavingRole ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Save Name"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Permissions Matrix Card */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" />
              Assigned Permissions ({selectedPermIds.length} of {permissions.length})
            </CardTitle>
            <CardDescription>
              Toggle system-wide authorization permissions assigned to users in this role.
            </CardDescription>
          </div>
          <Button
            onClick={handleSavePermissions}
            disabled={isSavingPerms}
            variant={savedSuccess ? "outline" : "default"}
            className="gap-2 shrink-0"
          >
            {isSavingPerms ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : savedSuccess ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                Saved
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Permissions
              </>
            )}
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs text-muted-foreground hover:text-slate-900"
              onClick={handleToggleSelectAll}
            >
              {selectedPermIds.length === permissions.length ? "Deselect All" : "Select All Permissions"}
            </Button>
          </div>

          {Object.keys(groupedPermissions).length === 0 ? (
            <p className="text-sm text-muted-foreground italic">
              No permissions available in the system.
            </p>
          ) : (
            <div className="space-y-3">
              {Object.entries(groupedPermissions).map(([category, perms]) => {
                const isExpanded = expandedFolders[category] ?? true;
                const categoryGroupIds = perms.map((p) => p.id);
                const selectedInGroupCount = categoryGroupIds.filter((id) =>
                  selectedPermIds.includes(id)
                ).length;
                const isAllGroupSelected = selectedInGroupCount === perms.length;

                return (
                  <div key={category} className="border rounded-lg overflow-hidden ">
                    {/* Folder Header */}
                    <div className="flex items-center justify-between px-4 py-3  border-b select-none">
                      <div
                        className="flex items-center gap-2 cursor-pointer flex-1"
                        onClick={() => toggleFolder(category)}
                      >
                        <Button variant="ghost" size="icon" className="h-6 w-6 p-0 hover:bg-transparent">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-slate-500" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-slate-500" />
                          )}
                        </Button>
                        {isExpanded ? (
                          <FolderOpen className="h-4 w-4 text-amber-500" />
                        ) : (
                          <Folder className="h-4 w-4 text-amber-500" />
                        )}
                        <span className="font-semibold text-sm capitalize">{category}</span>
                        <span className="text-xs text-muted-foreground ml-1">
                          ({selectedInGroupCount}/{perms.length})
                        </span>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-xs text-muted-foreground h-7"
                        onClick={() => toggleGroupPermissions(perms)}
                      >
                        {isAllGroupSelected ? "Deselect Group" : "Select Group"}
                      </Button>
                    </div>

                    {/* Folder Content */}
                    {isExpanded && (
                      <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-3 ">
                        {perms.map((perm) => {
                          const isChecked = selectedPermIds.includes(perm.id);
                          const checkboxId = `perm-${perm.id}`;

                          return (
                            <div
                              key={perm.id}
                              className="flex items-center space-x-3 rounded-md border p-2.5 hover:bg-muted transition-colors"
                            >
                              <Checkbox
                                id={checkboxId}
                                checked={isChecked}
                                onCheckedChange={() => togglePermission(perm.id)}
                              />
                              <label
                                htmlFor={checkboxId}
                                className="text-sm font-mono font-medium cursor-pointer flex-1 select-none"
                              >
                                {perm.name}
                              </label>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}