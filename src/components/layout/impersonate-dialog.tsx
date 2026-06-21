"use client";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { UserCog } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { LoadingState } from "@/components/loading-state";
import { useTenantUsers } from "@/hooks/identity/use-tenant-users";
import { useImpersonate } from "@/hooks/identity/use-identity";
import { getApiErrorMessage } from "@/lib/utils";

interface ImpersonateDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ImpersonateDialog({ open, onClose }: ImpersonateDialogProps) {
  const { data: session } = useSession();
  const { data: users = [], isLoading } = useTenantUsers(open);
  const impersonate = useImpersonate();

  const selfId = session?.user?.id;

  async function handlePick(userId: string) {
    try {
      await impersonate.mutateAsync(userId);
      const email = users.find((u) => u.id === userId)?.email;
      toast.success(`Now viewing as ${email}`);
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to impersonate"));
    }
  }

  return (
    // Don't let Escape / overlay click / X close the dialog while a pick is in flight.
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v && !impersonate.isPending) onClose();
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        onEscapeKeyDown={(e) => {
          if (impersonate.isPending) e.preventDefault();
        }}
        onPointerDownOutside={(e) => {
          if (impersonate.isPending) e.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5" /> Impersonate a user
          </DialogTitle>
          <DialogDescription>
            View the app exactly as another user in this tenant. You can stop anytime.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1 py-2">
          {isLoading && (
            <div className="flex items-center justify-center py-6">
              <LoadingState />
            </div>
          )}
          {!isLoading &&
            users
              .filter((u) => u.id !== selfId)
              .map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handlePick(u.id)}
                  disabled={impersonate.isPending}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
                >
                  <span className="flex flex-col">
                    <span className="font-medium">{u.name ?? u.email}</span>
                    <span className="text-xs text-muted-foreground">{u.email}</span>
                  </span>
                  <Badge variant={u.role === "ADMIN" ? "default" : "secondary"}>{u.role}</Badge>
                </button>
              ))}
          {!isLoading && users.filter((u) => u.id !== selfId).length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No other users in this tenant.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
