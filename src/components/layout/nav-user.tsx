"use client";
import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { toast } from "sonner";
import { ChevronsUpDown, LogOut, UserCog, UserMinus, BadgeCheck } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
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
import { useStopImpersonation } from "@/hooks/identity/use-identity";
import { getApiErrorMessage } from "@/lib/utils";
import { ImpersonateDialog } from "./impersonate-dialog";

function initials(name: string | null, email: string) {
  if (name)
    return name
      .split(" ")
      .map((p) => p[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  return email.slice(0, 2).toUpperCase();
}

export function NavUser() {
  const { isMobile } = useSidebar();
  const { data: session } = useSession();
  const stop = useStopImpersonation();
  const [impersonateOpen, setImpersonateOpen] = useState(false);

  const user = session?.user;
  if (!user) return null;

  // Impersonation is platform-admin-only (the API enforces it); gate the menu item to match.
  const isPlatformAdmin = user.isPlatformAdmin;
  const impersonating = user.impersonating;

  async function handleStop() {
    try {
      await stop.mutateAsync(undefined);
      toast.success("Stopped impersonating");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to stop"));
    }
  }

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarFallback className="rounded-lg">
                    {initials(user.name, user.email)}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">{user.name ?? user.email}</span>
                  <span className="truncate text-xs">{user.role}</span>
                </div>
                <ChevronsUpDown className="ml-auto size-4" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
              side={isMobile ? "bottom" : "right"}
              align="end"
              sideOffset={4}
            >
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                  <Avatar className="h-8 w-8 rounded-lg">
                    <AvatarFallback className="rounded-lg">
                      {initials(user.name, user.email)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-semibold">{user.name ?? user.email}</span>
                    <span className="truncate text-xs">{user.email}</span>
                  </div>
                </div>
              </DropdownMenuLabel>

              {impersonating && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-xs text-amber-600">
                    Impersonating · {user.actorEmail} is acting
                  </DropdownMenuLabel>
                </>
              )}

              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem disabled>
                  <BadgeCheck />
                  Account
                </DropdownMenuItem>
                {isPlatformAdmin && !impersonating && (
                  <DropdownMenuItem onClick={() => setImpersonateOpen(true)}>
                    <UserCog />
                    Impersonate user…
                  </DropdownMenuItem>
                )}
                {impersonating && (
                  // Keep the menu open while the mutation runs so the pending state stays visible.
                  <DropdownMenuItem
                    onSelect={(e) => {
                      e.preventDefault();
                      handleStop();
                    }}
                    disabled={stop.isPending}
                  >
                    {stop.isPending ? <Spinner /> : <UserMinus />}
                    Stop impersonating
                  </DropdownMenuItem>
                )}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/login" })}>
                <LogOut />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <ImpersonateDialog open={impersonateOpen} onClose={() => setImpersonateOpen(false)} />
    </>
  );
}
