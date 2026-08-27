// app/admin/taxes/page.tsx
"use client";

import { useEffect, useState, useMemo } from "react";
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
  Receipt,
  Plus,
  Loader2,
  Edit2,
  Trash2,
  CheckCircle2,
  XCircle,
  Percent,
  BookOpen,
  Search,
  ChevronDown,
  Check,
} from "lucide-react";

interface Account {
  id: number;
  code?: string;
  name: string;
  account_type?: string;
}

interface Tax {
  id: number;
  code: string;
  name: string;
  tax_type: string;
  rate: number;
  is_exempt: boolean;
  is_active: boolean;
  account_id: number;
  account_name?: string;
  account_code?: string;
}

interface TaxFormData {
  code: string;
  name: string;
  tax_type: string;
  rate: string;
  is_exempt: boolean;
  account_id: string;
}

const initialFormState: TaxFormData = {
  code: "",
  name: "",
  tax_type: "VAT",
  rate: "0",
  is_exempt: false,
  account_id: "",
};

export default function TaxesPage() {
  const [taxes, setTaxes] = useState<Tax[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAccountsLoading, setIsAccountsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTax, setEditingTax] = useState<Tax | null>(null);
  const [formData, setFormData] = useState<TaxFormData>(initialFormState);
  const [deactivateTaxItem, setDeactivateTaxItem] = useState<Tax | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);

  // Search state for GL Account Dropdown
  const [accountSearchQuery, setAccountSearchQuery] = useState("");
  const [isAccountDropdownOpen, setIsAccountDropdownOpen] = useState(false);

  const fetchTaxes = async () => {
    try {
      setIsLoading(true);
      const fetchedTaxes = await apiFetch<Tax[]>("/taxes");
      setTaxes(fetchedTaxes);
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to load tax definitions.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAccounts = async () => {
    try {
      setIsAccountsLoading(true);
      const fetchedAccounts = await apiFetch<Account[]>("/accounts");
      setAccounts(fetchedAccounts);
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to load Chart of Accounts.",
      });
    } finally {
      setIsAccountsLoading(false);
    }
  };

  useEffect(() => {
    fetchTaxes();
    fetchAccounts();
  }, []);

  const handleOpenCreateModal = () => {
    setEditingTax(null);
    setFormData(initialFormState);
    setAccountSearchQuery("");
    setIsAccountDropdownOpen(false);
    setModalOpen(true);
  };

  const handleOpenEditModal = (tax: Tax) => {
    setEditingTax(tax);
    setFormData({
      code: tax.code,
      name: tax.name,
      tax_type: tax.tax_type,
      rate: tax.rate.toString(),
      is_exempt: tax.is_exempt,
      account_id: tax.account_id.toString(),
    });
    setAccountSearchQuery("");
    setIsAccountDropdownOpen(false);
    setModalOpen(true);
  };

  // Filter accounts dynamically based on search input
  const filteredAccounts = useMemo(() => {
    if (!accountSearchQuery.trim()) return accounts;
    const query = accountSearchQuery.toLowerCase();
    return accounts.filter(
      (acc) =>
        acc.name.toLowerCase().includes(query) ||
        (acc.code && acc.code.toLowerCase().includes(query)) ||
        (acc.account_type && acc.account_type.toLowerCase().includes(query))
    );
  }, [accounts, accountSearchQuery]);

  const selectedAccount = useMemo(() => {
    return accounts.find((acc) => acc.id.toString() === formData.account_id);
  }, [accounts, formData.account_id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.account_id) {
      toast.add({
        type: "error",
        description: "Please select a valid GL Account.",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        code: formData.code.trim().toUpperCase(),
        name: formData.name.trim(),
        tax_type: formData.tax_type.trim(),
        rate: parseFloat(formData.rate),
        is_exempt: formData.is_exempt,
        account_id: parseInt(formData.account_id, 10),
      };

      if (editingTax) {
        await apiFetch(`/taxes/${editingTax.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast.add({
          type: "success",
          description: "Tax rate updated successfully.",
        });
      } else {
        await apiFetch("/taxes", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.add({
          type: "success",
          description: "Tax rate created successfully.",
        });
      }

      setModalOpen(false);
      await fetchTaxes();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to save tax definition.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateTaxItem) return;
    setActionLoadingId(deactivateTaxItem.id);
    try {
      await apiFetch(`/taxes/${deactivateTaxItem.id}`, {
        method: "DELETE",
      });
      toast.add({
        type: "success",
        description: `Tax code '${deactivateTaxItem.code}' has been deactivated.`,
      });
      setDeactivateTaxItem(null);
      await fetchTaxes();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to deactivate tax definition.",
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
            <h1 className="text-2xl font-bold tracking-tight">Tax Management</h1>
            <p className="text-sm text-muted-foreground">
              Define tax codes, percentages, exemptions, and linked GL accounts.
            </p>
          </div>

          <Button onClick={handleOpenCreateModal} className="gap-2 shrink-0">
            <Plus className="h-4 w-4" />
            Add New Tax Code
          </Button>
        </div>

        {/* Taxes Table */}
        <div className="rounded-md border shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[100px]">Code</TableHead>
                <TableHead>Tax Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Rate (%)</TableHead>
                <TableHead>Linked GL Account</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[140px] text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <div className="flex items-center justify-center gap-2 text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Loading tax definitions...
                    </div>
                  </TableCell>
                </TableRow>
              ) : taxes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                    No tax definitions found.
                  </TableCell>
                </TableRow>
              ) : (
                taxes.map((tax) => {
                  const matchedAccount = accounts.find((acc) => acc.id === tax.account_id);
                  const isProcessing = actionLoadingId === tax.id;

                  return (
                    <TableRow key={tax.id}>
                      <TableCell className="font-mono text-xs font-bold">
                        {tax.code}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Receipt className="h-4 w-4 text-primary shrink-0" />
                          <span>{tax.name}</span>
                          {tax.is_exempt && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              Exempt
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs uppercase font-medium text-slate-600">
                        {tax.tax_type}
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                          <Percent className="h-3 w-3 text-slate-500" />
                          {tax.rate}%
                        </span>
                      </TableCell>
                      <TableCell className="text-xs">
                        {matchedAccount ? (
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <BookOpen className="h-3.5 w-3.5 text-slate-400" />
                            <span className="font-mono font-medium">
                              {matchedAccount.code ? `${matchedAccount.code} - ` : ""}
                              {matchedAccount.name}
                            </span>
                          </div>
                        ) : (
                          <span className="font-mono text-slate-500">
                            Account #{tax.account_id}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {tax.is_active ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                            <XCircle className="h-3 w-3 text-slate-400" />
                            Inactive
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {isProcessing ? (
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground mr-2" />
                          ) : (
                            <>
                              <Tooltip>
                                <TooltipTrigger >
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-slate-600 hover:text-slate-900"
                                    onClick={() => handleOpenEditModal(tax)}
                                  >
                                    <Edit2 className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Edit Tax Details</TooltipContent>
                              </Tooltip>

                              <Tooltip>
                                <TooltipTrigger >
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                                    onClick={() => setDeactivateTaxItem(tax)}
                                    disabled={!tax.is_active}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  {tax.is_active ? "Deactivate Tax" : "Tax is Inactive"}
                                </TooltipContent>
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

        {/* Create / Edit Tax Dialog */}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingTax ? "Edit Tax Definition" : "Create Tax Rate"}
              </DialogTitle>
              <DialogDescription>
                Set tax code parameters and link it to a Chart of Accounts entry.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tax Code</label>
                  <Input
                    placeholder="e.g. VAT16"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({ ...formData, code: e.target.value })
                    }
                    disabled={isSubmitting || Boolean(editingTax)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Tax Type</label>
                  <Input
                    placeholder="e.g. VAT, SALES, EXCISE"
                    value={formData.tax_type}
                    onChange={(e) =>
                      setFormData({ ...formData, tax_type: e.target.value })
                    }
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Tax Name</label>
                <Input
                  placeholder="e.g. Value Added Tax 16%"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Rate (%)</label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="16.00"
                    value={formData.rate}
                    onChange={(e) =>
                      setFormData({ ...formData, rate: e.target.value })
                    }
                    disabled={isSubmitting}
                    required
                  />
                </div>

                {/* Searchable GL Account Dropdown */}
                <div className="space-y-2 relative">
                  <label className="text-sm font-medium">GL Account</label>

                  {/* Dropdown Toggle Button */}
                  <button
                    type="button"
                    onClick={() => setIsAccountDropdownOpen((prev) => !prev)}
                    disabled={isSubmitting || isAccountsLoading}
                    className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 text-left"
                  >
                    <span className="truncate">
                      {isAccountsLoading ? (
                        <span className="text-muted-foreground">Loading accounts...</span>
                      ) : selectedAccount ? (
                        <span>
                          {selectedAccount.code ? `[${selectedAccount.code}] ` : ""}
                          {selectedAccount.name}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">Select Account...</span>
                      )}
                    </span>
                    <ChevronDown className="h-4 w-4 shrink-0 opacity-50 ml-1" />
                  </button>

                  {/* Dropdown Menu Overlay */}
                  {isAccountDropdownOpen && (
                    <div className="absolute left-0 top-full z-50 mt-1 w-full rounded-md border bg-popover text-popover-foreground shadow-md outline-none animate-in fade-in-80">
                      {/* Search Bar Input */}
                      <div className="flex items-center border-b px-2.5 py-1.5">
                        <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground mr-2" />
                        <input
                          type="text"
                          placeholder="Search code or name..."
                          value={accountSearchQuery}
                          onChange={(e) => setAccountSearchQuery(e.target.value)}
                          className="w-full bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                          autoFocus
                        />
                      </div>

                      {/* Account Options List */}
                      <div className="max-h-48 overflow-y-auto p-1 text-xs">
                        {filteredAccounts.length === 0 ? (
                          <div className="p-2 text-center text-muted-foreground">
                            No matching accounts found.
                          </div>
                        ) : (
                          filteredAccounts.map((acc) => {
                            const isSelected = acc.id.toString() === formData.account_id;
                            return (
                              <button
                                key={acc.id}
                                type="button"
                                onClick={() => {
                                  setFormData({ ...formData, account_id: acc.id.toString() });
                                  setIsAccountDropdownOpen(false);
                                  setAccountSearchQuery("");
                                }}
                                className={`flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent hover:text-accent-foreground ${
                                  isSelected ? "bg-accent/60 font-semibold" : ""
                                }`}
                              >
                                <span className="truncate">
                                  {acc.code ? `[${acc.code}] ` : ""}
                                  {acc.name}
                                  {acc.account_type && (
                                    <span className="ml-1 text-[10px] text-muted-foreground">
                                      ({acc.account_type})
                                    </span>
                                  )}
                                </span>
                                {isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="is_exempt"
                  checked={formData.is_exempt}
                  onChange={(e) =>
                    setFormData({ ...formData, is_exempt: e.target.checked })
                  }
                  disabled={isSubmitting}
                  className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                <label htmlFor="is_exempt" className="text-sm font-medium cursor-pointer">
                  Mark as Tax Exempt / Zero-rated
                </label>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : editingTax ? (
                    "Update Tax"
                  ) : (
                    "Create Tax"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Deactivation Confirmation Alert */}
        <AlertDialog
          open={!!deactivateTaxItem}
          onOpenChange={(val) => !val && setDeactivateTaxItem(null)}
        >
          <AlertDialogContent className="sm:max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>Deactivate Tax Code</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to deactivate tax code{" "}
                <strong>{deactivateTaxItem?.code}</strong>? This rate will no longer be available for new transaction calculations.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeactivateTaxItem(null)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeactivate}
                className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              >
                Confirm Deactivate
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TooltipProvider>
  );
}