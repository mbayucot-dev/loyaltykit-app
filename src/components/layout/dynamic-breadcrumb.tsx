"use client";
import { usePathname } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";

const LABELS: Record<string, string> = {
  members: "Members",
  rewards: "Rewards",
  campaigns: "Campaigns",
  transactions: "Transactions",
  settings: "Settings",
};

export function DynamicBreadcrumb() {
  const pathname = usePathname();
  const segment = pathname.split("/")[1] ?? "";
  const label = LABELS[segment] ?? "Dashboard";

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbPage>{label}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}
