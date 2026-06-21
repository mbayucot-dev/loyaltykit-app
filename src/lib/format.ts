import { format, isValid, parseISO } from "date-fns";

/** "2024-06-15" / ISO string → "Jun 15, 2024". Returns "—" for empty/invalid input. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = parseISO(iso);
  return isValid(d) ? format(d, "MMM d, yyyy") : "—";
}

/** ISO string → "Jun 15, 2024, 3:04 PM". Returns "—" for empty/invalid input. */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = parseISO(iso);
  return isValid(d) ? format(d, "MMM d, yyyy, h:mm a") : "—";
}

/** ISO string → "3:04 PM" (time only). Returns "—" for empty/invalid input. */
export function formatTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = parseISO(iso);
  return isValid(d) ? format(d, "h:mm a") : "—";
}

/** Compact points label, e.g. 1500 → "1,500 pts". */
export function formatPoints(value: number): string {
  return `${value.toLocaleString()} pts`;
}
