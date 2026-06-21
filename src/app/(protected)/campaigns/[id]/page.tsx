"use client";
import { useParams } from "next/navigation";
import { useCampaign } from "@/hooks/campaigns/use-campaigns";
import { useTransactions } from "@/hooks/transactions/use-transactions";
import { useRealtimeRewards } from "@/hooks/use-realtime";
import { CampaignBuilder } from "@/components/campaigns/campaign-builder";
import { Badge } from "@/components/ui/badge";
import { LoadingState } from "@/components/loading-state";
import { ErrorState } from "@/components/error-state";
import { formatDateTime } from "@/lib/format";

export default function EditCampaignPage() {
  const params = useParams();
  const id = params.id as string;
  const { data: campaign, isLoading, isError } = useCampaign(id);
  useRealtimeRewards();
  const { data: txns } = useTransactions({ campaignId: id });

  if (isLoading) return <LoadingState />;
  if (isError || !campaign) return <ErrorState message="Campaign not found" />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Edit Campaign</h1>
      <CampaignBuilder campaign={campaign} />

      <div>
        <h2 className="text-lg font-semibold">
          Issued rewards{txns && <span className="text-muted-foreground"> · {txns.total}</span>}
        </h2>
        {txns && txns.data.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No rewards issued yet. Activate the campaign and click “Run now”.
          </p>
        ) : (
          <div className="mt-2 overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50 text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Reward</th>
                  <th className="px-4 py-3 font-medium">Detail</th>
                  <th className="px-4 py-3 font-medium">Issued</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {txns?.data.map((t) => (
                  <tr key={t.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">{t.member.email}</td>
                    <td className="px-4 py-3">
                      {t.reward.name}{" "}
                      <Badge variant="secondary" className="ml-1">
                        {t.type}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {t.voucherCode ?? `${t.pointsAwarded} pts`}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatDateTime(t.issuedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
