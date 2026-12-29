import {
    Fragment,
    isValidElement,
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { router } from "@inertiajs/react";
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    RotateCcw,
    Rows2,
    Rows3,
    Search,
    SlidersHorizontal,
    X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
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
import type {
    ColumnAlign,
    DataTableFilters,
    DataTableProps,
    RowDensity,
} from "@/types/data-table";

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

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
        if (value === undefined || value === null || value === "") continue;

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
        return Array.from({ length: last }, (_, i) => i + 1);
    }

    const start = Math.max(2, current - 1);
    const end = Math.min(last - 1, current + 1);
    const range: (number | "…")[] = [1];

    if (start > 2) range.push("…");
    for (let page = start; page <= end; page++) range.push(page);
    if (end < last - 1) range.push("…");
    range.push(last);

    return range;
}

function normalizeValue(val: unknown): string {
    if (val === undefined || val === null) return "";
    return String(val);
}

function hasActiveFilters(
    current: Record<string, unknown>,
    defaults: Record<string, unknown>,
    ignore: Set<string>,
): boolean {
    const keys = new Set([...Object.keys(current), ...Object.keys(defaults)]);
    for (const key of keys) {
        if (ignore.has(key)) continue;
        if (normalizeValue(current[key]) !== normalizeValue(defaults[key])) {
            return true;
        }
    }
    return false;
}

function alignClass(align: ColumnAlign = "left"): string {
    if (align === "right") return "text-right";
    if (align === "center") return "text-center";
    return "text-left";
}

function headerJustifyClass(align: ColumnAlign = "left"): string {
    if (align === "right") return "justify-end";
    if (align === "center") return "justify-center";
    return "justify-start";
}

function flattenToolbarItems(node: ReactNode): ReactNode[] {
    if (node === null || node === undefined || typeof node === "boolean") {
        return [];
    }

    if (Array.isArray(node)) {
        return node.flatMap(flattenToolbarItems);
    }

    if (isValidElement<{ children?: ReactNode }>(node)) {
        if (node.type === Fragment) {
            return flattenToolbarItems(node.props.children);
        }
        return [node];
    }

    return [node];
}

