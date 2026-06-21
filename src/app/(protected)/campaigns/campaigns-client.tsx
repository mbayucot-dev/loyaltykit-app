"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Plus, Play, Pause, Square, Pencil, Trash2, Rocket } from "lucide-react";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import {
  useCampaigns,
  useUpdateCampaignStatus,
  useRunCampaign,
  useDeleteCampaign,
} from "@/hooks/campaigns/use-campaigns";
import { useRealtimeRewards } from "@/hooks/use-realtime";
import { useAbility } from "@/hooks/abilities/use-ability";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { DataGrid } from "@/components/data-grid";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { ErrorState } from "@/components/error-state";
import { getApiErrorMessage } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import { MONTHS, STATUS_LABELS, type Campaign, type CampaignStatus } from "@/types";

function audienceSummary(c: Campaign): string {
  const parts: string[] = [];
  if (c.birthMonth) parts.push(`${MONTHS[c.birthMonth - 1]} birthdays`);
  if (c.minAge != null) parts.push(`age ≥ ${c.minAge}`);
  if (c.maxAge != null) parts.push(`age ≤ ${c.maxAge}`);
  return parts.length ? parts.join(" · ") : "All members";
}

export default function CampaignsPage() {
  useRealtimeRewards();
  const { ability } = useAbility();
  const canCreate = ability.can("create", "Campaign");
  const canUpdate = ability.can("update", "Campaign");
  const canDelete = ability.can("delete", "Campaign");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const { data, isLoading, isFetching, isError } = useCampaigns({
    page,
    search,
    sort: sorting[0]?.id,
    dir: sorting[0] ? (sorting[0].desc ? "desc" : "asc") : undefined,
  });
  const statusMut = useUpdateCampaignStatus();
  const runMut = useRunCampaign();
  const delMut = useDeleteCampaign();
  const [deleting, setDeleting] = useState<Campaign | null>(null);
  // Which lifecycle target is in flight, so only that button shows the spinner.
  const [pendingStatus, setPendingStatus] = useState<CampaignStatus | null>(null);
  // Any lifecycle mutation (status change or run) disables the whole cluster.
  const lifecycleBusy = pendingStatus !== null || statusMut.isPending || runMut.isPending;

  async function changeStatus(c: Campaign, status: CampaignStatus) {
    setPendingStatus(status);
    try {
      await statusMut.mutateAsync({ id: c.id, status, version: c.version });
      toast.success(`Campaign ${STATUS_LABELS[status].toLowerCase()}`);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to change status"));
    } finally {
      setPendingStatus(null);
    }
  }

  async function run(c: Campaign) {
    try {
      await runMut.mutateAsync(c.id);
      toast.success("Issuance started — rewards will appear shortly");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to run campaign"));
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await delMut.mutateAsync(deleting.id);
      toast.success("Campaign deleted");
      setDeleting(null);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to delete campaign"));
    }
  }

  const columns = useMemo<ColumnDef<Campaign, unknown>[]>(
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
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        accessorFn: (c) => STATUS_LABELS[c.status],
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusBadge status={row.original.status} label={STATUS_LABELS[row.original.status]} />
        ),
      },
      {
        accessorKey: "frequency",
        header: "Frequency",
        cell: ({ row }) => <Badge variant="outline">{row.original.frequency}</Badge>,
      },
      {
        accessorFn: (c) => audienceSummary(c),
        id: "audience",
        header: "Audience",
        enableSorting: false,
      },
      {
        id: "window",
        header: "Window",
        enableSorting: false,
        accessorFn: (c) => `${c.startsAt.slice(0, 10)} ${c.endsAt.slice(0, 10)}`,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {formatDate(row.original.startsAt)} → {formatDate(row.original.endsAt)}
          </span>
        ),
      },
      {
        accessorFn: (c) => c.rewards.length,
        id: "rewards",
        header: "Rewards",
        enableSorting: false,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const c = row.original;
          return (
            <div className="flex flex-wrap justify-end gap-1">
              {/* Lifecycle changes (activate/run/pause/end/resume) are all `update` mutations.
                  The whole cluster disables while any lifecycle call is in flight; only the active
                  action shows the spinner. */}
              {canUpdate && c.status === "DRAFT" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => changeStatus(c, "ACTIVE")}
                  disabled={lifecycleBusy}
                >
                  {pendingStatus === "ACTIVE" ? (
                    <Spinner className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}{" "}
                  Activate
                </Button>
              )}
              {canUpdate && c.status === "ACTIVE" && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => run(c)}
                    disabled={lifecycleBusy}
                  >
                    {runMut.isPending ? (
                      <Spinner className="h-3.5 w-3.5" />
                    ) : (
                      <Rocket className="h-3.5 w-3.5" />
                    )}{" "}
                    Run now
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => changeStatus(c, "PAUSED")}
                    disabled={lifecycleBusy}
                  >
                    {pendingStatus === "PAUSED" ? (
                      <Spinner className="h-3.5 w-3.5" />
                    ) : (
                      <Pause className="h-3.5 w-3.5" />
                    )}{" "}
                    Pause
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => changeStatus(c, "ENDED")}
                    disabled={lifecycleBusy}
                  >
                    {pendingStatus === "ENDED" ? (
                      <Spinner className="h-3.5 w-3.5" />
                    ) : (
                      <Square className="h-3.5 w-3.5" />
                    )}{" "}
                    End
                  </Button>
                </>
              )}
              {canUpdate && c.status === "PAUSED" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => changeStatus(c, "ACTIVE")}
                  disabled={lifecycleBusy}
                >
                  {pendingStatus === "ACTIVE" ? (
                    <Spinner className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}{" "}
                  Resume
                </Button>
              )}
              {canUpdate && (
                <Button size="sm" variant="ghost" asChild>
                  <Link href={`/campaigns/${c.id}`}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Link>
                </Button>
              )}
              {canDelete && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setDeleting(c)}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lifecycleBusy, pendingStatus, runMut.isPending, canUpdate, canDelete],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Campaigns"
        description="Target an audience and issue rewards on a schedule"
        actions={
          canCreate && (
            <Button asChild>
              <Link href="/campaigns/new">
                <Plus className="h-4 w-4" /> New Campaign
              </Link>
            </Button>
          )
        }
      />

      {isError && <ErrorState message="Failed to load campaigns" />}

      <DataGrid
        columns={columns}
        data={data?.data ?? []}
        loading={isLoading}
        searchPlaceholder="Search campaigns by name, ref…"
        emptyMessage="No campaigns yet."
        emptyAction={
          canCreate ? (
            <Button size="sm" asChild>
              <Link href="/campaigns/new">
                <Plus className="h-4 w-4" /> New Campaign
              </Link>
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

      <ConfirmDialog
        open={!!deleting}
        title="Delete campaign?"
        description={
          deleting ? `"${deleting.name}" and its issued-reward history will be removed.` : ""
        }
        pending={delMut.isPending}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
