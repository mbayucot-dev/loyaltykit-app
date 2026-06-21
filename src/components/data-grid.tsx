"use client";
import { useEffect, useState, type ReactNode } from "react";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  type OnChangeFn,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Rows3,
  Search,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/empty-state";
import { useDebounce } from "@/hooks/use-debounce";
import { useTablePreferencesStore } from "@/stores/table-preferences";

interface ServerPagination {
  page: number; // 1-based
  pageCount: number;
  total: number;
  onPageChange: (page: number) => void;
  // Rows per page; used to compute the "Showing X–Y of Z" summary.
  pageSize?: number;
  // While a page is in flight, disable the nav controls.
  isFetching?: boolean;
}

interface DataGridProps<T> {
  columns: ColumnDef<T, unknown>[];
  data: T[];
  searchPlaceholder?: string;
  toolbar?: ReactNode;
  emptyMessage?: string;
  // Optional CTA shown in the empty state (e.g. a "New X" button).
  emptyAction?: ReactNode;
  loading?: boolean;
  // --- Server mode (opt-in): when `pagination` is set, filtering/sorting/paging are manual ---
  onSearchChange?: (value: string) => void;
  // Controlled search (opt-in): pass both to drive the box from outside. Omit for the
  // default uncontrolled internal-state mode.
  searchValue?: string;
  onSearchValueChange?: (value: string) => void;
  sorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;
  pagination?: ServerPagination;
}

/** TanStack-Table grid. Client mode by default (debounced global search + client sort).
 *  Pass server-mode props (onSearchChange / sorting / pagination) to push it to the API. */
export function DataGrid<T>({
  columns,
  data,
  searchPlaceholder = "Search…",
  toolbar,
  emptyMessage = "No results.",
  emptyAction,
  loading,
  onSearchChange,
  searchValue,
  onSearchValueChange,
  sorting,
  onSortingChange,
  pagination,
}: DataGridProps<T>) {
  const server = !!pagination;
  const [clientSorting, setClientSorting] = useState<SortingState>([]);

  // Search can be controlled (searchValue + onSearchValueChange) or fall back to internal state.
  const controlledSearch = searchValue !== undefined;
  const [internalSearch, setInternalSearch] = useState("");
  const search = controlledSearch ? searchValue : internalSearch;
  const setSearch = (value: string) => {
    if (onSearchValueChange) onSearchValueChange(value);
    if (!controlledSearch) setInternalSearch(value);
  };
  const debounced = useDebounce(search, 300);

  // Row density is a persisted user preference; compact just tightens the vertical padding.
  const density = useTablePreferencesStore((s) => s.density);
  const setDensity = useTablePreferencesStore((s) => s.setDensity);
  const compact = density === "compact";
  const headClass = compact ? "h-9" : undefined;
  const cellClass = compact ? "py-1.5" : undefined;

  // Push debounced search to the server (server mode) or filter client-side.
  useEffect(() => {
    if (onSearchChange) onSearchChange(debounced);
  }, [debounced, onSearchChange]);

  // TanStack Table isn't React-Compiler-annotated; the incompatible-library warning is
  // informational here (we don't pass its functions into memoized children).
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    state: {
      sorting: server ? sorting : clientSorting,
      ...(server ? {} : { globalFilter: debounced }),
    },
    onSortingChange: server ? onSortingChange : setClientSorting,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: server,
    manualFiltering: server,
    manualPagination: server,
    ...(server
      ? {}
      : { getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel() }),
  });

  const rows = table.getRowModel().rows;
  // Skeleton placeholders only on the very first load (no rows yet); otherwise we keep the
  // previous page visible (keepPreviousData) and just disable the controls.
  const showSkeleton = !!loading && rows.length === 0;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="px-8"
            aria-label="Search"
          />
          {search && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-1.5 top-1.5 h-6 w-6 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        {toolbar}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="ml-auto h-9 gap-1.5">
              <Rows3 className="h-4 w-4" />
              Density
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Row density</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={density}
              onValueChange={(v) => setDensity(v as typeof density)}
            >
              <DropdownMenuRadioItem value="comfortable">Comfortable</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="compact">Compact</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* overflow-x-auto keeps wide columns/action clusters from squeezing on small screens. */}
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  // getIsSorted() returns "asc" | "desc" | false for the active sort column.
                  const sorted = header.column.getIsSorted();
                  const ariaSort =
                    sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none";
                  const SortIcon =
                    sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
                  return (
                    <TableHead
                      key={header.id}
                      className={headClass}
                      aria-sort={canSort ? ariaSort : undefined}
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={header.column.getToggleSortingHandler()}
                          className="-ml-2 h-8 px-2 font-medium text-muted-foreground hover:text-foreground"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <SortIcon className={sorted ? "h-3 w-3" : "h-3 w-3 opacity-50"} />
                        </Button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {showSkeleton ? (
              Array.from({ length: 5 }).map((_, r) => (
                <TableRow key={`skeleton-${r}`}>
                  {columns.map((_col, c) => (
                    <TableCell key={c} className={cellClass}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="p-0">
                  <EmptyState
                    message={debounced ? `No results for "${debounced}"` : emptyMessage}
                    action={debounced ? undefined : emptyAction}
                  />
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className={cellClass}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && pagination.total > 0 && <Pagination pagination={pagination} />}
    </div>
  );
}

function Pagination({ pagination }: { pagination: ServerPagination }) {
  const { page, pageCount, total, pageSize, isFetching, onPageChange } = pagination;
  const pages = Math.max(1, pageCount);
  const size = pageSize ?? 0;
  // Range summary: derive the row window from page/pageSize, clamping the end to the total.
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = size > 0 ? Math.min(page * size, total) : total;
  const atFirst = page <= 1 || !!isFetching;
  const atLast = page >= pages || !!isFetching;

  return (
    <div className="flex items-center justify-between text-sm text-muted-foreground">
      <span>
        {size > 0 ? (
          <>
            Showing {from}–{to} of {total}
          </>
        ) : (
          <>{total} total</>
        )}
      </span>
      <div className="flex items-center gap-1">
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8"
          disabled={atFirst}
          onClick={() => onPageChange(1)}
          aria-label="First page"
        >
          <ChevronsLeft className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8"
          disabled={atFirst}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="px-1">
          Page {page} of {pages}
        </span>
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8"
          disabled={atLast}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          className="h-8 w-8"
          disabled={atLast}
          onClick={() => onPageChange(pages)}
          aria-label="Last page"
        >
          <ChevronsRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
