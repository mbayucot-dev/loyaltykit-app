"use client";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { ShieldCheck } from "lucide-react";
import type { ColumnDef } from "@tanstack/react-table";
import { useAbility } from "@/hooks/abilities/use-ability";
import { useStaff, useStaffCatalog, useUpdateRole, useSetGrants } from "@/hooks/staff/use-staff";
import { PermissionDialog } from "@/components/staff/permission-dialog";
import { DataGrid } from "@/components/data-grid";
import { PageHeader } from "@/components/page-header";
import { RowActions } from "@/components/row-actions";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadingState } from "@/components/loading-state";
import { ErrorState } from "@/components/error-state";
import { getApiErrorMessage } from "@/lib/utils";
import type { PermissionGrant, Role, StaffUser } from "@/types";

const ROLES: Role[] = ["ADMIN", "MANAGER", "MEMBER"];

export default function StaffPage() {
  const { ability, isLoading: abilityLoading } = useAbility();
  const canManage = ability.can("manage", "User");

  const { data: staff, isLoading: staffLoading, isError } = useStaff(canManage);
  const { data: catalog } = useStaffCatalog(canManage);
  const updateRole = useUpdateRole();
  const setGrants = useSetGrants();
  const [openFor, setOpenFor] = useState<string | null>(null);

  // useCallback keeps the columns memo stable across renders (it lists changeRole as a dep).
  const changeRole = useCallback(
    async (id: string, role: Role) => {
      try {
        await updateRole.mutateAsync({ id, role });
        toast.success("Role updated");
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Failed to update role"));
      }
    },
    [updateRole],
  );

  async function saveGrants(id: string, grants: PermissionGrant[]) {
    try {
      await setGrants.mutateAsync({ id, grants });
      toast.success("Permissions updated");
      setOpenFor(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to save permissions"));
    }
  }

  const columns = useMemo<ColumnDef<StaffUser, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => <span className="font-medium">{row.original.name ?? "—"}</span>,
      },
      {
        accessorKey: "email",
        header: "Email",
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.email}</span>,
      },
      {
        accessorKey: "role",
        header: "Role",
        cell: ({ row }) => {
          const u = row.original;
          return (
            <Select value={u.role} onValueChange={(v) => changeRole(u.id, v as Role)}>
              <SelectTrigger className="h-8 w-[140px]" aria-label={`Role for ${u.email}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        },
      },
      {
        id: "overrides",
        header: "Overrides",
        accessorFn: (u) => u.permissionGrants.length,
        cell: ({ row }) =>
          row.original.permissionGrants.length ? (
            <Badge variant="secondary">{row.original.permissionGrants.length}</Badge>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const u = row.original;
          return (
            <div className="flex justify-end">
              <RowActions
                ariaLabel={`Actions for ${u.email}`}
                actions={[
                  {
                    label: "Edit permissions",
                    disabled: !catalog,
                    onSelect: () => setOpenFor(u.id),
                  },
                ]}
              />
            </div>
          );
        },
      },
    ],
    [catalog, changeRole],
  );

  if (!abilityLoading && !canManage) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center text-muted-foreground">
        <ShieldCheck className="h-8 w-8" />
        <p>
          You don’t have permission to manage staff. Ask an admin for the “manage User” permission.
        </p>
      </div>
    );
  }

  const editing = staff?.find((u) => u.id === openFor) ?? null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Staff & Permissions"
        description="Assign roles and fine-tune per-user permission overrides (enforced with CASL)"
      />

      {staffLoading && <LoadingState message="Loading staff…" />}
      {isError && <ErrorState message="Failed to load staff" />}

      <DataGrid
        columns={columns}
        data={staff ?? []}
        loading={staffLoading}
        searchPlaceholder="Search staff by name, email…"
        emptyMessage="No staff yet."
      />

      {catalog && editing && (
        <PermissionDialog
          key={editing.id}
          open
          onOpenChange={(o) => {
            if (!o) setOpenFor(null);
          }}
          catalog={catalog}
          grants={editing.permissionGrants}
          pending={setGrants.isPending}
          onSave={(g) => saveGrants(editing.id, g)}
        />
      )}
    </div>
  );
}
