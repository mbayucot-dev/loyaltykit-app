import { Badge } from "@/components/ui/badge";

type BadgeVariant = "default" | "secondary" | "outline" | "destructive";

// Maps the loyalty-domain statuses to a Badge variant. Campaign lifecycle
// (DRAFT/ACTIVE/PAUSED/ENDED) plus transaction outcome (ISSUED/FAILED).
const STATUS_VARIANT: Record<string, BadgeVariant> = {
  DRAFT: "outline",
  ACTIVE: "default",
  PAUSED: "secondary",
  ENDED: "destructive",
  ISSUED: "default",
  FAILED: "destructive",
};

interface StatusBadgeProps {
  // Canonical status key (e.g. "ACTIVE"); drives the variant lookup.
  status: string;
  // Optional human label to render instead of the raw key (e.g. "Active").
  label?: string;
  className?: string;
}

/** Status chip with a small status→variant map. Unknown statuses fall back to "secondary". */
export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  return (
    <Badge variant={STATUS_VARIANT[status] ?? "secondary"} className={className}>
      {label ?? status}
    </Badge>
  );
}
