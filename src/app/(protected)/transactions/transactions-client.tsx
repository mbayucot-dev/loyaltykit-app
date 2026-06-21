"use client";
import { useMemo, useState } from "react";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { useTransactions } from "@/hooks/transactions/use-transactions";
import { useRealtimeRewards } from "@/hooks/use-realtime";
import { DataGrid } from "@/components/data-grid";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/error-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateTime } from "@/lib/format";
import type { RewardTransaction, RewardType } from "@/types";

type TypeFilter = "ALL" | RewardType;

export default function TransactionsPage() {
  useRealtimeRewards();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [sorting, setSorting] = useState<SortingState>([]);

  const { data, isLoading, isFetching, isError } = useTransactions({
    page,
    search,
    type: typeFilter === "ALL" ? undefined : typeFilter,
    dir: sorting[0]?.id === "issuedAt" ? (sorting[0].desc ? "desc" : "asc") : undefined,
  });

  const columns = useMemo<ColumnDef<RewardTransaction, unknown>[]>(
    () => [
      {
        accessorKey: "refCode",
        header: "Ref",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">{row.original.refCode}</span>
        ),
      },
      { accessorFn: (t) => t.member.email, id: "member", header: "Member", enableSorting: false },
      {
        accessorFn: (t) => t.campaign.name,
        id: "campaign",
        header: "Campaign",
        enableSorting: false,
        cell: ({ getValue }) => <span className="text-muted-foreground">{getValue<string>()}</span>,
      },
      {
        accessorFn: (t) => t.reward.name,
        id: "reward",
        header: "Reward",
        enableSorting: false,
        cell: ({ row }) => (
          <span>
            {row.original.reward.name}{" "}
            <Badge variant="secondary" className="ml-1">
              {row.original.type}
            </Badge>
          </span>
        ),
      },
      {
        id: "detail",
        header: "Detail",
        enableSorting: false,
        accessorFn: (t) => t.voucherCode ?? `${t.pointsAwarded} pts`,
        cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span>,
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

  return (
    <div className="space-y-4">
      <PageHeader
        title="Transactions"
        description={
          <>
            Every reward issued across campaigns{data && <> · {data.total} total</>} · updates in
            real time
          </>
        }
      />

      {isError && <ErrorState message="Failed to load transactions" />}

      <DataGrid
        columns={columns}
        data={data?.data ?? []}
        loading={isLoading}
        searchPlaceholder="Search by member, campaign, reward, ref…"
        emptyMessage="No rewards issued yet."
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
        toolbar={
          <Select
            value={typeFilter}
            onValueChange={(v) => {
              setTypeFilter(v as TypeFilter);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-[160px]" aria-label="Filter by type">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All types</SelectItem>
              <SelectItem value="VOUCHER">Voucher</SelectItem>
              <SelectItem value="POINTS">Points</SelectItem>
            </SelectContent>
          </Select>
        }
      />
    </div>
  );
}
