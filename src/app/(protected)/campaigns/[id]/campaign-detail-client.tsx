"use client";
import { useMemo } from "react";
import { useParams } from "next/navigation";
import type { ColumnDef } from "@tanstack/react-table";
import { useCampaign } from "@/hooks/campaigns/use-campaigns";
import { useTransactions } from "@/hooks/transactions/use-transactions";
import { useRealtimeRewards } from "@/hooks/use-realtime";
import { CampaignBuilder } from "@/components/campaigns/campaign-builder";
import { Badge } from "@/components/ui/badge";
import { DataGrid } from "@/components/data-grid";
import { LoadingState } from "@/components/loading-state";
import { ErrorState } from "@/components/error-state";
import { formatDateTime } from "@/lib/format";
import type { RewardTransaction } from "@/types";

export default function CampaignDetailClient() {
  const params = useParams();
  const id = params.id as string;
  const { data: campaign, isLoading, isError } = useCampaign(id);
  const { data: txns, isLoading: transactionsLoading } = useTransactions({ campaignId: id });
  useRealtimeRewards();

  const columns = useMemo<ColumnDef<RewardTransaction, unknown>[]>(
    () => [
      {
        accessorKey: "member.email",
        header: "Member",
        cell: ({ row }) => row.original.member.email,
      },
      {
        accessorKey: "reward.name",
        header: "Reward",
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <span>{row.original.reward.name}</span>
            <Badge variant="secondary">{row.original.type}</Badge>
          </div>
        ),
      },
      {
        id: "detail",
        header: "Detail",
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.original.voucherCode ?? `${row.original.pointsAwarded} pts`}
          </span>
        ),
      },
      {
        accessorKey: "issuedAt",
        header: "Issued",
        cell: ({ row }) => (
          <span className="text-muted-foreground">{formatDateTime(row.original.issuedAt)}</span>
        ),
      },
    ],
    [],
  );

  if (isLoading) return <LoadingState />;
  if (isError || !campaign) return <ErrorState message="Campaign not found" />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Edit Campaign</h1>
      <CampaignBuilder campaign={campaign} />

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">
          Issued rewards
          {txns && <span className="text-muted-foreground"> · {txns.total}</span>}
        </h2>
        <DataGrid
          columns={columns}
          data={txns?.data ?? []}
          loading={transactionsLoading}
          searchPlaceholder="Search issued rewards..."
          emptyMessage="No rewards issued yet. Activate the campaign and run it."
        />
      </div>
    </div>
  );
}
