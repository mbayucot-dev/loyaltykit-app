import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SpinnerProps {
  className?: string;
  size?: number;
}

export function Spinner({ className, size }: SpinnerProps) {
  return <Loader2 size={size} className={cn("h-4 w-4 animate-spin", className)} />;
}
