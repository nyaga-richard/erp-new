"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

interface PermissionLinkProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  permission?: string;
  children: React.ReactNode;
  fallbackAction?: () => void; // Optional custom callback when permission fails (e.g. toast notification)
}

export function PermissionLink({
  href,
  permission,
  children,
  fallbackAction,
  className,
  ...props
}: PermissionLinkProps) {
  const router = useRouter();
  const { hasPermission } = useAuth();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();

    // If permission requirement exists and user lacks it, prevent navigation
    if (permission && !hasPermission(permission)) {
      if (fallbackAction) {
        fallbackAction();
      }
      return; // Stops routing; user remains on the current page
    }

    router.push(href);
  };

  return (
    <a href={href} onClick={handleClick} className={className} {...props}>
      {children}
    </a>
  );
}