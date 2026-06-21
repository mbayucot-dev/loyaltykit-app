import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  // Optional subtitle under the title (string or rich node, e.g. with a "· N total" suffix).
  description?: ReactNode;
  // Optional right-aligned slot, typically a primary action button.
  actions?: ReactNode;
}

/** Shared page title block: heading + optional description, with an optional actions slot. */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </div>
  );
}
