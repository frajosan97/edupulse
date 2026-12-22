import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { router } from "@inertiajs/react";
import { AnimatePresence, motion } from "framer-motion";
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    RefreshCcw,
    Search,
    X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { EmptyState } from "./ui/empty-state";
import type { DataTableFilters, DataTableProps } from "@/types/data-table";

const easeOut = [0.16, 1, 0.3, 1] as const;

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

const ENTITIES: Record<string, string> = {
    "&laquo;": "«",
    "&raquo;": "»",
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#039;": "'",
};

function decodeLabel(label: string): string {
    return String(label ?? "").replace(
        /&(laquo|raquo|amp|lt|gt|quot|#039);/g,
        (match) => ENTITIES[match] ?? match,
    );
}

function compactParams(
    obj: Record<string, unknown>,
): Record<string, string | number | boolean> {
    const out: Record<string, string | number | boolean> = {};

    for (const [key, value] of Object.entries(obj)) {
        if (value === undefined || value === null || value === "") {
            continue;
        }

        if (
            typeof value === "string" ||
            typeof value === "number" ||
            typeof value === "boolean"
        ) {
            out[key] = value;
        }
    }

    return out;
}

function buildPageRange(current: number, last: number): (number | "…")[] {
    if (last <= 1) return [1];

    if (last <= 7) {
        return Array.from({ length: last }, (_, index) => index + 1);
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(last - 1, current + 1);

    const range: (number | "…")[] = [1];

    if (start > 2) {
        range.push("…");
    }

    for (let page = start; page <= end; page++) {
        range.push(page);
    }

    if (end < last - 1) {
        range.push("…");
    }

    range.push(last);

    return range;
}

function filtersEqual(
    a: Record<string, unknown>,
    b: Record<string, unknown>,
    ignore: Set<string>,
): boolean {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);

    for (const key of keys) {
        if (ignore.has(key)) continue;

        if (a[key] !== b[key]) {
            return false;
        }
    }

    return true;
}

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

export function DataTable<T, F extends DataTableFilters = DataTableFilters>({
    paginator,
    filters,
    columns,
    routeAction,
    routeParams = {},
    rowKey,
    searchPlaceholder = "Search…",
    toolbar,
    actions,
    emptyIcon = Search,
    emptyTitle = "No results found",
    emptyDescription = "Try adjusting your filters.",
    emptyAction,
    pageSizeOptions = [10, 25, 50, 100],
    extraParams = {},
    showFilters = true,
    defaultSort = "order_number",
    defaultDir = "asc",
    onChange,
    onPageChange,
    selection,
}: DataTableProps<T, F>) {
    // ----------------------------------------------------------------------
    // Safe paginator normalization
    // ----------------------------------------------------------------------

    const rows: T[] = Array.isArray(paginator?.data) ? paginator.data : [];

    const links = Array.isArray(paginator?.links) ? paginator.links : [];

    const currentPage = Math.max(1, Number(paginator?.current_page) || 1);

    const lastPage = Math.max(1, Number(paginator?.last_page) || 1);

    const total = Math.max(0, Number(paginator?.total) || 0);

    const from = Number(paginator?.from) || 0;
    const to = Number(paginator?.to) || 0;

    // ----------------------------------------------------------------------
    // Local state
    // ----------------------------------------------------------------------

    const initialSearch = String(filters?.search ?? "");

    const [search, setSearch] = useState(initialSearch);
    const [processing, setProcessing] = useState(false);

    const isTyping = useRef(false);

    useEffect(() => {
        if (isTyping.current) return;

        setSearch(String(filters?.search ?? ""));
    }, [filters?.search]);

    // ----------------------------------------------------------------------
    // Route
    // ----------------------------------------------------------------------

    const baseUrl = useMemo(
        () => routeAction.url(routeParams),
        [routeAction, routeParams],
    );

    const perPage = Number(filters?.per_page) || pageSizeOptions[0] || 10;

    // ----------------------------------------------------------------------
    // Selection
    // ----------------------------------------------------------------------

    const selectedKeys = selection?.selectedRowKeys ?? [];

    const selectedKeySet = useMemo(() => new Set(selectedKeys), [selectedKeys]);

    const selectableRows = useMemo(
        () =>
            selection
                ? rows.filter((row) => selection.isRowSelectable?.(row) ?? true)
                : [],
        [rows, selection],
    );

    const visibleSelectableKeys = useMemo(
        () => selectableRows.map((row) => rowKey(row)),
        [selectableRows, rowKey],
    );

    const selectedVisibleCount = visibleSelectableKeys.filter((key) =>
        selectedKeySet.has(key),
    ).length;

    const allVisibleSelected =
        visibleSelectableKeys.length > 0 &&
        selectedVisibleCount === visibleSelectableKeys.length;

    const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

    const toggleRowSelection = useCallback(
        (key: string | number, checked: boolean) => {
            if (!selection) return;

            const next = new Set(selection.selectedRowKeys);

            if (checked) {
                next.add(key);
            } else {
                next.delete(key);
            }

            selection.onChange(Array.from(next));
        },
        [selection],
    );

    const togglePageSelection = useCallback(
        (checked: boolean) => {
            if (!selection) return;

            const next = new Set(selection.selectedRowKeys);

            for (const key of visibleSelectableKeys) {
                if (checked) {
                    next.add(key);
                } else {
                    next.delete(key);
                }
            }

            selection.onChange(Array.from(next));
        },
        [selection, visibleSelectableKeys],
    );

    // ----------------------------------------------------------------------
    // Filter changes
    // ----------------------------------------------------------------------

    /**
     * The table creates general query parameters.
     * F may contain narrower field types, so convert through unknown
     * only when notifying the generic parent callback.
     */
    const notifyChange = useCallback(
        (patch: Record<string, unknown>) => {
            onChange?.(
                patch as unknown as Partial<F> & Record<string, unknown>,
            );
        },
        [onChange],
    );

    const applyFilters = useCallback(
        (overrides: Record<string, unknown> = {}) => {
            if (onChange) {
                notifyChange(overrides);
                return;
            }

            const payload = compactParams({
                ...filters,
                ...extraParams,
                ...overrides,
                search,
                page: 1,
            });

            router.get(baseUrl, payload, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            });
        },
        [filters, search, baseUrl, extraParams, onChange, notifyChange],
    );

    // ----------------------------------------------------------------------
    // Debounced search
    // ----------------------------------------------------------------------

    useEffect(() => {
        const currentSearch = String(filters?.search ?? "");

        if (search === currentSearch) return;

        const timeout = window.setTimeout(() => {
            applyFilters({ search });
            onPageChange?.(1);
        }, 300);

        return () => window.clearTimeout(timeout);
    }, [search, filters?.search, applyFilters, onPageChange]);

    // ----------------------------------------------------------------------
    // Sorting
    // ----------------------------------------------------------------------

    const toggleSort = useCallback(
        (column: string) => {
            const next: Record<string, unknown> =
                filters?.sort === column
                    ? {
                          dir: filters?.dir === "asc" ? "desc" : "asc",
                      }
                    : {
                          sort: column,
                          dir: "asc",
                      };

            applyFilters(next);
            onPageChange?.(1);
        },
        [filters?.sort, filters?.dir, applyFilters, onPageChange],
    );

    // ----------------------------------------------------------------------
    // Active filters
    // ----------------------------------------------------------------------

    const hasFilters = useMemo(() => {
        const defaults: Record<string, unknown> = {
            search: "",
            sort: defaultSort,
            dir: defaultDir,
        };

        return !filtersEqual(filters ?? {}, defaults, new Set(["per_page"]));
    }, [filters, defaultSort, defaultDir]);

    // ----------------------------------------------------------------------
    // Empty state
    // ----------------------------------------------------------------------

    const isEmpty = !processing && rows.length === 0;

    const totalColumns =
        columns.length + (actions ? 1 : 0) + (selection ? 1 : 0);

    // ----------------------------------------------------------------------
    // Pagination
    // ----------------------------------------------------------------------

    const pageLinks = useMemo(
        () => buildPageRange(currentPage, lastPage),
        [currentPage, lastPage],
    );

    const paginationLinks = useMemo(
        () => ({
            first: links[0]?.url ?? null,
            prev: links[1]?.url ?? null,
            next:
                links.length >= 2
                    ? (links[links.length - 2]?.url ?? null)
                    : null,
            last:
                links.length >= 1
                    ? (links[links.length - 1]?.url ?? null)
                    : null,
        }),
        [links],
    );

    // ----------------------------------------------------------------------
    // Navigation
    // ----------------------------------------------------------------------

    const goToUrl = useCallback((url: string | null) => {
        if (!url) return;

        router.get(
            url,
            {},
            {
                preserveScroll: true,
                preserveState: true,
            },
        );
    }, []);

    const goToPage = useCallback(
        (page: number | "…") => {
            if (page === "…") return;

            if (onPageChange) {
                onPageChange(page);
                return;
            }

            if (page === currentPage) return;

            const link = links.find(
                (item) => decodeLabel(item.label) === String(page),
            );

            if (link?.url) {
                goToUrl(link.url);
            }
        },
        [onPageChange, currentPage, links, goToUrl],
    );

    // ----------------------------------------------------------------------
    // Clear filters
    // ----------------------------------------------------------------------

    const clearFilters = useCallback(() => {
        setSearch("");
        isTyping.current = false;

        const clearedFilters: Record<string, unknown> = {
            search: "",
            sort: defaultSort,
            dir: defaultDir,
            per_page: perPage,
            page: 1,
        };

        if (onChange) {
            notifyChange(clearedFilters);
            onPageChange?.(1);
            return;
        }

        router.get(
            baseUrl,
            compactParams({
                ...extraParams,
                ...clearedFilters,
            }),
            {
                preserveScroll: true,
                preserveState: true,
                replace: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );
    }, [
        onChange,
        notifyChange,
        onPageChange,
        defaultSort,
        defaultDir,
        perPage,
        baseUrl,
        extraParams,
    ]);

    // ----------------------------------------------------------------------
    // Per-page change
    // ----------------------------------------------------------------------

    const handlePerPageChange = useCallback(
        (value: string) => {
            applyFilters({
                per_page: Number(value),
            });

            onPageChange?.(1);
        },
        [applyFilters, onPageChange],
    );

    // ----------------------------------------------------------------------
    // Render
    // ----------------------------------------------------------------------

    return (
        <div className="space-y-5">
            {/* Toolbar */}
            {showFilters && (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 shadow-sm">
                    <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

                        <Input
                            type="search"
                            placeholder={searchPlaceholder}
                            value={search}
                            onChange={(event) => {
                                isTyping.current = true;
                                setSearch(event.target.value);
                            }}
                            onBlur={() => {
                                isTyping.current = false;
                            }}
                            className="h-9 border-border bg-muted/50 pl-9 focus-visible:bg-background"
                        />

                        {search.length > 0 && (
                            <button
                                type="button"
                                onClick={() => {
                                    isTyping.current = false;
                                    setSearch("");
                                }}
                                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                                aria-label="Clear search"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>

                    {toolbar}

                    <AnimatePresence>
                        {hasFilters && (
                            <motion.div
                                initial={{
                                    opacity: 0,
                                    scale: 0.9,
                                }}
                                animate={{
                                    opacity: 1,
                                    scale: 1,
                                }}
                                exit={{
                                    opacity: 0,
                                    scale: 0.9,
                                }}
                            >
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={clearFilters}
                                    className="h-9 text-muted-foreground"
                                    title="Clear filters"
                                    aria-label="Clear filters"
                                >
                                    <RefreshCcw className="h-3.5 w-3.5" />
                                </Button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            )}

            {/* Table */}
            <div className="relative w-full min-w-0 overflow-hidden rounded-xl border bg-card shadow-sm">
                {processing && (
                    <div className="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-muted">
                        <motion.div
                            className="h-full w-1/3 bg-primary"
                            animate={{
                                x: ["-100%", "300%"],
                            }}
                            transition={{
                                duration: 1.2,
                                repeat: Infinity,
                                ease: "linear",
                            }}
                        />
                    </div>
                )}

                <Table className="w-full table-auto">
                    <TableHeader>
                        <TableRow className="border-b bg-muted/50 hover:bg-muted/50">
                            {selection && (
                                <TableHead className="w-10 px-3">
                                    <Checkbox
                                        checked={
                                            allVisibleSelected
                                                ? true
                                                : someVisibleSelected
                                                  ? "indeterminate"
                                                  : false
                                        }
                                        onCheckedChange={(checked) =>
                                            togglePageSelection(
                                                checked === true,
                                            )
                                        }
                                        aria-label="Select all selectable rows on this page"
                                        disabled={selectableRows.length === 0}
                                    />
                                </TableHead>
                            )}

                            {columns.map((col) => {
                                const Icon = col.icon;
                                const isSorted = filters?.sort === col.key;

                                const ariaSort = isSorted
                                    ? filters?.dir === "asc"
                                        ? "ascending"
                                        : "descending"
                                    : "none";

                                return (
                                    <TableHead
                                        key={col.key}
                                        className={cn(
                                            "whitespace-normal",
                                            col.headerClassName,
                                        )}
                                        aria-sort={
                                            col.sortable ? ariaSort : undefined
                                        }
                                    >
                                        {col.sortable ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleSort(col.key)
                                                }
                                                className="group inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
                                            >
                                                {Icon && (
                                                    <Icon
                                                        className="h-3.5 w-3.5 text-muted-foreground transition-colors group-hover:text-foreground"
                                                        aria-hidden="true"
                                                    />
                                                )}

                                                {col.label}

                                                <span
                                                    className={cn(
                                                        "inline-flex transition-opacity",
                                                        isSorted
                                                            ? "opacity-100"
                                                            : "opacity-0 group-hover:opacity-50",
                                                    )}
                                                    aria-hidden="true"
                                                >
                                                    {!isSorted && (
                                                        <ArrowUpDown className="h-3 w-3" />
                                                    )}

                                                    {isSorted &&
                                                        filters?.dir ===
                                                            "asc" && (
                                                            <ArrowUp className="h-3 w-3 text-primary" />
                                                        )}

                                                    {isSorted &&
                                                        filters?.dir ===
                                                            "desc" && (
                                                            <ArrowDown className="h-3 w-3 text-primary" />
                                                        )}
                                                </span>
                                            </button>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                                {Icon && (
                                                    <Icon
                                                        className="h-3.5 w-3.5"
                                                        aria-hidden="true"
                                                    />
                                                )}

                                                {col.label}
                                            </span>
                                        )}
                                    </TableHead>
                                );
                            })}

                            {actions && (
                                <TableHead className="w-[15%] text-right">
                                    <span className="sr-only">Actions</span>
                                </TableHead>
                            )}
                        </TableRow>
                    </TableHeader>

                    <TableBody
                        className={cn(
                            "transition-opacity",
                            processing && "pointer-events-none opacity-60",
                        )}
                    >
                        <AnimatePresence mode="popLayout">
                            {isEmpty && (
                                <TableRow>
                                    <TableCell
                                        colSpan={totalColumns}
                                        className="p-0"
                                    >
                                        <EmptyState
                                            icon={emptyIcon}
                                            title={emptyTitle}
                                            description={emptyDescription}
                                            action={emptyAction}
                                        />
                                    </TableCell>
                                </TableRow>
                            )}

                            {!isEmpty &&
                                rows.map((row, index) => {
                                    const key = rowKey(row);

                                    const isSelectable =
                                        selection !== undefined &&
                                        (selection.isRowSelectable?.(row) ??
                                            true);

                                    return (
                                        <motion.tr
                                            key={key}
                                            layout
                                            initial={{
                                                opacity: 0,
                                                y: 6,
                                            }}
                                            animate={{
                                                opacity: 1,
                                                y: 0,
                                            }}
                                            exit={{
                                                opacity: 0,
                                                y: -6,
                                            }}
                                            transition={{
                                                duration: 0.25,
                                                delay: Math.min(
                                                    index * 0.015,
                                                    0.3,
                                                ),
                                                ease: easeOut,
                                            }}
                                            className="group h-16 border-b transition-colors hover:bg-muted/50"
                                        >
                                            {selection && (
                                                <TableCell className="w-10 px-3 align-middle">
                                                    {isSelectable ? (
                                                        <Checkbox
                                                            checked={selectedKeySet.has(
                                                                key,
                                                            )}
                                                            onCheckedChange={(
                                                                checked,
                                                            ) =>
                                                                toggleRowSelection(
                                                                    key,
                                                                    checked ===
                                                                        true,
                                                                )
                                                            }
                                                            aria-label={`Select row ${key}`}
                                                        />
                                                    ) : (
                                                        <span className="sr-only">
                                                            Row not selectable
                                                        </span>
                                                    )}
                                                </TableCell>
                                            )}

                                            {columns.map((col) => (
                                                <TableCell
                                                    key={col.key}
                                                    className={cn(
                                                        "whitespace-normal break-words align-top py-4",
                                                        col.className,
                                                    )}
                                                >
                                                    {col.cell(row)}
                                                </TableCell>
                                            ))}

                                            {actions && (
                                                <TableCell className="whitespace-normal break-words align-top py-4 text-right">
                                                    <div className="flex justify-end gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                                                        {actions(row)}
                                                    </div>
                                                </TableCell>
                                            )}
                                        </motion.tr>
                                    );
                                })}
                        </AnimatePresence>
                    </TableBody>
                </Table>

                {/* Footer */}
                <div className="flex flex-col gap-3 border-t bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                        {showFilters && (
                            <>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs">
                                        Rows per page
                                    </span>

                                    <Select
                                        value={String(perPage)}
                                        onValueChange={handlePerPageChange}
                                    >
                                        <SelectTrigger className="h-8 w-[72px] border-border bg-background text-xs">
                                            <SelectValue />
                                        </SelectTrigger>

                                        <SelectContent>
                                            {pageSizeOptions.map((size) => (
                                                <SelectItem
                                                    key={size}
                                                    value={String(size)}
                                                    className="text-xs"
                                                >
                                                    {size}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <span className="hidden text-xs text-muted-foreground sm:inline">
                                    •
                                </span>
                            </>
                        )}

                        <span className="text-xs">
                            Showing{" "}
                            <span className="font-semibold text-foreground">
                                {from}
                            </span>{" "}
                            to{" "}
                            <span className="font-semibold text-foreground">
                                {to}
                            </span>{" "}
                            of{" "}
                            <span className="font-semibold text-foreground">
                                {total}
                            </span>{" "}
                            results
                        </span>

                        {selection && selectedKeys.length > 0 && (
                            <span className="text-xs font-medium text-primary">
                                {selectedKeys.length} selected
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-1">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            disabled={
                                currentPage <= 1 ||
                                (!onPageChange && !paginationLinks.first)
                            }
                            onClick={() =>
                                onPageChange
                                    ? onPageChange(1)
                                    : goToUrl(paginationLinks.first)
                            }
                            aria-label="First page"
                        >
                            <ChevronsLeft className="h-3.5 w-3.5" />
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            disabled={
                                currentPage <= 1 ||
                                (!onPageChange && !paginationLinks.prev)
                            }
                            onClick={() =>
                                onPageChange
                                    ? onPageChange(currentPage - 1)
                                    : goToUrl(paginationLinks.prev)
                            }
                            aria-label="Previous page"
                        >
                            <ChevronLeft className="h-3.5 w-3.5" />
                        </Button>

                        {pageLinks.map((page, index) =>
                            page === "…" ? (
                                <span
                                    key={`ellipsis-${index}`}
                                    className="flex h-8 w-8 items-center justify-center text-xs text-muted-foreground"
                                >
                                    …
                                </span>
                            ) : (
                                <motion.button
                                    key={page}
                                    type="button"
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() => goToPage(page)}
                                    disabled={page === currentPage}
                                    className={cn(
                                        "flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors",
                                        page === currentPage
                                            ? "bg-primary text-primary-foreground shadow-sm"
                                            : "text-foreground hover:bg-muted",
                                    )}
                                    aria-current={
                                        page === currentPage
                                            ? "page"
                                            : undefined
                                    }
                                    aria-label={`Page ${page}`}
                                >
                                    {page}
                                </motion.button>
                            ),
                        )}

                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            disabled={
                                currentPage >= lastPage ||
                                (!onPageChange && !paginationLinks.next)
                            }
                            onClick={() =>
                                onPageChange
                                    ? onPageChange(currentPage + 1)
                                    : goToUrl(paginationLinks.next)
                            }
                            aria-label="Next page"
                        >
                            <ChevronRight className="h-3.5 w-3.5" />
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            disabled={
                                currentPage >= lastPage ||
                                (!onPageChange && !paginationLinks.last)
                            }
                            onClick={() =>
                                onPageChange
                                    ? onPageChange(lastPage)
                                    : goToUrl(paginationLinks.last)
                            }
                            aria-label="Last page"
                        >
                            <ChevronsRight className="h-3.5 w-3.5" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
