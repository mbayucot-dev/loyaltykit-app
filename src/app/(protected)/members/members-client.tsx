"use client";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { useMembers, useDeleteMember } from "@/hooks/members/use-members";
import { useAbility } from "@/hooks/abilities/use-ability";
import { MemberModal } from "@/components/members/member-modal";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataGrid } from "@/components/data-grid";
import { PageHeader } from "@/components/page-header";
import { RowActions, type RowAction } from "@/components/row-actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingState } from "@/components/loading-state";
import { ErrorState } from "@/components/error-state";
import { getApiErrorMessage } from "@/lib/utils";
import { formatPoints } from "@/lib/format";
import { MONTHS, type Member } from "@/types";

export default function MembersPage() {
  const { ability } = useAbility();
  const canCreate = ability.can("create", "Member");
  const canUpdate = ability.can("update", "Member");
  const canDelete = ability.can("delete", "Member");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const { data, isLoading, isFetching, isError } = useMembers({
    page,
    search,
    sort: sorting[0]?.id,
    dir: sorting[0] ? (sorting[0].desc ? "desc" : "asc") : undefined,
  });

  const [editing, setEditing] = useState<Member | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Member | null>(null);
  const del = useDeleteMember();

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await del.mutateAsync(deleting.id);
      toast.success("Member deleted");
      setDeleting(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to delete member"));
    }
  }

  const columns = useMemo<ColumnDef<Member, unknown>[]>(
    () => [
      {
        accessorKey: "refCode",
        header: "Ref",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">{row.original.refCode}</span>
        ),
      },
      {
        id: "firstName",
        header: "Name",
        accessorFn: (m) => [m.firstName, m.lastName].filter(Boolean).join(" "),
        cell: ({ row }) => {
          const m = row.original;
          return (
            <span className="font-medium">
              {[m.firstName, m.lastName].filter(Boolean).join(" ") || "—"}
            </span>
          );
        },
      },
      {
        accessorKey: "email",
        header: "Email",
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.email}</span>,
      },
      {
        id: "birthMonth",
        header: "Birth month",
        enableSorting: false,
        cell: ({ row }) => MONTHS[row.original.birthMonth - 1],
      },
      {
        accessorKey: "pointsBalance",
        header: "Points",
        cell: ({ row }) => (
          <Badge variant="secondary">{formatPoints(row.original.pointsBalance)}</Badge>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const m = row.original;
          const actions: RowAction[] = [];
          if (canUpdate)
            actions.push({ label: "Edit", icon: Pencil, onSelect: () => setEditing(m) });
          if (canDelete)
            actions.push({
              label: "Delete",
              icon: Trash2,
              variant: "destructive",
              onSelect: () => setDeleting(m),
            });
          return (
            <div className="flex justify-end">
              <RowActions actions={actions} ariaLabel={`Actions for ${m.email}`} />
            </div>
          );
        },
      },
    ],
    [canUpdate, canDelete],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Members"
        description={
          <>The loyalty audience that receives rewards{data && <> · {data.total} total</>}</>
        }
        actions={
          canCreate && (
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> New Member
            </Button>
          )
        }
      />

      {isLoading && <LoadingState />}
      {isError && <ErrorState message="Failed to load members" />}

      <DataGrid
        columns={columns}
        data={data?.data ?? []}
        loading={isLoading}
        searchPlaceholder="Search members by name, email…"
        emptyMessage="No members yet."
        emptyAction={
          canCreate ? (
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> New Member
            </Button>
          ) : undefined
        }
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        sorting={sorting}
        onSortingChange={(u) => {
          setSorting(u);
          setPage(1);
        }}
        pagination={{
          page,
          pageCount: Math.ceil((data?.total ?? 0) / (data?.limit ?? 20)),
          total: data?.total ?? 0,
          pageSize: data?.limit ?? 20,
          isFetching,
          onPageChange: setPage,
        }}
      />

      <MemberModal mode="create" open={creating} onClose={() => setCreating(false)} />
      {editing && (
        <MemberModal
          mode="edit"
          member={editing}
          open={!!editing}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title="Delete member?"
        description={deleting ? `${deleting.email} and their reward history will be removed.` : ""}
        pending={del.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
