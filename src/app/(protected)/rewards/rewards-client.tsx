"use client";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Gift, Ticket } from "lucide-react";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { useRewards, useDeleteReward } from "@/hooks/rewards/use-rewards";
import { useAbility } from "@/hooks/abilities/use-ability";
import { RewardModal } from "@/components/rewards/reward-modal";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataGrid } from "@/components/data-grid";
import { PageHeader } from "@/components/page-header";
import { RowActions, type RowAction } from "@/components/row-actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingState } from "@/components/loading-state";
import { ErrorState } from "@/components/error-state";
import { getApiErrorMessage } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import type { Reward } from "@/types";

export default function RewardsPage() {
  const { ability } = useAbility();
  const canCreate = ability.can("create", "Reward");
  const canUpdate = ability.can("update", "Reward");
  const canDelete = ability.can("delete", "Reward");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const { data, isLoading, isFetching, isError } = useRewards({
    page,
    search,
    sort: sorting[0]?.id,
    dir: sorting[0] ? (sorting[0].desc ? "desc" : "asc") : undefined,
  });
  const [editing, setEditing] = useState<Reward | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Reward | null>(null);
  const del = useDeleteReward();

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await del.mutateAsync(deleting.id);
      toast.success("Reward deleted");
      setDeleting(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to delete reward"));
    }
  }

  const columns = useMemo<ColumnDef<Reward, unknown>[]>(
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
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <span className="flex items-center gap-2 font-medium">
            {row.original.type === "VOUCHER" ? (
              <Ticket className="h-4 w-4 text-muted-foreground" />
            ) : (
              <Gift className="h-4 w-4 text-muted-foreground" />
            )}
            {row.original.name}
          </span>
        ),
      },
      {
        accessorKey: "type",
        header: "Type",
        cell: ({ row }) => (
          <Badge variant={row.original.type === "VOUCHER" ? "default" : "secondary"}>
            {row.original.type}
          </Badge>
        ),
      },
      {
        id: "value",
        header: "Value",
        enableSorting: false,
        accessorFn: (r) =>
          r.type === "POINTS" ? `${r.pointsValue} points` : (r.voucherValue ?? ""),
        cell: ({ row }) => {
          const r = row.original;
          return (
            <span className="text-sm">
              {r.type === "POINTS" ? `${r.pointsValue} points` : r.voucherValue}
              {r.merchant && <span className="text-muted-foreground"> · {r.merchant}</span>}
            </span>
          );
        },
      },
      {
        id: "validity",
        header: "Validity",
        accessorFn: (r) => `${r.validFrom.slice(0, 10)} ${r.validTo.slice(0, 10)}`,
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {formatDate(row.original.validFrom)} → {formatDate(row.original.validTo)}
          </span>
        ),
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const r = row.original;
          const actions: RowAction[] = [];
          if (canUpdate)
            actions.push({ label: "Edit", icon: Pencil, onSelect: () => setEditing(r) });
          if (canDelete)
            actions.push({
              label: "Delete",
              icon: Trash2,
              variant: "destructive",
              onSelect: () => setDeleting(r),
            });
          return (
            <div className="flex justify-end">
              <RowActions actions={actions} ariaLabel={`Actions for ${r.name}`} />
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
        title="Rewards"
        description={
          <>Vouchers and points a campaign can grant{data && <> · {data.total} total</>}</>
        }
        actions={
          canCreate && (
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> New Reward
            </Button>
          )
        }
      />

      {isLoading && <LoadingState />}
      {isError && <ErrorState message="Failed to load rewards" />}

      <DataGrid
        columns={columns}
        data={data?.data ?? []}
        loading={isLoading}
        searchPlaceholder="Search rewards by name, merchant, ref…"
        emptyMessage="No rewards yet. Create one to get started."
        emptyAction={
          canCreate ? (
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" /> New Reward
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

      <RewardModal mode="create" open={creating} onClose={() => setCreating(false)} />
      {editing && (
        <RewardModal
          mode="edit"
          reward={editing}
          open={!!editing}
          onClose={() => setEditing(null)}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        title="Delete reward?"
        description={deleting ? `"${deleting.name}" will be soft-deleted.` : ""}
        pending={del.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
