"use client";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { UserMinus, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStopImpersonation } from "@/hooks/identity/use-identity";
import { getApiErrorMessage } from "@/lib/utils";

export function ImpersonationBanner() {
  const { data: session } = useSession();
  const stop = useStopImpersonation();

  if (!session?.user?.impersonating) return null;

  async function handleStop() {
    try {
      await stop.mutateAsync(undefined);
      toast.success("Stopped impersonating");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to stop"));
    }
  }

  return (
    <div className="flex items-center justify-between gap-2 bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-sm">
      <span className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
        <Eye className="h-4 w-4" />
        Viewing as <strong>{session.user.email}</strong>
        {session.user.actorEmail && (
          <span className="text-amber-600/80">· {session.user.actorEmail} is impersonating</span>
        )}
      </span>
      <Button size="sm" variant="outline" onClick={handleStop} disabled={stop.isPending}>
        <UserMinus className="h-4 w-4" /> Stop
      </Button>
    </div>
  );
}
