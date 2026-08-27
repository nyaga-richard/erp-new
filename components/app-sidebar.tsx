"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import {
  Shield,
  Users,
  Key,
  ChevronDown,
  LogOut,
  ChevronLeft,
  ChevronRight,
  User as UserIcon,
  LucideIcon,
  ChartBarStacked,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { PermissionLink } from "./ui/permission-link";

interface NavItem {
  title: string;
  href: string;
  icon: LucideIcon;
  permission?: string; // Required permission to access/see item
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

// Navigation structure grouped by functionality
const navigationGroups: NavGroup[] = [
  {
    title: "System Admin",
    items: [
      {
        title: "Users",
        href: "/admin/users",
        icon: Users,
        permission: "manage_users",
      },
      {
        title: "Roles",
        href: "/admin/roles",
        icon: Shield,
        permission: "manage_roles",
      },
      {
        title: "Permissions",
        href: "/admin/permissions",
        icon: Key,
        permission: "manage_permissions",
      },
      {
        title: "Tax Codes",
        href: "/admin/tax-codes",
        icon: Shield,
        permission: "manage_taxes",
      },
      {
        title: "Chart of Accounts",
        href: "/admin/accounts",
        icon: Shield,
        permission: "manage_accounts",
      },
      {
        title: "Rules",
        href: "/admin/rules",
        icon: Shield,
        permission: "manage_rules",
      },
      {
        title: "Companies",
        href: "/admin/companies",
        icon: Shield,
        permission: "manage_companies",
      },
            {
        title: "Acounting periods",
        href: "/admin/accounting-periods",
        icon: Shield,
        permission: "manage_companies",
      }
    ],
  },
  {
    title: "Customer Management",
    items: [
      {
        title: "Customers",
        href: "/admin/customers",
        icon: Users,
        permission: "manage_customers",
      }
    ]
  },
  {
    title: "Account Payables",
    items:[
      {
        title: "Suppliers",
        href: "/admin/suppliers",
        icon: Users,
        permission: "manage_suppliers",
      }
    ]
  },
  {
    title: "Inventory",
    items:[
      {
        title: "Product Categories",
        href: "/admin/product-categories",
        icon: ChartBarStacked,
        permission: "manage_suppliers",
      },
      {
        title: "Products",
        href: "/admin/products",
        icon: ChartBarStacked,
        permission: "manage_suppliers",
      }
    ]
  },

  {
    title: "Purchases",
    items:[
      {
        title: "Purchase Orders",
        href: "/admin/purchase-orders",
        icon: ChartBarStacked,
        permission: "manage_suppliers",
      }
    ]
  }

];

export function AppSidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [collapsedGroups, setCollapsedGroups] = React.useState<Record<string, boolean>>({});

  // Helper to check user permissions
  const hasPermission = (permission?: string) => {
    if (!permission) return true;
    if (!user) return false;
    // Supports user.permissions array or "admin" wildcard role
    return (
      user.role === "admin" ||
      (user.permissions && user.permissions.includes(permission))
    );
  };

  const toggleGroup = (groupTitle: string) => {
    setCollapsedGroups((prev) => ({
      ...prev,
      [groupTitle]: !prev[groupTitle],
    }));
  };

  // Filter groups and items based on permissions
  const authorizedGroups = navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => hasPermission(item.permission)),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <TooltipProvider>
      <aside
        className={cn(
          "relative flex flex-col border-r bg-background transition-all duration-300 ease-in-out h-screen sticky top-0 z-40",
          isCollapsed ? "w-16" : "w-64"
        )}
      >
        {/* Header / Brand */}
        <div className="flex h-16 items-center justify-between border-b px-4">
          <Link
            href="/admin/users"
            className={cn(
              "flex items-center gap-2 font-bold text-lg overflow-hidden transition-all",
              isCollapsed && "justify-center"
            )}
          >
            <Shield className="h-6 w-6 shrink-0 text-primary" />
            {!isCollapsed && <span className="truncate">RBAC Admin</span>}
          </Link>

          {/* Sidebar Collapse Toggle Button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden md:flex h-8 w-8 shrink-0"
            aria-label={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        {/* Navigation Section */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {authorizedGroups.map((group) => {
            const isGroupOpen = !collapsedGroups[group.title];

            return (
              <div key={group.title} className="space-y-1">
                {/* Group Header */}
                {!isCollapsed ? (
                  <button
                    onClick={() => toggleGroup(group.title)}
                    className="flex w-full items-center justify-between px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider hover:text-foreground transition-colors"
                  >
                    <span>{group.title}</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-200",
                        !isGroupOpen && "-rotate-90"
                      )}
                    />
                  </button>
                ) : (
                  <div className="h-px bg-border my-2" />
                )}

                {/* Group Links */}
                {(isGroupOpen || isCollapsed) && (
                  <nav className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = pathname === item.href;

                      const linkContent = (
                        <PermissionLink
                          href={item.href}
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors relative",
                            isActive
                              ? "bg-secondary text-secondary-foreground font-semibold"
                              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                            isCollapsed && "justify-center px-2"
                          )}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {!isCollapsed && <span className="truncate">{item.title}</span>}
                        </PermissionLink>
                      );

                      if (isCollapsed) {
                        return (
                          <Tooltip key={item.href}>
                            <TooltipTrigger>{linkContent}</TooltipTrigger>
                            <TooltipContent side="right" className="font-medium">
                              {item.title}
                            </TooltipContent>
                          </Tooltip>
                        );
                      }

                      return <React.Fragment key={item.href}>{linkContent}</React.Fragment>;
                    })}
                  </nav>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer / Active User & Logout */}
        {user && (
          <div className="border-t p-3 space-y-2">
            <div
              className={cn(
                "flex items-center gap-3 px-2 py-1.5 text-sm",
                isCollapsed && "justify-center px-0"
              )}
            >
              <UserIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
              {!isCollapsed && (
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="truncate font-medium text-xs text-foreground">
                    {user.email}
                  </span>
                  <span className="capitalize text-[10px] text-muted-foreground font-semibold">
                    {user.role}
                  </span>
                </div>
              )}
            </div>

            {isCollapsed ? (
              <Tooltip>
                <TooltipTrigger >
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={logout}
                    className="w-full h-9 justify-center"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">Logout</TooltipContent>
              </Tooltip>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
                className="w-full justify-start gap-2"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            )}
          </div>
        )}
      </aside>
    </TooltipProvider>
  );
}