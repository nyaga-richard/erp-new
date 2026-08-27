// app/admin/permissions/page.tsx
"use client";

import { useEffect, useState, useMemo } from "react";
import { apiFetch } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Key,
  Plus,
  Search,
  Loader2,
  ShieldAlert,
  Edit2,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
} from "lucide-react";

interface Permission {
  id: number;
  name: string;
}

export default function PermissionsPage() {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [permName, setPermName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal edit state
  const [editingPerm, setEditingPerm] = useState<Permission | null>(null);
  const [editName, setEditName] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Folder collapse state
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({});

  const fetchPermissions = async () => {
    try {
      setIsLoading(true);
      const data = await apiFetch<Permission[]>("/admin/permissions");
      setPermissions(data);

      // Expand all categories by default when loaded
      const initialFolders: Record<string, boolean> = {};
      data.forEach((p) => {
        const parts = p.name.split(/[:_.]/);
        const category = parts.length > 1 ? parts[0].toLowerCase() : "general";
        initialFolders[category] = true;
      });
      setExpandedFolders((prev) => ({ ...initialFolders, ...prev }));
    } catch (err: any) {
      console.error("Failed to fetch permissions:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPermissions();
  }, []);

  const handleCreatePermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permName.trim()) return;

    setIsCreating(true);
    setError(null);

    try {
      await apiFetch("/admin/permissions", {
        method: "POST",
        body: JSON.stringify({ name: permName.trim().toLowerCase() }),
      });

      setPermName("");
      await fetchPermissions();
    } catch (err: any) {
      setError(err.message || "Failed to create permission action.");
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpenEditModal = (perm: Permission) => {
    setEditingPerm(perm);
    setEditName(perm.name);
    setEditError(null);
  };

  const handleUpdatePermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPerm || !editName.trim() || editName === editingPerm.name) return;

    setIsUpdating(true);
    setEditError(null);

    try {
      await apiFetch(`/admin/permissions/${editingPerm.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: editName.trim().toLowerCase() }),
      });

      setEditingPerm(null);
      await fetchPermissions();
    } catch (err: any) {
      setEditError(err.message || "Failed to update permission.");
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleFolder = (folderName: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [folderName]: !prev[folderName],
    }));
  };

  // Filter and sort permissions by primary attribute prefix
  const groupedPermissions = useMemo(() => {
    const filtered = permissions.filter((p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const groups: Record<string, Permission[]> = {};

    filtered.forEach((perm) => {
      const parts = perm.name.split(/[:_.]/);
      const category = parts.length > 1 ? parts[0].toLowerCase() : "general";

      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(perm);
    });

    // Sort items within each category alphabetically
    Object.keys(groups).forEach((key) => {
      groups[key].sort((a, b) => a.name.localeCompare(b.name));
    });

    // Sort category names alphabetically
    return Object.keys(groups)
      .sort((a, b) => a.localeCompare(b))
      .reduce((acc, key) => {
        acc[key] = groups[key];
        return acc;
      }, {} as Record<string, Permission[]>);
  }, [permissions, searchQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">System Permissions</h1>
        <p className="text-sm text-muted-foreground">
          Register fine-grained system action keys used across api middlewares and routes.
        </p>
      </div>

      {/* Creation Form */}
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Key className="h-5 w-5 text-primary" />
            Create Permission Action
          </CardTitle>
          <CardDescription>
            Use domain-scoped naming conventions like{" "}
            <code className="bg-muted px-1 py-0.5 rounded text-xs">resource:action</code> (e.g.,{" "}
            <code className="bg-muted px-1 py-0.5 rounded text-xs">orders:create</code>,{" "}
            <code className="bg-muted px-1 py-0.5 rounded text-xs">inventory:adjust</code>).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreatePermission} className="space-y-4 max-w-lg">
            {error && (
              <div className="flex items-center gap-2 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex gap-3">
              <Input
                placeholder="e.g. inventory:adjust"
                value={permName}
                onChange={(e) => setPermName(e.target.value)}
                disabled={isCreating}
              />
              <Button type="submit" disabled={isCreating || !permName.trim()} className="gap-2 shrink-0">
                {isCreating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Add Permission
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Permissions List */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg">Existing Permissions Directory</CardTitle>
            <CardDescription>
              All active permission flags grouped by module prefix ({permissions.length} total).
            </CardDescription>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search permissions..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <div className="flex h-32 items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
              Loading system permissions...
            </div>
          ) : Object.keys(groupedPermissions).length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              {searchQuery ? "No permissions match your search query." : "No permissions have been created yet."}
            </div>
          ) : (
            <div className="space-y-3">
              {Object.entries(groupedPermissions).map(([category, perms]) => {
                const isExpanded = expandedFolders[category] ?? true;

                return (
                  <div key={category} className="border rounded-lg overflow-hidden ">
                    {/* Category Header */}
                    <div
                      className="flex items-center gap-2 px-4 py-2.5  border-b cursor-pointer select-none hover:bg-muted transition-colors"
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
                      <span className="text-xs text-muted-foreground font-normal">
                        ({perms.length})
                      </span>
                    </div>

                    {/* Permissions Grid */}
                    {isExpanded && (
                      <div className="p-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 ">
                        {perms.map((p) => (
                          <div
                            key={p.id}
                            className="flex items-center justify-between p-2.5 rounded-md bg-card border hover:bg-muted transition-colors group"
                          >
                            <div className="flex items-center gap-2 overflow-hidden mr-2">
                              <span className="font-mono text-sm text-muted-foreground truncate" title={p.name}>
                                {p.name}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400  px-1.5 py-0.5 rounded border shrink-0">
                                #{p.id}
                              </span>
                            </div>

                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-500 hover:text-slate-900 shrink-0"
                              onClick={() => handleOpenEditModal(p)}
                              title="Edit Permission"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Permission Modal */}
      <Dialog open={!!editingPerm} onOpenChange={(open) => !open && setEditingPerm(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="h-5 w-5 text-primary" />
              Edit Permission Key
            </DialogTitle>
            <DialogDescription>
              Update the unique identifier string for permission <code className="font-mono font-bold">#{editingPerm?.id}</code>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdatePermission} className="space-y-4 pt-2">
            {editError && (
              <div className="flex items-center gap-2 rounded-md bg-destructive/15 p-3 text-sm text-destructive">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Permission Name</label>
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="e.g. orders:update"
                disabled={isUpdating}
                required
              />
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingPerm(null)}
                disabled={isUpdating}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isUpdating || !editName.trim() || editName === editingPerm?.name}
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Updating...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}