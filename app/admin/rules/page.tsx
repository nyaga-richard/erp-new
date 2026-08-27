// app/admin/rules/page.tsx
"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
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
  Plus,
  Loader2,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Search,
  ListFilter,
  Sliders,
  Code2,
} from "lucide-react";

interface AccountingRule {
  id: number;
  name: string;
  description: string | null;
  rule_config: { lines?: any[] };
  is_active: boolean;
}

export default function AccountingRulesPage() {
  const router = useRouter();
  const [rules, setRules] = useState<AccountingRule[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [deactivateRuleItem, setDeactivateRuleItem] = useState<AccountingRule | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  const fetchRules = async () => {
    try {
      setIsLoading(true);
      const data = await apiFetch<AccountingRule[]>("/rules");
      setRules(data);
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to load accounting rules.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const filteredRules = useMemo(() => {
    return rules.filter((rule) => {
      const matchesSearch =
        rule.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (rule.description &&
          rule.description.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && rule.is_active) ||
        (statusFilter === "INACTIVE" && !rule.is_active);

      return matchesSearch && matchesStatus;
    });
  }, [rules, searchQuery, statusFilter]);

  const handleDeactivate = async () => {
    if (!deactivateRuleItem) return;
    setActionLoadingId(deactivateRuleItem.id);
    try {
      await apiFetch(`/rules/${deactivateRuleItem.id}`, { method: "DELETE" });
      toast.add({
        type: "success",
        description: `Rule '${deactivateRuleItem.name}' deactivated.`,
      });
      setDeactivateRuleItem(null);
      await fetchRules();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to deactivate accounting rule.",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Accounting Rules Engine
            </h1>
            <p className="text-sm text-muted-foreground">
              Configure multi-line split transactions and automated posting rules.
            </p>
          </div>

          <Button onClick={() => router.push("/admin/rules/new")} className="gap-2 shrink-0">
            <Plus className="h-4 w-4" /> Create Rule
          </Button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 p-3 rounded-lg border bg-background">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search rule name or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-9 text-xs"
            />
          </div>

          <div className="flex items-center gap-1 border bg-background rounded-md px-2 py-1 h-9 text-xs">
            <ListFilter className="h-3.5 w-3.5 text-muted-foreground mr-1" />
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE")
              }
              className="bg-transparent outline-none text-xs font-medium cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>
        </div>

        {/* Rules Table */}
        <div className="rounded-md border shadow-sm overflow-hidden bg-background">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Rule Identifier</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Posting Split</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[100px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2" />
                    Loading Rules...
                  </TableCell>
                </TableRow>
              ) : filteredRules.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                    No accounting rules found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRules.map((rule) => {
                  const lineCount = rule.rule_config?.lines?.length ?? 0;
                  return (
                    <TableRow key={rule.id}>
                      <TableCell className="font-mono text-xs font-bold">
                        <div className="flex items-center gap-2">
                          <Sliders className="h-4 w-4 text-primary shrink-0" />
                          <span>{rule.name}</span>
                        </div>
                      </TableCell>

                      <TableCell className="text-xs text-slate-600 max-w-xs truncate">
                        {rule.description || <span className="italic text-muted-foreground">No description</span>}
                      </TableCell>

                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                          <Code2 className="h-3.5 w-3.5 text-slate-500" />
                          {lineCount} Account Lines
                        </span>
                      </TableCell>

                      <TableCell>
                        {rule.is_active ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            <XCircle className="h-3 w-3" /> Inactive
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Tooltip>
                            <TooltipTrigger>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => router.push(`/admin/rules/${rule.id}/edit`)}
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit Rule Page</TooltipContent>
                          </Tooltip>

                          <Tooltip>
                            <TooltipTrigger>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive"
                                onClick={() => setDeactivateRuleItem(rule)}
                                disabled={!rule.is_active || actionLoadingId === rule.id}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Deactivate</TooltipContent>
                          </Tooltip>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Deactivation Dialog */}
        <AlertDialog
          open={Boolean(deactivateRuleItem)}
          onOpenChange={(open) => !open && setDeactivateRuleItem(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Deactivate Rule?</AlertDialogTitle>
              <AlertDialogDescription>
                Deactivating <span className="font-semibold text-foreground">'{deactivateRuleItem?.name}'</span> will prevent automated transaction posting using this rule.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeactivate} className="bg-destructive">
                Deactivate
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}