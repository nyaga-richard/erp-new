"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Search, Bell, Sun, Moon, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CommandMenu } from "@/components/command-menu";

interface HeaderNavbarProps {
  onMobileMenuToggle?: () => void;
}

export function HeaderNavbar({ onMobileMenuToggle }: HeaderNavbarProps) {
  const { setTheme } = useTheme();
  const [open, setOpen] = React.useState(false);

  // Keyboard shortcut listener for Cmd+K / Ctrl+K
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b bg-background/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        {/* Left Side: Mobile Menu Button */}
        <div className="flex items-center gap-2 md:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={onMobileMenuToggle}
            aria-label="Toggle Navigation"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </div>

        {/* Middle: Global Search Trigger Button */}
        <div className="flex-1 max-w-md mx-auto">
          <Button 
            variant="outline"
            className="relative h-9 w-full justify-start text-sm text-muted-foreground sm:pr-12"
            onClick={() => setOpen(true)}
          >
            <Search className="mr-2 h-4 w-4" />
            <span className="inline-flex">Search everywhere...</span>
            <kbd className="pointer-events-none absolute right-1.5 top-2 hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
              <span className="text-xs">⌘</span>K
            </kbd>
          </Button>
        </div>

        {/* Right Side: Notifications & Dark Mode Toggle */}
        <div className="flex items-center gap-2">
          {/* Notifications Trigger */}
          <DropdownMenu>
            <DropdownMenuTrigger 
             className="relative inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-transparent bg-transparent transition-all hover:bg-muted hover:text-foreground">                <Bell className="h-5 w-5" />
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-destructive" />
                <span className="sr-only">Notifications</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <div className="flex items-center justify-between p-4 border-b">
                <span className="font-semibold text-sm">Notifications</span>
              </div>
              <div className="p-4 text-center text-sm text-muted-foreground">
                No new notifications
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Dark Mode Toggle */}
          <DropdownMenu>
            <DropdownMenuTrigger 
              className="relative inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-transparent bg-transparent transition-all hover:bg-muted hover:text-foreground">
                <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Toggle theme</span>
              
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setTheme("light")}>
                Light
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("dark")}>
                Dark
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme("system")}>
                System
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Global Command Palette Modal */}
      <CommandMenu open={open} onOpenChange={setOpen} />
    </>
  );
}