// resources/js/types/data-table.ts
import type { ComponentType, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { Paginator } from "@/types/paginator";

/** Base filter shape every DataTable expects. */
export interface DataTableFilters {
    search: string;
    sort: string;
    dir: "asc" | "desc";
    per_page?: number;
    [key: string]: string | number | boolean | undefined;
}

/** Optional convenience shape for simple pages. */
export interface SimpleFilters {
    search?: string;
    status?: string;
}

/** A single column definition. */
export interface DataTableColumn<T> {
    key: string;
    label: string;
    cell: (row: T) => ReactNode;
    sortable?: boolean;
    icon?: LucideIcon;
    headerClassName?: string;
    className?: string;
}

/** A Wayfinder-style route action: has a `.url(params)` builder. */
export interface RouteAction {
    url: (params?: Record<string, unknown>) => string;
}

/** Props for `<DataTable />`. */
export interface DataTableProps<
    T,
    F extends DataTableFilters = DataTableFilters,
> {
    paginator: Paginator<T>;
    filters: F;
    columns: DataTableColumn<T>[];
    routeAction: RouteAction;
    routeParams?: Record<string, unknown>;
    rowKey: (row: T) => string | number;
    searchPlaceholder?: string;
    toolbar?: ReactNode;
    actions?: (row: T) => ReactNode;
    emptyIcon?: LucideIcon | ComponentType<{ className?: string }>;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyAction?: ReactNode;
    pageSizeOptions?: number[];
    extraParams?: Record<string, unknown>;
    showFilters?: boolean;
    defaultSort?: string;
    defaultDir?: "asc" | "desc";
    onChange?: (patch: Partial<F> & Record<string, unknown>) => void;
    onPageChange?: (page: number) => void;
}