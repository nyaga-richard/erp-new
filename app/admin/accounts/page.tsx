"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { toast } from "@/components/ui/toast";

import {
  BookOpen,
  CheckCircle2,
  CircleDollarSign,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  GitBranch,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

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

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from "@/components/ui/field";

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

export interface Account {
  id: number;
  company_id: number;

  account_code: string;
  account_name: string;

  parent_account_id: number | null;

  account_type:
    | "ASSET"
    | "LIABILITY"
    | "EQUITY"
    | "REVENUE"
    | "EXPENSE";

  normal_balance: "DEBIT" | "CREDIT";

  is_control_account: boolean;
  is_postable: boolean;
  is_active: boolean;

  description?: string | null;

  created_at?: string;
  updated_at?: string;
}

type AccountNode = Account & {
  children: AccountNode[];
};

const ACCOUNT_TYPES = [
  "ASSET",
  "LIABILITY",
  "EQUITY",
  "REVENUE",
  "EXPENSE",
] as const;

const NORMAL_BALANCES = [
  "DEBIT",
  "CREDIT",
] as const;

/**
 * Convert the flat API response into a tree.
 */
function buildAccountTree(
  accounts: Account[]
): AccountNode[] {
  const nodeMap = new Map<number, AccountNode>();

  accounts.forEach((account) => {
    nodeMap.set(account.id, {
      ...account,
      children: [],
    });
  });

  const roots: AccountNode[] = [];

  accounts.forEach((account) => {
    const node = nodeMap.get(account.id);

    if (!node) return;

    if (
      account.parent_account_id !== null &&
      account.parent_account_id !== undefined
    ) {
      const parent = nodeMap.get(
        Number(account.parent_account_id)
      );

      if (parent) {
        parent.children.push(node);
      } else {
        /**
         * If the parent does not exist in the returned
         * dataset, treat the account as a root.
         */
        roots.push(node);
      }
    } else {
      roots.push(node);
    }
  });

  const sortNodes = (nodes: AccountNode[]) => {
    nodes.sort((a, b) =>
      String(a.account_code).localeCompare(
        String(b.account_code),
        undefined,
        { numeric: true }
      )
    );

    nodes.forEach((node) => {
      sortNodes(node.children);
    });
  };

  sortNodes(roots);

  return roots;
}

/**
 * Count every node in a subtree (used for folder badge counts).
 */
function countNodes(nodes: AccountNode[]): number {
  return nodes.reduce(
    (sum, node) => sum + 1 + countNodes(node.children),
    0
  );
}

export default function AccountsPage() {
  const router = useRouter();

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [expandedAccounts, setExpandedAccounts] =
    useState<Set<number>>(new Set());

  // Folder (account type) collapse state — mirrors the
  // permissions page's category folders.
  const [expandedFolders, setExpandedFolders] =
    useState<Record<string, boolean>>({});

  const [createOpen, setCreateOpen] = useState(false);

  const [editingAccount, setEditingAccount] =
    useState<Account | null>(null);

  const [toggleAccount, setToggleAccount] =
    useState<Account | null>(null);

  const [deleteAccount, setDeleteAccount] =
    useState<Account | null>(null);

  const [actionLoadingId, setActionLoadingId] =
    useState<number | null>(null);

  const [isSaving, setIsSaving] = useState(false);

  /**
   * -------------------------------------------------------
   * Fetch accounts
   * -------------------------------------------------------
   */

const fetchAccounts = async () => {
    try {
      setIsLoading(true);

      const fetched = await apiFetch<Account[]>(
        "/chart-of-accounts"
      );

      const rawList = Array.isArray(fetched) ? fetched : [];

      /**
       * IMPORTANT: the API returns id / parent_account_id /
       * company_id as STRINGS (Postgres BIGINT columns are
       * serialized as strings by node-postgres). If we don't
       * coerce these to numbers here, every id comparison
       * downstream (Map lookups in buildAccountTree, ===
       * checks, etc.) silently fails and every account is
       * treated as a root with no children — the tree
       * flattens even though the data and the nesting logic
       * are both correct.
       */
      const list: Account[] = rawList.map((account: any) => ({
        ...account,
        id: Number(account.id),
        company_id: Number(account.company_id),
        parent_account_id:
          account.parent_account_id === null ||
          account.parent_account_id === undefined ||
          account.parent_account_id === ""
            ? null
            : Number(account.parent_account_id),
      }));

      setAccounts(list);

      // Expand every account-type folder by default when
      // accounts first load (same pattern as the permissions
      // page expanding every category by default).
      setExpandedFolders((prev) => {
        const next = { ...prev };

        ACCOUNT_TYPES.forEach((type) => {
          if (!(type in next)) {
            next[type] = true;
          }
        });

        return next;
      });
    } catch (error: any) {
      console.error(
        "Failed to fetch accounts:",
        error
      );

      toast.add({
        type: "error",
        title: "Error",
        description:
          error?.message ||
          "Failed to fetch chart of accounts.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  /**
   * -------------------------------------------------------
   * Build hierarchy
   * -------------------------------------------------------
   */

  const accountTree = useMemo(
    () => buildAccountTree(accounts),
    [accounts]
  );

  /**
   * -------------------------------------------------------
   * Filtering
   * -------------------------------------------------------
   */

  const filteredAccounts = useMemo(() => {
    const query =
      searchQuery.trim().toLowerCase();

    if (!query && typeFilter === "all") {
      return accounts;
    }

    return accounts.filter((account) => {
      const matchesQuery =
        !query ||
        String(account.account_code)
          .toLowerCase()
          .includes(query) ||
        String(account.account_name)
          .toLowerCase()
          .includes(query) ||
        String(account.description ?? "")
          .toLowerCase()
          .includes(query);

      const matchesType =
        typeFilter === "all" ||
        account.account_type === typeFilter;

      const isActive =
        account.is_active !== false;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" &&
          isActive) ||
        (statusFilter === "inactive" &&
          !isActive);

      return (
        matchesQuery &&
        matchesType &&
        matchesStatus
      );
    });
  }, [
    accounts,
    searchQuery,
    typeFilter,
    statusFilter,
  ]);

  /**
   * Rebuild the tree after filtering.
   *
   * When searching for a child account, its parents
   * are also included so that the hierarchy remains
   * understandable.
   */
  const filteredTree = useMemo(() => {
    const visibleIds = new Set(
      filteredAccounts.map(
        (account) => account.id
      )
    );

    if (
      !searchQuery.trim() &&
      typeFilter === "all" &&
      statusFilter === "all"
    ) {
      return accountTree;
    }

    const includeWithParents = new Set(
      visibleIds
    );

    filteredAccounts.forEach((account) => {
      let parentId =
        account.parent_account_id;

      while (
        parentId !== null &&
        parentId !== undefined
      ) {
        includeWithParents.add(
          Number(parentId)
        );

        const parent = accounts.find(
          (item) =>
            item.id === Number(parentId)
        );

        parentId =
          parent?.parent_account_id ??
          null;
      }
    });

    const buildFilteredTree = (
      nodes: AccountNode[]
    ): AccountNode[] => {
      return nodes
        .filter((node) =>
          includeWithParents.has(node.id)
        )
        .map((node) => ({
          ...node,
          children:
            buildFilteredTree(node.children),
        }));
    };

    return buildFilteredTree(accountTree);
  }, [
    accountTree,
    filteredAccounts,
    accounts,
    searchQuery,
    typeFilter,
    statusFilter,
  ]);

  /**
   * -------------------------------------------------------
   * Group root accounts into folders by account type
   * (same grouping pattern as the permissions page, which
   * buckets by the resource:action prefix).
   * -------------------------------------------------------
   */

  const groupedTree = useMemo(() => {
    const groups: Record<string, AccountNode[]> = {};

    filteredTree.forEach((node) => {
      const type = node.account_type;

      if (!groups[type]) {
        groups[type] = [];
      }

      groups[type].push(node);
    });

    return ACCOUNT_TYPES.filter(
      (type) => groups[type]?.length
    ).map((type) => ({
      type,
      accounts: groups[type],
      count: countNodes(groups[type]),
    }));
  }, [filteredTree]);

  /**
   * -------------------------------------------------------
   * Expand / collapse (individual account rows)
   * -------------------------------------------------------
   */

  const toggleExpanded = (id: number) => {
    setExpandedAccounts((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  const expandAll = () => {
    setExpandedAccounts(
      new Set(
        accounts.map(
          (account) => account.id
        )
      )
    );

    setExpandedFolders((prev) => {
      const next = { ...prev };
      ACCOUNT_TYPES.forEach((type) => {
        next[type] = true;
      });
      return next;
    });
  };

  const collapseAll = () => {
    setExpandedAccounts(new Set());

    setExpandedFolders((prev) => {
      const next = { ...prev };
      ACCOUNT_TYPES.forEach((type) => {
        next[type] = false;
      });
      return next;
    });
  };

  /**
   * -------------------------------------------------------
   * Expand / collapse (account-type folders)
   * -------------------------------------------------------
   */

  const toggleFolder = (type: string) => {
    setExpandedFolders((previous) => ({
      ...previous,
      [type]: !previous[type],
    }));
  };

  /**
   * Automatically expand the hierarchy when
   * searching.
   */
  useEffect(() => {
    if (
      searchQuery.trim() ||
      typeFilter !== "all" ||
      statusFilter !== "all"
    ) {
      expandAll();
    }
  }, [
    searchQuery,
    typeFilter,
    statusFilter,
  ]);

  /**
   * -------------------------------------------------------
   * Statistics
   * -------------------------------------------------------
   */

  const stats = useMemo(() => {
    const active = accounts.filter(
      (account) =>
        account.is_active !== false
    ).length;

    const postable = accounts.filter(
      (account) =>
        account.is_postable === true
    ).length;

    const control = accounts.filter(
      (account) =>
        account.is_control_account === true
    ).length;

    return {
      total: accounts.length,
      active,
      inactive:
        accounts.length - active,
      postable,
      control,
    };
  }, [accounts]);

  /**
   * -------------------------------------------------------
   * Parent account options
   * -------------------------------------------------------
   */

  const parentAccountOptions =
    useMemo(() => {
      return accounts
        .filter((account) => {
          if (
            editingAccount &&
            account.id ===
              editingAccount.id
          ) {
            return false;
          }

          return (
            account.is_active !== false
          );
        })
        .sort((a, b) =>
          String(
            a.account_code
          ).localeCompare(
            String(b.account_code),
            undefined,
            { numeric: true }
          )
        );
    }, [
      accounts,
      editingAccount,
    ]);

  /**
   * -------------------------------------------------------
   * Create
   * -------------------------------------------------------
   */

  const handleCreateAccount = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    const form = e.currentTarget;
    const formData = new FormData(form);

    setIsSaving(true);

    try {
      const parentValue = String(
        formData.get(
          "parentAccountId"
        ) || ""
      );

      const payload = {
        accountCode: String(
          formData.get("accountCode") ||
            ""
        ).trim(),

        accountName: String(
          formData.get("accountName") ||
            ""
        ).trim(),

        parentAccountId:
          parentValue &&
          parentValue !== "none"
            ? Number(parentValue)
            : null,

        accountType: String(
          formData.get("accountType") ||
            ""
        ),

        normalBalance: String(
          formData.get(
            "normalBalance"
          ) || ""
        ),

        isControlAccount:
          formData.get(
            "isControlAccount"
          ) === "on",

        isPostable:
          formData.get(
            "isPostable"
          ) === "on",

        description:
          String(
            formData.get(
              "description"
            ) || ""
          ).trim() || null,
      };

      await apiFetch("/chart-of-accounts", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      toast.add({
        type: "success",
        description:
          "Account created successfully.",
      });

      form.reset();
      setCreateOpen(false);

      await fetchAccounts();
    } catch (error: any) {
      toast.add({
        type: "error",
        description:
          error?.message ||
          "Failed to create account.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * -------------------------------------------------------
   * Update
   * -------------------------------------------------------
   */

  const handleUpdateAccount = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!editingAccount) return;

    const form = e.currentTarget;
    const formData = new FormData(form);

    setIsSaving(true);

    try {
      const parentValue = String(
        formData.get(
          "parentAccountId"
        ) || ""
      );

      const payload = {
        accountName: String(
          formData.get("accountName") ||
            ""
        ).trim(),

        parentAccountId:
          parentValue &&
          parentValue !== "none"
            ? Number(parentValue)
            : null,

        accountType: String(
          formData.get("accountType") ||
            ""
        ),

        normalBalance: String(
          formData.get(
            "normalBalance"
          ) || ""
        ),

        isControlAccount:
          formData.get(
            "isControlAccount"
          ) === "on",

        isPostable:
          formData.get(
            "isPostable"
          ) === "on",

        description:
          String(
            formData.get(
              "description"
            ) || ""
          ).trim() || null,
      };

      await apiFetch(
        `/chart-of-accounts/${editingAccount.id}`,
        {
          method: "PATCH",
          body: JSON.stringify(payload),
        }
      );

      toast.add({
        type: "success",
        description:
          "Account updated successfully.",
      });

      setEditingAccount(null);

      await fetchAccounts();
    } catch (error: any) {
      toast.add({
        type: "error",
        description:
          error?.message ||
          "Failed to update account.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * -------------------------------------------------------
   * Status
   * -------------------------------------------------------
   */

  const handleConfirmToggleActive =
    async () => {
      if (!toggleAccount) return;

      const current =
        toggleAccount.is_active !== false;

      setActionLoadingId(
        toggleAccount.id
      );

      try {
        await apiFetch(
          `/chart-of-accounts/${toggleAccount.id}/status`,
          {
            method: "PATCH",
            body: JSON.stringify({
              isActive: !current,
            }),
          }
        );

        toast.add({
          type: "success",
          description: `${toggleAccount.account_name} ${
            current
              ? "deactivated"
              : "activated"
          } successfully.`,
        });

        setToggleAccount(null);

        await fetchAccounts();
      } catch (error: any) {
        toast.add({
          type: "error",
          description:
            error?.message ||
            "Failed to change account status.",
        });
      } finally {
        setActionLoadingId(null);
      }
    };

  /**
   * -------------------------------------------------------
   * Delete
   * -------------------------------------------------------
   */

  const handleConfirmDelete =
    async () => {
      if (!deleteAccount) return;

      setActionLoadingId(
        deleteAccount.id
      );

      try {
        await apiFetch(
          `/chart-of-accounts/${deleteAccount.id}`,
          {
            method: "DELETE",
          }
        );

        toast.add({
          type: "success",
          description: `${deleteAccount.account_name} deleted successfully.`,
        });

        setDeleteAccount(null);

        await fetchAccounts();
      } catch (error: any) {
        toast.add({
          type: "error",
          description:
            error?.message ||
            "Failed to delete account.",
        });
      } finally {
        setActionLoadingId(null);
      }
    };

  /**
   * -------------------------------------------------------
   * Account Form
   * -------------------------------------------------------
   */

  const AccountForm = ({
    account,
    onSubmit,
  }: {
    account?: Account | null;

    onSubmit: (
      e: React.FormEvent<HTMLFormElement>
    ) => void;
  }) => {
    const isEdit = !!account;

    return (
      <FieldSet>
        <form onSubmit={onSubmit}>
          <FieldGroup>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="accountCode">
                  Account Code
                </FieldLabel>

                <Input
                  id="accountCode"
                  name="accountCode"
                  placeholder="1100"
                  defaultValue={
                    account?.account_code ||
                    ""
                  }
                  disabled={isEdit}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="accountName">
                  Account Name
                </FieldLabel>

                <Input
                  id="accountName"
                  name="accountName"
                  placeholder="Cash and Bank"
                  defaultValue={
                    account?.account_name ||
                    ""
                  }
                  required
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="accountType">
                  Account Type
                </FieldLabel>

                <Select
                  name="accountType"
                  defaultValue={
                    account?.account_type ||
                    "ASSET"
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Account type" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectGroup>
                      {ACCOUNT_TYPES.map(
                        (type) => (
                          <SelectItem
                            key={type}
                            value={type}
                          >
                            {type}
                          </SelectItem>
                        )
                      )}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="normalBalance">
                  Normal Balance
                </FieldLabel>

                <Select
                  name="normalBalance"
                  defaultValue={
                    account?.normal_balance ||
                    "DEBIT"
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Normal balance" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectGroup>
                      {NORMAL_BALANCES.map(
                        (balance) => (
                          <SelectItem
                            key={balance}
                            value={balance}
                          >
                            {balance}
                          </SelectItem>
                        )
                      )}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field>
              <FieldLabel htmlFor="parentAccountId">
                Parent Account
              </FieldLabel>

              <Select
                name="parentAccountId"
                defaultValue={
                  account?.parent_account_id
                    ? String(
                        account.parent_account_id
                      )
                    : "none"
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="No parent account" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="none">
                    No parent account
                  </SelectItem>

                  {parentAccountOptions.map(
                    (parent) => (
                      <SelectItem
                        key={parent.id}
                        value={String(
                          parent.id
                        )}
                      >
                        {parent.account_code} —{" "}
                        {parent.account_name}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
            </Field>

            <Field>
              <FieldLabel htmlFor="description">
                Description
              </FieldLabel>

              <Input
                id="description"
                name="description"
                placeholder="Account description"
                defaultValue={
                  account?.description ||
                  ""
                }
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field orientation="horizontal">
                <Switch
                  id="isControlAccount"
                  name="isControlAccount"
                  defaultChecked={
                    account?.is_control_account ===
                    true
                  }
                />

                <FieldLabel htmlFor="isControlAccount">
                  Control Account
                </FieldLabel>
              </Field>

              <Field orientation="horizontal">
                <Switch
                  id="isPostable"
                  name="isPostable"
                  defaultChecked={
                    account
                      ? account.is_postable ===
                        true
                      : true
                  }
                />

                <FieldLabel htmlFor="isPostable">
                  Postable Account
                </FieldLabel>
              </Field>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={isSaving}
              >
                {isSaving ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isEdit
                      ? "Updating..."
                      : "Creating..."}
                  </>
                ) : isEdit ? (
                  "Update Account"
                ) : (
                  "Create Account"
                )}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </FieldSet>
    );
  };

  /*
   * -------------------------------------------------------
   * Recursive tree row — children render nested INSIDE
   * the parent's container, with connector lines, instead
   * of as flat indented rows.
   * -------------------------------------------------------
   */

  const AccountTreeRow = ({
    account,
    level,
    isLast = true,
  }: {
    account: AccountNode;
    level: number;
    isLast?: boolean;
  }) => {
    const hasChildren =
      account.children.length > 0;

    const expanded =
      expandedAccounts.has(account.id);

    const isLoading =
      actionLoadingId === account.id;

    return (
      <div className="relative">
        <div
          className={`
            group relative grid grid-cols-[minmax(220px,2fr)_120px_120px_220px_100px_50px]
            items-center border-b
            px-4 py-3
            transition-colors
            hover:bg-muted/40
            ${!account.is_active ? "opacity-60" : ""}
          `}
        >
          {/* Account */}
          <div
            className="flex min-w-0 items-center"
            style={{
              paddingLeft: `${level * 24}px`,
            }}
          >
            {/* Tree connector lines */}
            {level > 0 && (
              <span
                className="pointer-events-none absolute top-0 bottom-0 border-l border-muted-foreground/20"
                style={{
                  left: `${(level - 1) * 24 + 26}px`,
                  height: isLast ? "50%" : "100%",
                }}
              />
            )}
            {level > 0 && (
              <span
                className="pointer-events-none absolute border-t border-muted-foreground/20"
                style={{
                  left: `${(level - 1) * 24 + 26}px`,
                  top: "50%",
                  width: "18px",
                }}
              />
            )}

            <div className="mr-2 w-5 shrink-0">
              {hasChildren ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() =>
                    toggleExpanded(account.id)
                  }
                >
                  {expanded ? (
                    <FolderOpen className="h-4 w-4 text-amber-500" />
                  ) : (
                    <Folder className="h-4 w-4 text-amber-500" />
                  )}
                </Button>
              ) : (
                <span className="block h-6 w-6" />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm text-muted-foreground">
                  {account.account_code}
                </span>

                <span
                  className={
                    level === 0
                      ? "font-semibold"
                      : "font-medium"
                  }
                >
                  {account.account_name}
                </span>

                {hasChildren && (
                  <span className="text-xs text-muted-foreground">
                    ({account.children.length})
                  </span>
                )}
              </div>

              {account.description && (
                <p className="truncate text-xs text-muted-foreground">
                  {account.description}
                </p>
              )}
            </div>
          </div>

          {/* Type */}
          <div>
            <Badge variant="outline">
              {account.account_type}
            </Badge>
          </div>

          {/* Normal balance */}
          <div>
            <span
              className={
                account.normal_balance === "DEBIT"
                  ? "font-medium text-blue-600"
                  : "font-medium text-emerald-600"
              }
            >
              {account.normal_balance}
            </span>
          </div>

          {/* Classification */}
          <div className="flex flex-wrap gap-1">
            {account.is_control_account && (
              <Badge variant="outline" className="gap-1">
                <ShieldCheck className="h-3 w-3" />
                Control
              </Badge>
            )}

            {account.is_postable ? (
              <Badge variant="secondary">Postable</Badge>
            ) : (
              <Badge variant="outline">Non-postable</Badge>
            )}
          </div>

          {/* Status */}
          <div>
            <Badge
              variant={
                account.is_active !== false
                  ? "secondary"
                  : "outline"
              }
            >
              {account.is_active !== false
                ? "Active"
                : "Inactive"}
            </Badge>
          </div>

          {/* Actions */}
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  disabled={isLoading}
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={() =>
                    router.push(
                      `/admin/accounts/${account.id}`
                    )
                  }
                >
                  View
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={() =>
                    setEditingAccount(account)
                  }
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={() =>
                    setToggleAccount(account)
                  }
                >
                  <Power className="mr-2 h-4 w-4" />

                  {account.is_active !== false
                    ? "Deactivate"
                    : "Activate"}
                </DropdownMenuItem>

                {!account.is_control_account && (
                  <>
                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() =>
                        setDeleteAccount(account)
                      }
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Children render nested inside the parent's block */}
        {hasChildren && expanded && (
          <div className="bg-muted/10">
            {account.children.map((child, index) => (
              <AccountTreeRow
                key={child.id}
                account={child}
                level={level + 1}
                isLast={
                  index === account.children.length - 1
                }
              />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Chart of Accounts
            </h1>

            <p className="text-sm text-muted-foreground">
              Manage your hierarchical accounting
              structure and ledger accounts.
            </p>
          </div>

          <Dialog
            open={createOpen}
            onOpenChange={setCreateOpen}
          >
            <DialogTrigger >
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Add Account
              </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  Create Account
                </DialogTitle>

                <DialogDescription>
                  Create an account and optionally place
                  it under an existing parent account.
                </DialogDescription>
              </DialogHeader>

              <AccountForm
                onSubmit={
                  handleCreateAccount
                }
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-primary/10 p-2">
                <BookOpen className="h-5 w-5 text-primary" />
              </div>

              <div>
                <p className="text-2xl font-semibold">
                  {stats.total}
                </p>
                <p className="text-xs text-muted-foreground">
                  Total Accounts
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
                <p className="text-2xl font-semibold">
                  {stats.active}
                </p>
                <p className="text-xs text-muted-foreground">
                  Active
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-zinc-500/10 p-2">
                <XCircle className="h-5 w-5 text-zinc-500" />
              </div>

              <div>
                <p className="text-2xl font-semibold">
                  {stats.inactive}
                </p>
                <p className="text-xs text-muted-foreground">
                  Inactive
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-blue-500/10 p-2">
                <CircleDollarSign className="h-5 w-5 text-blue-600" />
              </div>

              <div>
                <p className="text-2xl font-semibold">
                  {stats.postable}
                </p>
                <p className="text-xs text-muted-foreground">
                  Postable
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <div className="rounded-lg bg-violet-500/10 p-2">
                <GitBranch className="h-5 w-5 text-violet-600" />
              </div>

              <div>
                <p className="text-2xl font-semibold">
                  {stats.control}
                </p>
                <p className="text-xs text-muted-foreground">
                  Control Accounts
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Toolbar */}
        <Card>
          <CardContent className="space-y-4 p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-1 flex-col gap-3 sm:flex-row">
                <Input
                  value={searchQuery}
                  onChange={(e) =>
                    setSearchQuery(
                      e.target.value
                    )
                  }
                  placeholder="Search account code, name..."
                  className="sm:max-w-sm"
                />

                <Select
                  value={typeFilter}
                  onValueChange={(value) =>
                    setTypeFilter(value ?? "all")
                  }
                >
                  <SelectTrigger className="w-full sm:w-[180px]">
                    <SelectValue placeholder="Account type" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="all">
                      All types
                    </SelectItem>

                    {ACCOUNT_TYPES.map(
                      (type) => (
                        <SelectItem
                          key={type}
                          value={type}
                        >
                          {type}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>

                <Select
                  value={statusFilter}
                  onValueChange={(value) =>
                    setStatusFilter(value ?? "all")
                  }
                >
                  <SelectTrigger className="w-full sm:w-[160px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="all">
                      All statuses
                    </SelectItem>

                    <SelectItem value="active">
                      Active
                    </SelectItem>

                    <SelectItem value="inactive">
                      Inactive
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={expandAll}
                >
                  Expand All
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={collapseAll}
                >
                  Collapse All
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Hierarchical Account Tree, grouped into folders by account type */}
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : groupedTree.length === 0 ? (
          <Card className="overflow-hidden">
            <div className="flex min-h-48 items-center justify-center">
              <div className="text-center">
                <BookOpen className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />

                <p className="font-medium">
                  No accounts found
                </p>

                <p className="text-sm text-muted-foreground">
                  Try changing your search or
                  filters.
                </p>
              </div>
            </div>
          </Card>
        ) : (
          <div className="space-y-3">
            {groupedTree.map(({ type, accounts: typeAccounts, count }) => {
              const isExpanded = expandedFolders[type] ?? true;

              return (
                <Card key={type} className="overflow-hidden">
                  {/* Folder Header */}
                  <div
                    className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5 cursor-pointer select-none hover:bg-muted transition-colors"
                    onClick={() => toggleFolder(type)}
                  >
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 p-0 hover:bg-transparent"
                    >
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

                    <span className="font-semibold text-sm">
                      {type}
                    </span>

                    <span className="text-xs text-muted-foreground font-normal">
                      ({count})
                    </span>
                  </div>

                  {isExpanded && (
                    <>
                      {/* Column headers */}
                      <div className="grid grid-cols-[minmax(280px,2fr)_120px_120px_220px_100px_50px] items-center border-b bg-muted/20 px-4 py-2 text-xs font-medium text-muted-foreground">
                        <div>Account</div>
                        <div>Type</div>
                        <div>Normal Balance</div>
                        <div>Classification</div>
                        <div>Status</div>
                        <div />
                      </div>

                      {typeAccounts.map((account) => (
                        <AccountTreeRow
                          key={account.id}
                          account={account}
                          level={0}
                        />
                      ))}
                    </>
                  )}
                </Card>
              );
            })}
          </div>
        )}

        {/* Edit */}
        <Dialog
          open={!!editingAccount}
          onOpenChange={(open) => {
            if (!open) {
              setEditingAccount(null);
            }
          }}
        >
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                Edit Account
              </DialogTitle>

              <DialogDescription>
                Modify the account hierarchy and
                configuration.
              </DialogDescription>
            </DialogHeader>

            {editingAccount && (
              <AccountForm
                account={editingAccount}
                onSubmit={
                  handleUpdateAccount
                }
              />
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Status Confirmation */}
      <AlertDialog
        open={!!toggleAccount}
        onOpenChange={(open) => {
          if (!open) {
            setToggleAccount(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {toggleAccount?.is_active !==
              false
                ? "Deactivate"
                : "Activate"}{" "}
              {toggleAccount?.account_name}?
            </AlertDialogTitle>

            <AlertDialogDescription>
              {toggleAccount?.is_active !==
              false
                ? "This account will no longer be available for new transactions."
                : "This account will become available for transactions again."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleConfirmToggleActive
              }
              className={
                toggleAccount?.is_active !==
                false
                  ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  : ""
              }
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : toggleAccount?.is_active !==
                false ? (
                "Deactivate"
              ) : (
                "Activate"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteAccount}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteAccount(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete{" "}
              {deleteAccount?.account_code} —{" "}
              {deleteAccount?.account_name}?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This account cannot be deleted if it
              is referenced by journal entries,
              customers, suppliers, or other
              accounting records.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={
                handleConfirmDelete
              }
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {actionLoadingId !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Delete Account"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  );
}