function getToolbarItemKey(item: ReactNode, index: number): string | number {
    if (isValidElement(item) && item.key !== null) {
        return item.key;
    }
    return index;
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
    showSearch = true,
    searchPlaceholder = "Search records…",
    toolbar,
    actions,
    actionsHeader = "Actions",
    stickyActions = false,
    stickyHeader = false,
    maxHeight,
    density: controlledDensity = "comfortable",
    showDensityToggle = false,
    verticalAlign = "middle",
    loading = false,
    emptyIcon = Search,
    emptyTitle = "No results found",
    emptyDescription = "Try adjusting your search or filter criteria.",
    emptyAction,
    pageSizeOptions = [10, 25, 50, 100],
    extraParams = {},
    showFilters = true,
    defaultSort = "order_number",
    defaultDir = "asc",
    onRowClick,
    onChange,
    onPageChange,
    selection,
    className,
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
    // Local UI state
    // ----------------------------------------------------------------------

    const [search, setSearch] = useState(() => String(filters?.search ?? ""));
    const [processing, setProcessing] = useState(false);
    const [density, setDensity] = useState<RowDensity>(controlledDensity);
    const isTyping = useRef(false);
    const searchTimerRef = useRef<number | null>(null);

    const isBusy = processing || loading;

    useEffect(() => {
        setDensity(controlledDensity);
    }, [controlledDensity]);

    useEffect(() => {
        if (isTyping.current) return;
        setSearch(String(filters?.search ?? ""));
    }, [filters?.search]);

    useEffect(() => {
        return () => {
            if (searchTimerRef.current) {
                window.clearTimeout(searchTimerRef.current);
            }
        };
    }, []);

    // ----------------------------------------------------------------------
    // Route & paging config
    // ----------------------------------------------------------------------

    const baseUrl = useMemo(
        () =>
            routeAction.url(
                routeParams as Record<
                    string,
                    string | number | boolean | undefined
                >,
            ),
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
            if (checked) next.add(key);
            else next.delete(key);
            selection.onChange(Array.from(next));
        },
        [selection],
    );

    const togglePageSelection = useCallback(
        (checked: boolean) => {
            if (!selection) return;
            const next = new Set(selection.selectedRowKeys);
            for (const key of visibleSelectableKeys) {
                if (checked) next.add(key);
                else next.delete(key);
            }
            selection.onChange(Array.from(next));
        },
        [selection, visibleSelectableKeys],
    );

    const clearSelection = useCallback(() => {
        selection?.onChange([]);
    }, [selection]);

    // ----------------------------------------------------------------------
    // Request helpers (fixed: overrides ALWAYS win over stale search)
    // ----------------------------------------------------------------------

    const notifyChange = useCallback(
        (patch: Record<string, unknown>) => {
            onChange?.(
                patch as unknown as Partial<F> & Record<string, unknown>,
            );
        },
        [onChange],
    );

    const visitQuery = useCallback(
        (params: Record<string, unknown>) => {
            router.get(baseUrl, compactParams(params), {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            });
        },
        [baseUrl],
    );

    const applyFilters = useCallback(
        (overrides: Record<string, unknown> = {}) => {
            const nextParams = {
                ...filters,
                ...extraParams,
                search,
                ...overrides,
                page: overrides.page ?? 1,
            };

            if (onChange) {
                notifyChange(nextParams);
                if (nextParams.page === 1) onPageChange?.(1);
                return;
            }

            visitQuery(nextParams);
        },
        [
            filters,
            extraParams,
            search,
            onChange,
            notifyChange,
            onPageChange,
            visitQuery,
        ],
    );

    // ----------------------------------------------------------------------
    // Search handlers (debounced typing + instant clear + Enter flush)
    // ----------------------------------------------------------------------

    const handleSearchInput = (value: string) => {
        isTyping.current = true;
        setSearch(value);

        if (searchTimerRef.current) {
            window.clearTimeout(searchTimerRef.current);
        }

        searchTimerRef.current = window.setTimeout(() => {
            applyFilters({ search: value, page: 1 });
        }, 300);
    };

    const flushSearch = (value: string) => {
        if (searchTimerRef.current) {
            window.clearTimeout(searchTimerRef.current);
            searchTimerRef.current = null;
        }
        applyFilters({ search: value, page: 1 });
    };

    const handleClearSearch = () => {
        isTyping.current = false;
        setSearch("");
        flushSearch("");
    };

    // ----------------------------------------------------------------------
    // Sorting
    // ----------------------------------------------------------------------

    const toggleSort = useCallback(
        (field: string) => {
            const next =
                filters?.sort === field
                    ? { dir: filters?.dir === "asc" ? "desc" : "asc" }
                    : { sort: field, dir: "asc" as const };

            applyFilters({ ...next, page: 1 });
        },
        [filters?.sort, filters?.dir, applyFilters],
    );

    // ----------------------------------------------------------------------
    // Active filter detection (checks custom toolbar filters too)
    // ----------------------------------------------------------------------

    const hasFilters = useMemo(() => {
        const defaults: Record<string, unknown> = {
            search: "",
            sort: defaultSort,
            dir: defaultDir,
        };
        return hasActiveFilters(
            filters ?? {},
            defaults,
            new Set(["per_page", "page"]),
        );
    }, [filters, defaultSort, defaultDir]);

    const clearFilters = useCallback(() => {
        if (searchTimerRef.current) {
            window.clearTimeout(searchTimerRef.current);
            searchTimerRef.current = null;
        }
        setSearch("");
        isTyping.current = false;

        const resetPayload: Record<string, unknown> = {
            search: "",
            sort: defaultSort,
            dir: defaultDir,
            per_page: perPage,
            page: 1,
        };

        if (onChange) {
            notifyChange(resetPayload);
            onPageChange?.(1);
            return;
        }

        visitQuery({ ...extraParams, ...resetPayload });
    }, [
        onChange,
        notifyChange,
        onPageChange,
        defaultSort,
        defaultDir,
        perPage,
        visitQuery,
        extraParams,
    ]);

    // ----------------------------------------------------------------------
    // Responsive single-row toolbar & overflow dialog
    // ----------------------------------------------------------------------

    const toolbarItems = useMemo(() => flattenToolbarItems(toolbar), [toolbar]);
    const itemCount = toolbarItems.length;

    const [visibleCount, setVisibleCount] = useState<number>(itemCount);
    const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);

    const filtersRowRef = useRef<HTMLDivElement | null>(null);
    const searchWrapRef = useRef<HTMLDivElement | null>(null);
    const resetWrapRef = useRef<HTMLDivElement | null>(null);
    const moreBtnMeasureRef = useRef<HTMLButtonElement | null>(null);
    const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
    const measuredWidthsRef = useRef<number[]>([]);
    const prevItemCountRef = useRef<number>(itemCount);

    const recalculateFilters = useCallback(() => {
        const rowEl = filtersRowRef.current;
        if (!rowEl || itemCount === 0) return;

        const rowWidth = rowEl.clientWidth;
        if (rowWidth <= 0) return;

        const computed = window.getComputedStyle(rowEl);
        const gap = parseFloat(computed.columnGap || computed.gap || "8") || 8;

        // Refresh widths for currently rendered filter items
        for (let i = 0; i < itemCount; i++) {
            const el = itemRefs.current[i];
            if (el) {
                measuredWidthsRef.current[i] = Math.ceil(
                    el.getBoundingClientRect().width,
                );
            }
        }

        // Wait until all item widths have been measured at least once
        for (let i = 0; i < itemCount; i++) {
            if (measuredWidthsRef.current[i] === undefined) return;
        }

        let reservedWidth = 0;
        if (searchWrapRef.current) {
            reservedWidth +=
                Math.ceil(searchWrapRef.current.getBoundingClientRect().width) +
                gap;
        }
        if (resetWrapRef.current) {
            reservedWidth +=
                Math.ceil(resetWrapRef.current.getBoundingClientRect().width) +
                gap;
        }

        const availableForFilters = Math.max(0, rowWidth - reservedWidth);
        const moreBtnWidth = moreBtnMeasureRef.current
            ? Math.ceil(moreBtnMeasureRef.current.getBoundingClientRect().width)
            : 120;

        // Check if all items fit without the "More filters" button
        let totalAll = 0;
        for (let i = 0; i < itemCount; i++) {
            totalAll += measuredWidthsRef.current[i];
            if (i > 0) totalAll += gap;
        }

        if (totalAll <= availableForFilters) {
            setVisibleCount((prev) => (prev === itemCount ? prev : itemCount));
            return;
        }

        // Find max items that fit alongside the "More filters" button
        let nextVisible = 0;
        let runningWidth = 0;
        for (let i = 0; i < itemCount; i++) {
            const itemWidth = measuredWidthsRef.current[i];
            const widthWithThisItem =
                runningWidth + (i > 0 ? gap : 0) + itemWidth;
            const totalWithMoreBtn = widthWithThisItem + gap + moreBtnWidth;

            if (totalWithMoreBtn <= availableForFilters) {
                runningWidth = widthWithThisItem;
                nextVisible = i + 1;
            } else {
                break;
            }
        }

        setVisibleCount((prev) => (prev === nextVisible ? prev : nextVisible));
    }, [itemCount]);

    useIsomorphicLayoutEffect(() => {
        if (prevItemCountRef.current !== itemCount) {
            prevItemCountRef.current = itemCount;
            measuredWidthsRef.current = [];
            itemRefs.current = [];
            setVisibleCount(itemCount);
            return;
        }

        recalculateFilters();
    }, [
        itemCount,
        visibleCount,
        hasFilters,
        showSearch,
        showDensityToggle,
        toolbar,
        recalculateFilters,
    ]);

    useEffect(() => {
        const rowEl = filtersRowRef.current;
        if (
            !rowEl ||
            itemCount === 0 ||
            typeof ResizeObserver === "undefined"
        ) {
            return;
        }

        const observer = new ResizeObserver(() => {
            recalculateFilters();
        });
        observer.observe(rowEl);
        return () => observer.disconnect();
    }, [itemCount, recalculateFilters]);

    const safeVisibleCount = Math.min(visibleCount, itemCount);
    const visibleToolbarItems = toolbarItems.slice(0, safeVisibleCount);
    const hiddenToolbarItems = toolbarItems.slice(safeVisibleCount);

    useEffect(() => {
        if (moreFiltersOpen && hiddenToolbarItems.length === 0) {
            setMoreFiltersOpen(false);
        }
    }, [moreFiltersOpen, hiddenToolbarItems.length]);

    // ----------------------------------------------------------------------
    // Pagination (fixed for Laravel LengthAwarePaginator URLs)
    // ----------------------------------------------------------------------

    const pageLinks = useMemo(
        () => buildPageRange(currentPage, lastPage),
        [currentPage, lastPage],
    );

    const navUrls = useMemo(() => {
        const prevFromLinks =
            links.find((item) => /previous|&laquo;/i.test(item.label))?.url ??
            null;
        const nextFromLinks =
            links.find((item) => /next|&raquo;/i.test(item.label))?.url ?? null;

        return {
            first: paginator?.first_page_url ?? null,
            prev: paginator?.prev_page_url ?? prevFromLinks,
            next: paginator?.next_page_url ?? nextFromLinks,
            last: paginator?.last_page_url ?? null,
        };
    }, [paginator, links]);

    const goToPage = useCallback(
        (page: number | "…") => {
            if (
                page === "…" ||
                page < 1 ||
                page > lastPage ||
                page === currentPage
            ) {
                return;
            }

            if (onPageChange) {
                onPageChange(page);
                return;
            }

            // Try matching Laravel's link list first
            const matched = links.find(
                (item) => decodeLabel(item.label).trim() === String(page),
            );
            if (matched?.url) {
                router.get(
                    matched.url,
                    {},
                    {
                        preserveScroll: true,
                        preserveState: true,
                        onStart: () => setProcessing(true),
                        onFinish: () => setProcessing(false),
                    },
                );
                return;
            }

            // Fallback: request explicit page param against baseUrl
            visitQuery({ ...filters, ...extraParams, search, page });
        },
        [
            lastPage,
            currentPage,
            onPageChange,
            links,
            visitQuery,
            filters,
            extraParams,
            search,
        ],
    );

    const handleNavClick = useCallback(
        (targetPage: number, directUrl: string | null) => {
            if (
                targetPage < 1 ||
                targetPage > lastPage ||
                targetPage === currentPage
            ) {
                return;
            }
            if (onPageChange) {
                onPageChange(targetPage);
                return;
            }
            if (directUrl) {
                router.get(
                    directUrl,
                    {},
                    {
                        preserveScroll: true,
                        preserveState: true,
                        onStart: () => setProcessing(true),
                        onFinish: () => setProcessing(false),
                    },
                );
                return;
            }
            goToPage(targetPage);
        },
        [lastPage, currentPage, onPageChange, goToPage],
    );

    const handlePerPageChange = useCallback(
        (value: string) => {
            applyFilters({ per_page: Number(value), page: 1 });
        },
        [applyFilters],
    );

    // ----------------------------------------------------------------------
    // Geometry & classes
    // ----------------------------------------------------------------------

    const isEmpty = !isBusy && rows.length === 0;
    const totalColumns =
        columns.length + (actions ? 1 : 0) + (selection ? 1 : 0);
    const cellPadClass = density === "compact" ? "py-2.5" : "py-3.5";
    const rowMinHeight = density === "compact" ? "h-10" : "h-13";
    const vAlignClass = verticalAlign === "top" ? "align-top" : "align-middle";

    // ----------------------------------------------------------------------
    // Render (Single unified hairline surface)
    // ----------------------------------------------------------------------

    return (
        <div
            className={cn(
                "w-full min-w-0 overflow-hidden rounded-xl border border-border bg-card",
                className,
            )}
        >
            {/* Unified Single-Line Toolbar */}
            {showFilters &&
                (showSearch ||
                    itemCount > 0 ||
                    hasFilters ||
                    showDensityToggle) && (
                    <div className="relative flex flex-nowrap items-center justify-between gap-2 border-b border-border px-4 py-3">
                        {/* Hidden reference button for exact width measurement */}
                        {itemCount > 0 && (
                            <Button
                                ref={moreBtnMeasureRef}
                                type="button"
                                variant="outline"
                                size="sm"
                                tabIndex={-1}
                                aria-hidden="true"
                                className="pointer-events-none invisible absolute -z-10 h-9 shrink-0 gap-1.5 px-2.5 text-xs font-medium"
                            >
                                <SlidersHorizontal className="h-3.5 w-3.5" />
                                <span className="sm:hidden">Filters</span>
                                <span className="hidden sm:inline">
                                    More filters
                                </span>
                                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[11px] font-semibold tabular-nums text-primary">
                                    {itemCount}
                                </span>
                            </Button>
                        )}

                        <div
                            ref={filtersRowRef}
                            className="flex min-w-0 flex-1 flex-nowrap items-center gap-2 overflow-hidden"
                        >
                            {showSearch && (
                                <div
                                    ref={searchWrapRef}
                                    className={cn(
                                        "relative shrink-0",
                                        itemCount > 0
                                            ? "w-[clamp(120px,32vw,256px)]"
                                            : "w-full sm:max-w-xs",
                                    )}
                                >
                                    <Search
                                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                                        aria-hidden="true"
                                    />

                                    <Input
                                        type="search"
                                        placeholder={searchPlaceholder}
                                        value={search}
                                        onChange={(e) =>
                                            handleSearchInput(e.target.value)
                                        }
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                flushSearch(search);
                                            }
                                        }}
                                        onBlur={() => {
                                            isTyping.current = false;
                                        }}
                                        className="h-9 border-border bg-background pl-9 pr-8 text-sm"
                                        aria-label={searchPlaceholder}
                                    />

                                    {search.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleClearSearch}
                                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                            aria-label="Clear search"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            )}

                            {visibleToolbarItems.map((item, idx) => (
                                <div
                                    key={getToolbarItemKey(item, idx)}
                                    ref={(el) => {
                                        itemRefs.current[idx] = el;
                                    }}
                                    className="shrink-0"
                                >
                                    {item}
                                </div>
                            ))}

                            {hiddenToolbarItems.length > 0 && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setMoreFiltersOpen(true)}
                                    className="h-9 shrink-0 gap-1.5 px-2.5 text-xs font-medium"
                                >
                                    <SlidersHorizontal className="h-3.5 w-3.5" />
                                    <span className="sm:hidden">Filters</span>
                                    <span className="hidden sm:inline">
                                        More filters
                                    </span>
                                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary/10 px-1 text-[11px] font-semibold tabular-nums text-primary">
                                        {hiddenToolbarItems.length}
                                    </span>
                                </Button>
                            )}

                            {hasFilters && (
                                <div ref={resetWrapRef} className="shrink-0">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={clearFilters}
                                        className="h-9 gap-1.5 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                                        title="Reset filters"
                                        aria-label="Reset filters"
                                    >
                                        <RotateCcw className="h-3.5 w-3.5" />
                                        <span className="hidden sm:inline">
                                            Reset
                                        </span>
                                    </Button>
                                </div>
                            )}
                        </div>

                        {showDensityToggle && (
                            <div
                                className="inline-flex shrink-0 items-center rounded-lg bg-muted p-0.5"
                                role="group"
                                aria-label="Table row density"
                            >
                                <button
                                    type="button"
                                    onClick={() => setDensity("compact")}
                                    className={cn(
                                        "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                                        density === "compact"
                                            ? "bg-background text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                    aria-pressed={density === "compact"}
                                    aria-label="Compact rows"
                                    title="Compact rows"
                                >
                                    <Rows3 className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">
                                        Compact
                                    </span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDensity("comfortable")}
                                    className={cn(
                                        "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors",
                                        density === "comfortable"
                                            ? "bg-background text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                    aria-pressed={density === "comfortable"}
                                    aria-label="Comfortable rows"
                                    title="Comfortable rows"
                                >
                                    <Rows2 className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">
                                        Cozy
                                    </span>
                                </button>
                            </div>
                        )}
                    </div>
                )}

            {/* Remaining Filters Dialog */}
            {itemCount > 0 && (
                <Dialog
                    open={moreFiltersOpen}
                    onOpenChange={setMoreFiltersOpen}
                >
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>More filters</DialogTitle>
                            <DialogDescription>
                                Refine your results using the remaining filters.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="grid grid-cols-1 gap-3 py-2 sm:grid-cols-2">
                            {hiddenToolbarItems.map((item, idx) => (
                                <div
                                    key={getToolbarItemKey(
                                        item,
                                        safeVisibleCount + idx,
                                    )}
                                    className="min-w-0 [&>*]:!w-full"
                                >
                                    {item}
                                </div>
                            ))}
                        </div>

                        <DialogFooter className="gap-2 sm:justify-between">
                            {hasFilters ? (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={clearFilters}
                                    className="gap-1.5 text-muted-foreground hover:text-foreground"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Reset filters
                                </Button>
                            ) : (
                                <div />
                            )}
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => setMoreFiltersOpen(false)}
                            >
                                Done
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}

            {/* Contextual Bulk Action Bar */}
            {selection && selectedKeys.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-primary/5 px-4 py-2 text-xs">
                    <div className="flex items-center gap-3">
                        <span className="font-semibold tabular-nums text-foreground">
                            {selectedKeys.length} selected
                        </span>
                        <button
                            type="button"
                            onClick={clearSelection}
                            className="font-medium text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline"
                        >
                            Clear selection
                        </button>
                    </div>
                    {selection.bulkActions && (
                        <div className="flex items-center gap-2">
                            {selection.bulkActions(
                                selectedKeys,
                                clearSelection,
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Progress Bar */}
            <div className="relative h-0.5 w-full overflow-hidden bg-transparent">
                {isBusy && (
                    <div className="h-full w-1/3 animate-pulse bg-primary/80" />
                )}
            </div>

            {/* Scrollable Table Viewport */}
            <div
                className={cn(
                    "relative w-full overflow-x-auto",
                    maxHeight && "overflow-y-auto",
                )}
                style={maxHeight ? { maxHeight } : undefined}
            >
                <Table className="w-full border-collapse">
                    <TableHeader
                        className={cn(
                            "bg-muted/40",
                            stickyHeader &&
                                "sticky top-0 z-20 backdrop-blur-sm",
                        )}
                    >
                        <TableRow className="border-b border-border hover:bg-transparent">
                            {selection && (
                                <TableHead className="w-11 px-4 text-center align-middle">
                                    <div className="flex items-center justify-center">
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
                                            disabled={
                                                selectableRows.length === 0 ||
                                                isBusy
                                            }
                                        />
                                    </div>
                                </TableHead>
                            )}

                            {columns.map((col) => {
                                const Icon = col.icon;
                                const align = col.align ?? "left";
                                const sortField = col.sortKey ?? col.key;
                                const isSorted = filters?.sort === sortField;
                                const ariaSort = isSorted
                                    ? filters?.dir === "asc"
                                        ? "ascending"
                                        : "descending"
                                    : "none";

                                const sortIcon = !col.sortable ? null : (
                                    <span
                                        className={cn(
                                            "inline-flex shrink-0 transition-opacity",
                                            isSorted
                                                ? "opacity-100 text-primary"
                                                : "opacity-35 group-hover:opacity-80",
                                        )}
                                        aria-hidden="true"
                                    >
                                        {!isSorted && (
                                            <ArrowUpDown className="h-3.5 w-3.5" />
                                        )}
                                        {isSorted && filters?.dir === "asc" && (
                                            <ArrowUp className="h-3.5 w-3.5" />
                                        )}
                                        {isSorted &&
                                            filters?.dir === "desc" && (
                                                <ArrowDown className="h-3.5 w-3.5" />
                                            )}
                                    </span>
                                );

                                return (
                                    <TableHead
                                        key={col.key}
                                        style={{
                                            width: col.width,
                                            minWidth: col.minWidth,
                                        }}
                                        className={cn(
                                            "h-10 whitespace-nowrap px-4 align-middle text-xs font-medium text-muted-foreground",
                                            alignClass(align),
                                            col.sticky === "left" &&
                                                "sticky left-0 z-10 bg-muted/95",
                                            col.sticky === "right" &&
                                                "sticky right-0 z-10 bg-muted/95",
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
                                                    toggleSort(sortField)
                                                }
                                                className={cn(
                                                    "group inline-flex w-full items-center gap-1.5 whitespace-nowrap rounded-sm py-1 text-xs font-medium transition-colors hover:text-foreground",
                                                    headerJustifyClass(align),
                                                    isSorted &&
                                                        "text-foreground",
                                                )}
                                            >
                                                {align === "right" && sortIcon}
                                                {Icon && (
                                                    <Icon
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                <span>{col.label}</span>
                                                {align !== "right" && sortIcon}
                                            </button>
                                        ) : (
                                            <span
                                                className={cn(
                                                    "inline-flex w-full items-center gap-1.5 whitespace-nowrap",
                                                    headerJustifyClass(align),
                                                )}
                                            >
                                                {Icon && (
                                                    <Icon
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                                <span>{col.label}</span>
                                            </span>
                                        )}
                                    </TableHead>
                                );
                            })}

                            {actions && (
                                <TableHead
                                    className={cn(
                                        "h-10 w-[1%] whitespace-nowrap px-4 text-right align-middle text-xs font-medium text-muted-foreground",
                                        stickyActions &&
                                            "sticky right-0 z-10 border-l border-border/60 bg-muted/95",
                                    )}
                                >
                                    <span className="sr-only">
                                        {actionsHeader}
                                    </span>
                                </TableHead>
                            )}
                        </TableRow>
                    </TableHeader>

                    <TableBody
                        className={cn(
                            "divide-y divide-border/70 transition-opacity duration-150",
                            processing &&
                                rows.length > 0 &&
                                "pointer-events-none opacity-60",
                        )}
                    >
                        {/* Skeleton loading rows when fetching with empty dataset */}
                        {isBusy &&
                            rows.length === 0 &&
                            Array.from({ length: Math.min(perPage, 6) }).map(
                                (_, rIdx) => (
                                    <TableRow
                                        key={`skeleton-${rIdx}`}
                                        className={rowMinHeight}
                                    >
                                        {selection && (
                                            <TableCell className="w-11 px-4 text-center align-middle">
                                                <div className="mx-auto h-4 w-4 animate-pulse rounded bg-muted" />
                                            </TableCell>
                                        )}
                                        {columns.map((col) => (
                                            <TableCell
                                                key={col.key}
                                                className={cn(
                                                    "px-4",
                                                    cellPadClass,
                                                    alignClass(col.align),
                                                )}
                                            >
                                                <div
                                                    className={cn(
                                                        "h-4 animate-pulse rounded bg-muted",
                                                        col.align === "right"
                                                            ? "ml-auto w-16"
                                                            : col.align ===
                                                                "center"
                                                              ? "mx-auto w-20"
                                                              : "w-3/4 max-w-[200px]",
                                                    )}
                                                />
                                            </TableCell>
                                        ))}
                                        {actions && (
                                            <TableCell className="w-[1%] whitespace-nowrap px-4 text-right align-middle">
                                                <div className="ml-auto h-7 w-16 animate-pulse rounded bg-muted" />
                                            </TableCell>
                                        )}
                                    </TableRow>
                                ),
                            )}

                        {/* Empty state */}
                        {isEmpty && (
                            <TableRow className="hover:bg-transparent">
                                <TableCell
                                    colSpan={totalColumns}
                                    className="p-0"
                                >
                                    <EmptyState
                                        icon={emptyIcon}
                                        title={emptyTitle}
                                        description={emptyDescription}
                                        action={
                                            emptyAction ??
                                            (hasFilters ? (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={clearFilters}
                                                >
                                                    Clear filters
                                                </Button>
                                            ) : undefined)
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        )}

                        {/* Populated rows */}
                        {!isEmpty &&
                            !(isBusy && rows.length === 0) &&
                            rows.map((row) => {
                                const key = rowKey(row);
                                const isSelected = selectedKeySet.has(key);
                                const isSelectable =
                                    selection !== undefined &&
                                    (selection.isRowSelectable?.(row) ?? true);

                                return (
                                    <TableRow
                                        key={key}
                                        data-state={
                                            isSelected ? "selected" : undefined
                                        }
                                        onClick={
                                            onRowClick
                                                ? () => onRowClick(row)
                                                : undefined
                                        }
                                        className={cn(
                                            "group transition-colors duration-150",
                                            rowMinHeight,
                                            isSelected
                                                ? "bg-primary/5 hover:bg-primary/8"
                                                : "hover:bg-muted/40",
                                            onRowClick && "cursor-pointer",
                                        )}
                                    >
                                        {selection && (
                                            <TableCell
                                                className={cn(
                                                    "w-11 px-4 text-center",
                                                    vAlignClass,
                                                )}
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                            >
                                                <div className="flex items-center justify-center">
                                                    {isSelectable ? (
                                                        <Checkbox
                                                            checked={isSelected}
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
                                                </div>
                                            </TableCell>
                                        )}

                                        {columns.map((col) => {
                                            const align = col.align ?? "left";
                                            return (
                                                <TableCell
                                                    key={col.key}
                                                    style={{
                                                        width: col.width,
                                                        minWidth: col.minWidth,
                                                    }}
                                                    className={cn(
                                                        "px-4 text-sm",
                                                        cellPadClass,
                                                        vAlignClass,
                                                        alignClass(align),
                                                        align === "right" &&
                                                            "tabular-nums",
                                                        col.truncate
                                                            ? "max-w-[260px] truncate"
                                                            : "whitespace-normal break-words",
                                                        col.sticky === "left" &&
                                                            "sticky left-0 z-10 bg-card group-hover:bg-muted/40",
                                                        col.sticky ===
                                                            "right" &&
                                                            "sticky right-0 z-10 bg-card group-hover:bg-muted/40",
                                                        col.className,
                                                    )}
                                                >
                                                    {col.cell(row)}
                                                </TableCell>
                                            );
                                        })}

                                        {actions && (
                                            <TableCell
                                                className={cn(
                                                    "w-[1%] whitespace-nowrap px-4 text-right",
                                                    cellPadClass,
                                                    vAlignClass,
                                                    stickyActions &&
                                                        "sticky right-0 z-10 border-l border-border/60 bg-card group-hover:bg-muted/40",
                                                )}
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                            >
                                                <div className="inline-flex items-center justify-end gap-1 text-muted-foreground transition-colors group-hover:text-foreground">
                                                    {actions(row)}
                                                </div>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                );
                            })}
                    </TableBody>
                </Table>
            </div>

            {/* Footer / Pagination */}
            <div className="flex flex-col gap-3 border-t border-border bg-muted/20 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    {showFilters && (
                        <div className="flex items-center gap-2">
                            <span className="whitespace-nowrap">
                                Rows per page
                            </span>
                            <Select
                                value={String(perPage)}
                                onValueChange={handlePerPageChange}
                            >
                                <SelectTrigger className="h-8 w-[72px] border-border bg-background text-xs tabular-nums">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {pageSizeOptions.map((size) => (
                                        <SelectItem
                                            key={size}
                                            value={String(size)}
                                            className="text-xs tabular-nums"
                                        >
                                            {size}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    <span className="tabular-nums">
                        {total === 0 ? (
                            "No results"
                        ) : (
                            <>
                                Showing{" "}
                                <span className="font-semibold text-foreground">
                                    {from}
                                </span>
                                {"–"}
                                <span className="font-semibold text-foreground">
                                    {to}
                                </span>{" "}
                                of{" "}
                                <span className="font-semibold text-foreground">
                                    {total}
                                </span>
                            </>
                        )}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        disabled={currentPage <= 1 || isBusy}
                        onClick={() => handleNavClick(1, navUrls.first)}
                        aria-label="First page"
                    >
                        <ChevronsLeft className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        disabled={currentPage <= 1 || isBusy}
                        onClick={() =>
                            handleNavClick(currentPage - 1, navUrls.prev)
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
                                aria-hidden="true"
                            >
                                …
                            </span>
                        ) : (
                            <Button
                                key={page}
                                type="button"
                                variant={
                                    page === currentPage ? "default" : "ghost"
                                }
                                size="icon"
                                onClick={() => goToPage(page)}
                                disabled={isBusy}
                                className={cn(
                                    "h-8 min-w-8 px-2 text-xs font-medium tabular-nums",
                                    page === currentPage &&
                                        "pointer-events-none",
                                )}
                                aria-current={
                                    page === currentPage ? "page" : undefined
                                }
                                aria-label={`Page ${page}`}
                            >
                                {page}
                            </Button>
                        ),
                    )}

                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-8 w-8"
                        disabled={currentPage >= lastPage || isBusy}
                        onClick={() =>
                            handleNavClick(currentPage + 1, navUrls.next)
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
                        disabled={currentPage >= lastPage || isBusy}
                        onClick={() => handleNavClick(lastPage, navUrls.last)}
                        aria-label="Last page"
                    >
                        <ChevronsRight className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
