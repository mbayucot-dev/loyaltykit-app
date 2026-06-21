"use client";
import type { ComponentType } from "react";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface RowAction {
  label: string;
  // lucide icon component (e.g. Pencil); rendered at the standard menu-item size.
  icon?: ComponentType<{ className?: string }>;
  onSelect: () => void;
  variant?: "default" | "destructive";
  disabled?: boolean;
}

interface RowActionsProps {
  actions: RowAction[];
  // Trigger label for assistive tech, e.g. "Actions for jane@acme.io".
  ariaLabel?: string;
}

/** Reusable 3-dot row-action menu. Pass an array of items; destructive ones get the
 *  destructive color. Built on the shared DropdownMenu so menus look the same everywhere. */
export function RowActions({ actions, ariaLabel = "Open actions menu" }: RowActionsProps) {
  if (actions.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={ariaLabel}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <DropdownMenuItem
              key={action.label}
              disabled={action.disabled}
              onSelect={action.onSelect}
              className={cn(
                action.variant === "destructive" &&
                  "text-destructive focus:bg-destructive/10 focus:text-destructive",
              )}
            >
              {Icon && <Icon className="h-4 w-4" />}
              {action.label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
