"use client";
import { useState } from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { useTenant, useUpdateTenant } from "@/hooks/tenant/use-tenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { LoadingState } from "@/components/loading-state";
import { getApiErrorMessage } from "@/lib/utils";

export default function SettingsPage() {
  const { data: session } = useSession();
  const { data: tenant, isLoading } = useTenant();
  const update = useUpdateTenant();
  const isAdmin = session?.user?.role === "ADMIN";

  const [name, setName] = useState("");
  const [logoUrl, setLogoUrl] = useState("");

  // Seed the editable fields when a fresh tenant arrives, then let the user override.
  // Done during render via a "previous value" marker (not an effect) so there's no
  // setState-in-effect cascade — React adopts the new state on the same render.
  const [seededId, setSeededId] = useState<string | undefined>(undefined);
  if (tenant && tenant.id !== seededId) {
    setSeededId(tenant.id);
    setName(tenant.name);
    setLogoUrl(tenant.logoUrl ?? "");
  }

  async function onSave() {
    try {
      await update.mutateAsync({ name, logoUrl: logoUrl || null });
      toast.success("Tenant updated");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update tenant"));
    }
  }

  return (
    <div className="max-w-lg space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground">Your loyalty program’s identity</p>
      </div>

      {isLoading && <LoadingState />}

      {tenant && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="flex items-center gap-3">
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt="logo"
                width={48}
                height={48}
                className="h-12 w-12 rounded object-cover"
              />
            ) : (
              <div className="h-12 w-12 rounded bg-muted" />
            )}
            <span className="text-sm text-muted-foreground">{tenant.slug}</span>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="name">Program name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!isAdmin}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="logoUrl">Logo URL</Label>
            <Input
              id="logoUrl"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://…"
              disabled={!isAdmin}
            />
          </div>
          {isAdmin ? (
            <Button onClick={onSave} disabled={update.isPending}>
              {update.isPending && <Spinner className="mr-2" />} Save
            </Button>
          ) : (
            <p className="text-xs text-muted-foreground">Only admins can edit tenant settings.</p>
          )}
        </div>
      )}
    </div>
  );
}
