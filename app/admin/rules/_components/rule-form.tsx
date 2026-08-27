// app/admin/rules/_components/rule-form.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Plus,
  Trash2,
  Check,
  ChevronsUpDown,
  Loader2,
  ArrowLeft,
  Save,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface AccountOption {
  id: number;
  code: string;
  name: string;
}

export interface RuleLine {
  account_id: number | null;
  entry_type: "DEBIT" | "CREDIT";
  amount_field: string;
  description?: string;
}

export interface AccountingRuleData {
  id?: number;
  name: string;
  description: string;
  rule_config: {
    lines: RuleLine[];
    [key: string]: any;
  };
}

interface RuleFormProps {
  initialData?: AccountingRuleData;
  isEdit?: boolean;
}

const DEFAULT_AMOUNT_FIELDS = [
  { value: "gross_amount", label: "Gross Amount" },
  { value: "net_amount", label: "Net Amount" },
  { value: "tax_amount", label: "Tax Amount" },
  { value: "discount_amount", label: "Discount Amount" },
];

export function RuleForm({ initialData, isEdit = false }: RuleFormProps) {
  const router = useRouter();

  const [name, setName] = useState(initialData?.name || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [lines, setLines] = useState<RuleLine[]>(
    initialData?.rule_config?.lines || [
      { account_id: null, entry_type: "DEBIT", amount_field: "gross_amount", description: "" },
      { account_id: null, entry_type: "CREDIT", amount_field: "net_amount", description: "" },
      { account_id: null, entry_type: "CREDIT", amount_field: "tax_amount", description: "" },
    ]
  );

  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [isLoadingAccounts, setIsLoadingAccounts] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openComboboxIndex, setOpenComboboxIndex] = useState<number | null>(null);

  // Fetch Chart of Accounts for Combobox
  useEffect(() => {
    async function loadAccounts() {
      try {
        setIsLoadingAccounts(true);
        const data = await apiFetch<AccountOption[]>("/accounts");
        setAccounts(data);
      } catch (err: any) {
        toast.add({
          type: "error",
          description: err.message || "Failed to load accounts for selection.",
        });
      } finally {
        setIsLoadingAccounts(false);
      }
    }
    loadAccounts();
  }, []);

  const handleAddLine = () => {
    setLines([
      ...lines,
      {
        account_id: null,
        entry_type: lines.length % 2 === 0 ? "DEBIT" : "CREDIT",
        amount_field: "gross_amount",
        description: "",
      },
    ]);
  };

  const handleRemoveLine = (index: number) => {
    if (lines.length <= 2) {
      toast.add({
        type: "error",
        description: "Accounting rules require at least 2 line postings.",
      });
      return;
    }
    setLines(lines.filter((_, i) => i !== index));
  };

  const handleLineChange = (index: number, field: keyof RuleLine, value: any) => {
    const updated = [...lines];
    updated[index] = { ...updated[index], [field]: value };
    setLines(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.add({ type: "error", description: "Rule name is required." });
      return;
    }

    // Ensure all lines have selected accounts
    const hasUnselectedAccount = lines.some((line) => !line.account_id);
    if (hasUnselectedAccount) {
      toast.add({
        type: "error",
        description: "Please select an account for every split line.",
      });
      return;
    }

    // Ensure balanced line types (at least one debit & one credit)
    const hasDebit = lines.some((l) => l.entry_type === "DEBIT");
    const hasCredit = lines.some((l) => l.entry_type === "CREDIT");

    if (!hasDebit || !hasCredit) {
      toast.add({
        type: "error",
        description: "Rule must contain at least one DEBIT and one CREDIT line.",
      });
      return;
    }

    setIsSubmitting(true);

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      rule_config: { lines },
    };

    try {
      if (isEdit && initialData?.id) {
        await apiFetch(`/rules/${initialData.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        toast.add({ type: "success", description: "Rule updated successfully." });
      } else {
        await apiFetch("/rules", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        toast.add({ type: "success", description: "Rule created successfully." });
      }

      router.push("/admin/rules");
      router.refresh();
    } catch (err: any) {
      toast.add({
        type: "error",
        description: err.message || "Failed to save accounting rule.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl mx-auto pb-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => router.push("/admin/rules")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {isEdit ? `Edit Rule: ${initialData?.name}` : "Create Accounting Rule"}
            </h1>
            <p className="text-xs text-muted-foreground">
              Configure multi-account posting rules for automated journal entries.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/admin/rules")}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {isEdit ? "Update Rule" : "Save Rule"}
          </Button>
        </div>
      </div>

      {/* Basic Metadata */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold">Rule Definition</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="text-xs font-medium">Rule Name / Code</label>
            <Input
              placeholder="e.g. ROUTE_SALES_SPLIT_POSTING"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium">Description</label>
            <Input
              placeholder="e.g. Split posting for cash, net revenue, and VAT"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSubmitting}
            />
          </div>
        </CardContent>
      </Card>

      {/* Dynamic Lines Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-sm font-semibold">
              Split Transaction Posting Lines
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Define unlimited debit and credit entries mapped to transaction fields.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddLine}
            className="gap-1 text-xs"
          >
            <Plus className="h-3.5 w-3.5" /> Add Line
          </Button>
        </CardHeader>

        <CardContent className="space-y-3">
          {lines.map((line, idx) => {
            const selectedAccount = accounts.find((a) => a.id === line.account_id);

            return (
              <div
                key={idx}
                className="grid grid-cols-12 gap-2 items-center p-3 rounded-lg border bg-slate-50/50"
              >
                {/* Entry Type */}
                <div className="col-span-12 sm:col-span-2">
                  <select
                    value={line.entry_type}
                    onChange={(e) =>
                      handleLineChange(
                        idx,
                        "entry_type",
                        e.target.value as "DEBIT" | "CREDIT"
                      )
                    }
                    className={cn(
                      "w-full h-9 px-2 text-xs font-bold rounded-md border outline-none cursor-pointer",
                      line.entry_type === "DEBIT"
                        ? "bg-blue-50 border-blue-200 text-blue-700"
                        : "bg-amber-50 border-amber-200 text-amber-700"
                    )}
                  >
                    <option value="DEBIT">DEBIT</option>
                    <option value="CREDIT">CREDIT</option>
                  </select>
                </div>

                {/* Account Combobox */}
                <div className="col-span-12 sm:col-span-4">
                  <Popover
                    open={openComboboxIndex === idx}
                    onOpenChange={(open: any) =>
                      setOpenComboboxIndex(open ? idx : null)
                    }
                  >
                    <PopoverTrigger >
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={openComboboxIndex === idx}
                        className="w-full justify-between h-9 text-xs font-normal bg-background"
                        disabled={isLoadingAccounts}
                      >
                        {isLoadingAccounts ? (
                          <span className="flex items-center gap-1.5 text-muted-foreground">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Loading...
                          </span>
                        ) : selectedAccount ? (
                          <span className="font-mono truncate">
                            <strong>{selectedAccount.code}</strong> - {selectedAccount.name}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">
                            Select account...
                          </span>
                        )}
                        <ChevronsUpDown className="ml-1 h-3.5 w-3.5 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>

                    <PopoverContent className="w-[320px] p-0" align="start">
                      <Command>
                        <CommandInput
                          placeholder="Search account code or name..."
                          className="h-8 text-xs"
                        />
                        <CommandList>
                          <CommandEmpty className="py-2 text-center text-xs text-muted-foreground">
                            No account found.
                          </CommandEmpty>
                          <CommandGroup className="max-h-60 overflow-y-auto">
                            {accounts.map((acc) => (
                              <CommandItem
                                key={acc.id}
                                value={`${acc.code} ${acc.name}`}
                                onSelect={() => {
                                  handleLineChange(idx, "account_id", acc.id);
                                  setOpenComboboxIndex(null);
                                }}
                                className="text-xs font-mono flex items-center justify-between cursor-pointer"
                              >
                                <span>
                                  <strong>{acc.code}</strong> - {acc.name}
                                </span>
                                <Check
                                  className={cn(
                                    "ml-auto h-3.5 w-3.5",
                                    line.account_id === acc.id
                                      ? "opacity-100"
                                      : "opacity-0"
                                  )}
                                />
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Amount Field Mapping */}
                <div className="col-span-12 sm:col-span-3">
                  <Input
                    list={`amount-fields-${idx}`}
                    placeholder="Field e.g. gross_amount"
                    value={line.amount_field}
                    onChange={(e) =>
                      handleLineChange(idx, "amount_field", e.target.value)
                    }
                    className="h-9 text-xs font-mono"
                    required
                  />
                  <datalist id={`amount-fields-${idx}`}>
                    {DEFAULT_AMOUNT_FIELDS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </datalist>
                </div>

                {/* Optional Line Description */}
                <div className="col-span-10 sm:col-span-2">
                  <Input
                    placeholder="Memo (optional)"
                    value={line.description || ""}
                    onChange={(e) =>
                      handleLineChange(idx, "description", e.target.value)
                    }
                    className="h-9 text-xs"
                  />
                </div>

                {/* Delete Line */}
                <div className="col-span-2 sm:col-span-1 flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveLine(idx)}
                    className="h-8 w-8 text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </form>
  );
}