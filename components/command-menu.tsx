"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Users, Shield, Key } from "lucide-react";

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandMenu({
  open,
  onOpenChange,
}: CommandMenuProps) {
  const router = useRouter();
  const { hasPermission, isLoading } = useAuth();

  const searchItems = [
    {
      title: "Users Management",
      href: "/admin/users",
      icon: Users,
      permission: "manage_users",
    },
    {
      title: "Roles Management",
      href: "/admin/roles",
      icon: Shield,
      permission: "manage_roles",
    },
    {
      title: "Permissions Management",
      href: "/admin/permissions",
      icon: Key,
      permission: "manage_permissions",
    },
  ];

  const authorizedItems = searchItems.filter((item) =>
    hasPermission(item.permission)
  );

  const handleSelect = (href: string) => {
    onOpenChange(false);

    requestAnimationFrame(() => {
      router.push(href);
    });
  };

  if (isLoading) {
    return null;
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
    >
        <Command>
      <CommandInput placeholder="Type a command or search..." />

      <CommandList>
        <CommandEmpty>
          No results found.
        </CommandEmpty>

        <CommandGroup heading="System Navigation">
          {authorizedItems.map((item) => {
            const Icon = item.icon;

            return (
              <CommandItem
                key={item.href}
                value={item.title}
                onSelect={() => handleSelect(item.href)}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Icon className="h-4 w-4 text-muted-foreground" />

                <span>{item.title}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>
      </CommandList>
      </Command>
    </CommandDialog>
  );
}