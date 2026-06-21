"use client";
import { useSession } from "next-auth/react";
import { ChevronsUpDown, Plus, Check, Building2 } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useTenants } from "@/hooks/identity/use-tenants";
import { useSwitchTenant } from "@/hooks/identity/use-identity";
import { getApiErrorMessage } from "@/lib/utils";

export function TenantSwitcher() {
  const { isMobile } = useSidebar();
  const { data: session } = useSession();
  const { data: tenants = [] } = useTenants();
  const switchTenant = useSwitchTenant();

  const activeTenantId = session?.user?.tenantId;
  const active = tenants.find((t) => t.id === activeTenantId);
  const canSwitch = session?.user?.isPlatformAdmin && tenants.length > 1;

  async function handleSwitch(tenantId: string) {
    if (tenantId === activeTenantId) return;
    try {
      await switchTenant.mutateAsync(tenantId);
      const name = tenants.find((t) => t.id === tenantId)?.name;
      toast.success(`Switched to ${name}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to switch tenant"));
    }
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              disabled={!canSwitch || switchTenant.isPending}
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <Building2 className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">{active?.name ?? "—"}</span>
                <span className="truncate text-xs">
                  {session?.user?.isPlatformAdmin ? "Platform Admin" : "Tenant"}
                </span>
              </div>
              {canSwitch && <ChevronsUpDown className="ml-auto" />}
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          {canSwitch && (
            <DropdownMenuContent
              className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
              align="start"
              side={isMobile ? "bottom" : "right"}
              sideOffset={4}
            >
              <DropdownMenuLabel className="text-xs text-muted-foreground">
                Tenants
              </DropdownMenuLabel>
              {tenants.map((t) => (
                <DropdownMenuItem
                  key={t.id}
                  onClick={() => handleSwitch(t.id)}
                  className="gap-2 p-2"
                >
                  <div className="flex size-6 items-center justify-center rounded-sm border">
                    <Building2 className="size-4 shrink-0" />
                  </div>
                  {t.name}
                  {t.id === activeTenantId && <Check className="ml-auto size-4" />}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled className="gap-2 p-2 text-muted-foreground">
                <div className="flex size-6 items-center justify-center rounded-md border bg-background">
                  <Plus className="size-4" />
                </div>
                Add tenant
              </DropdownMenuItem>
            </DropdownMenuContent>
          )}
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
