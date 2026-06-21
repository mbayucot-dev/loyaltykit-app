import type { ReactNode } from "react";

interface EmptyStateProps {
  // Optional decorative icon shown above the text (e.g. a lucide icon).
  icon?: ReactNode;
  title?: string;
  message: string;
  // Optional CTA slot (e.g. a "New X" button) shown below the message.
  action?: ReactNode;
}

/** Centered placeholder for empty lists/grids. Quiet by default, with an optional CTA. */
export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted-foreground">
      {icon && <div className="text-muted-foreground">{icon}</div>}
      {title && <p className="font-medium text-foreground">{title}</p>}
      <p>{message}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
