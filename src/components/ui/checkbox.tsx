import * as React from "react";
import { cn } from "@/lib/utils";

// Lightweight native checkbox styled to match the design system; used for the
// campaign reward multi-select. (Radix checkbox isn't a dependency here.)
const Checkbox = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, ...props }, ref) => (
    <input
      type="checkbox"
      ref={ref}
      className={cn("h-4 w-4 rounded border-input accent-primary", className)}
      {...props}
    />
  ),
);
Checkbox.displayName = "Checkbox";

export { Checkbox };
