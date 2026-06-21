import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { DataGrid } from "./data-grid";

type Row = { id: string; name: string };

const columns: ColumnDef<Row, unknown>[] = [{ accessorKey: "name", header: "Name" }];

const rows: Row[] = [
  { id: "1", name: "Alpha" },
  { id: "2", name: "Bravo" },
];

beforeEach(() => {
  // The density store persists to localStorage; reset between tests.
  localStorage.clear();
});

describe("DataGrid search", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("debounces the onSearchChange callback", () => {
    const onSearchChange = vi.fn();
    render(<DataGrid columns={columns} data={rows} onSearchChange={onSearchChange} />);
    onSearchChange.mockClear(); // initial effect fires once with ""

    const input = screen.getByLabelText("Search");
    fireEvent.change(input, { target: { value: "Al" } });
    // Not called synchronously — still within the 300ms debounce window.
    expect(onSearchChange).not.toHaveBeenCalledWith("Al");

    act(() => vi.advanceTimersByTime(300));
    expect(onSearchChange).toHaveBeenCalledWith("Al");
  });

  it("filters rows client-side after the debounce", () => {
    render(<DataGrid columns={columns} data={rows} />);
    expect(screen.getByText("Bravo")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "Alpha" } });
    act(() => vi.advanceTimersByTime(300));

    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.queryByText("Bravo")).not.toBeInTheDocument();
  });

  it("shows a query-aware empty message when a search yields no rows", () => {
    render(<DataGrid columns={columns} data={rows} emptyMessage="No rows." />);
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "zzz" } });
    act(() => vi.advanceTimersByTime(300));

    expect(screen.getByText('No results for "zzz"')).toBeInTheDocument();
    expect(screen.queryByText("No rows.")).not.toBeInTheDocument();
  });
});

describe("DataGrid clear-search", () => {
  it("hides the clear button when empty and resets the box when clicked", async () => {
    const user = userEvent.setup();
    render(<DataGrid columns={columns} data={rows} />);

    expect(screen.queryByLabelText("Clear search")).not.toBeInTheDocument();

    const input = screen.getByLabelText("Search") as HTMLInputElement;
    await user.type(input, "Alpha");
    expect(input.value).toBe("Alpha");

    await user.click(screen.getByLabelText("Clear search"));
    expect(input.value).toBe("");
    expect(screen.queryByLabelText("Clear search")).not.toBeInTheDocument();
  });
});

describe("DataGrid empty state", () => {
  it("renders emptyMessage and emptyAction when there is no data and no query", () => {
    render(
      <DataGrid
        columns={columns}
        data={[]}
        emptyMessage="Nothing here yet."
        emptyAction={<button>New thing</button>}
      />,
    );
    expect(screen.getByText("Nothing here yet.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New thing" })).toBeInTheDocument();
  });
});

describe("DataGrid sorting", () => {
  it("fires the sort callback and reflects direction via icon + aria-sort (server mode)", async () => {
    const user = userEvent.setup();
    const onSortingChange = vi.fn();

    function Harness({ sorting }: { sorting: SortingState }) {
      return (
        <DataGrid
          columns={columns}
          data={rows}
          sorting={sorting}
          onSortingChange={onSortingChange}
          pagination={{
            page: 1,
            pageCount: 1,
            total: rows.length,
            pageSize: 20,
            onPageChange: vi.fn(),
          }}
        />
      );
    }

    // Neutral: no active sort -> aria-sort="none".
    const { rerender } = render(<Harness sorting={[]} />);
    const header = screen.getByRole("columnheader", { name: /name/i });
    expect(header).toHaveAttribute("aria-sort", "none");

    await user.click(screen.getByRole("button", { name: /name/i }));
    expect(onSortingChange).toHaveBeenCalled();

    // Ascending state pushed back in -> aria-sort="ascending".
    rerender(<Harness sorting={[{ id: "name", desc: false }]} />);
    expect(screen.getByRole("columnheader", { name: /name/i })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );

    // Descending state -> aria-sort="descending".
    rerender(<Harness sorting={[{ id: "name", desc: true }]} />);
    expect(screen.getByRole("columnheader", { name: /name/i })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  });
});

describe("DataGrid pagination", () => {
  it("renders the Showing X–Y of Z range", () => {
    render(
      <DataGrid
        columns={columns}
        data={rows}
        pagination={{ page: 2, pageCount: 5, total: 42, pageSize: 10, onPageChange: vi.fn() }}
      />,
    );
    expect(screen.getByText("Showing 11–20 of 42")).toBeInTheDocument();
    expect(screen.getByText("Page 2 of 5")).toBeInTheDocument();
  });

  it("drives prev/next/first/last via onPageChange", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <DataGrid
        columns={columns}
        data={rows}
        pagination={{ page: 3, pageCount: 5, total: 50, pageSize: 10, onPageChange }}
      />,
    );

    await user.click(screen.getByLabelText("Next page"));
    expect(onPageChange).toHaveBeenCalledWith(4);
    await user.click(screen.getByLabelText("Previous page"));
    expect(onPageChange).toHaveBeenCalledWith(2);
    await user.click(screen.getByLabelText("First page"));
    expect(onPageChange).toHaveBeenCalledWith(1);
    await user.click(screen.getByLabelText("Last page"));
    expect(onPageChange).toHaveBeenCalledWith(5);
  });

  it("disables first/prev on page 1 and next/last on the last page", () => {
    const { rerender } = render(
      <DataGrid
        columns={columns}
        data={rows}
        pagination={{ page: 1, pageCount: 3, total: 30, pageSize: 10, onPageChange: vi.fn() }}
      />,
    );
    expect(screen.getByLabelText("First page")).toBeDisabled();
    expect(screen.getByLabelText("Previous page")).toBeDisabled();
    expect(screen.getByLabelText("Next page")).not.toBeDisabled();

    rerender(
      <DataGrid
        columns={columns}
        data={rows}
        pagination={{ page: 3, pageCount: 3, total: 30, pageSize: 10, onPageChange: vi.fn() }}
      />,
    );
    expect(screen.getByLabelText("Next page")).toBeDisabled();
    expect(screen.getByLabelText("Last page")).toBeDisabled();
  });

  it("disables every nav control while fetching", () => {
    render(
      <DataGrid
        columns={columns}
        data={rows}
        pagination={{
          page: 2,
          pageCount: 5,
          total: 50,
          pageSize: 10,
          isFetching: true,
          onPageChange: vi.fn(),
        }}
      />,
    );
    expect(screen.getByLabelText("First page")).toBeDisabled();
    expect(screen.getByLabelText("Previous page")).toBeDisabled();
    expect(screen.getByLabelText("Next page")).toBeDisabled();
    expect(screen.getByLabelText("Last page")).toBeDisabled();
  });
});

describe("DataGrid loading", () => {
  it("renders skeleton rows on first load (no data yet)", () => {
    const { container } = render(<DataGrid columns={columns} data={[]} loading />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
    // No empty-state text while the skeleton is showing.
    expect(screen.queryByText("No results.")).not.toBeInTheDocument();
  });

  it("keeps showing existing rows (no skeleton) while refetching", () => {
    const { container } = render(<DataGrid columns={columns} data={rows} loading />);
    expect(container.querySelectorAll(".animate-pulse").length).toBe(0);
    expect(screen.getByText("Alpha")).toBeInTheDocument();
  });
});
