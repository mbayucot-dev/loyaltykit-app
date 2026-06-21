"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Users,
  Gift,
  Megaphone,
  Receipt,
  Settings,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { useAbility } from "@/hooks/abilities/use-ability";
import { useUnread } from "@/hooks/chat/use-chat";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar";
import { TenantSwitcher } from "./tenant-switcher";
import { NavUser } from "./nav-user";

const NAV = [
  { title: "Members", href: "/members", icon: Users },
  { title: "Rewards", href: "/rewards", icon: Gift },
  { title: "Campaigns", href: "/campaigns", icon: Megaphone },
  { title: "Transactions", href: "/transactions", icon: Receipt },
  { title: "Chat", href: "/chat", icon: MessageSquare },
  { title: "Settings", href: "/settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  const { ability } = useAbility();
  const { data: unread } = useUnread();
  const total = unread?.total ?? 0;

  // Staff admin tool only shows for users who can manage Users.
  const nav = ability.can("manage", "User")
    ? [...NAV, { title: "Staff", href: "/staff", icon: ShieldCheck }]
    : NAV;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <TenantSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Platform</SidebarGroupLabel>
          <SidebarMenu>
            {nav.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={pathname.startsWith(item.href)}
                  tooltip={item.title}
                >
                  <Link href={item.href}>
                    <item.icon />
                    <span>{item.title}</span>
                  </Link>
                </SidebarMenuButton>
                {item.href === "/chat" && total > 0 && <SidebarMenuBadge>{total}</SidebarMenuBadge>}
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <NavUser />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
