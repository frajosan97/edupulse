// resources/js/types/data-table.ts
import type { ComponentType, ReactNode } from "react";

export type SortDirection = "asc" | "desc";
export type ColumnAlign = "left" | "center" | "right";
export type RowDensity = "compact" | "comfortable";
export type VerticalAlign = "top" | "middle";

/**
 * Shared RouteAction contract used by DataTable consumers.
 *
 * `url(params)` receives the current query params (page, sort, dir, filters)
 * and must return the full URL string the table should navigate to.
 */
export interface RouteAction {
    url: (
        params: Record<string, string | number | boolean | undefined>,
    ) => string;
}

/** @deprecated prefer {@link RouteAction}. Kept for backwards compatibility. */
export interface RouteActionLike {
    url: (params?: Record<string, unknown>) => string;
}

export interface DataTableFilters {
    search?: string;
    sort?: string;
    dir?: SortDirection;
    per_page?: number;
    page?: number;
    [key: string]: unknown;
}

export interface PaginatorLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface LengthAwarePaginator<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginatorLink[];
    path?: string;
    first_page_url?: string | null;
    last_page_url?: string | null;
    prev_page_url?: string | null;
    next_page_url?: string | null;
}

export interface DataTableColumn<T> {
    key: string;
    /** Optional backend sort field if different from key */
    sortKey?: string;
    label: string;
    sortable?: boolean;
    align?: ColumnAlign;
    /** Fixed or min width utility/CSS value, e.g. "240px" or "18%" */
    width?: string;
    minWidth?: string;
    truncate?: boolean;
    sticky?: "left" | "right";
    icon?: ComponentType<{
        className?: string;
        "aria-hidden"?: boolean | "true" | "false";
    }>;
    headerClassName?: string;
    className?: string;
    cell: (row: T) => ReactNode;
}

export interface DataTableSelection<T> {
    selectedRowKeys: Array<string | number>;
    onChange: (keys: Array<string | number>) => void;
    isRowSelectable?: (row: T) => boolean;
    /** Rendered inside the contextual bar when >= 1 row is selected */
    bulkActions?: (
        selectedKeys: Array<string | number>,
        clear: () => void,
    ) => ReactNode;
}

export interface DataTableProps<
    T,
    F extends DataTableFilters = DataTableFilters,
> {
    paginator: LengthAwarePaginator<T>;
    filters: F;
    columns: DataTableColumn<T>[];
    routeAction: RouteAction | RouteActionLike;
    routeParams?: Record<string, unknown>;
    rowKey: (row: T) => string | number;
    showSearch?: boolean;
    searchPlaceholder?: string;
    toolbar?: ReactNode;
    actions?: (row: T) => ReactNode;
    actionsHeader?: string;
    stickyActions?: boolean;
    stickyHeader?: boolean;
    maxHeight?: string;
    density?: RowDensity;
    showDensityToggle?: boolean;
    verticalAlign?: VerticalAlign;
    loading?: boolean;
    emptyIcon?: ComponentType<{ className?: string }>;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyAction?: ReactNode;
    pageSizeOptions?: number[];
    extraParams?: Record<string, unknown>;
    showFilters?: boolean;
    defaultSort?: string;
    defaultDir?: SortDirection;
    onRowClick?: (row: T) => void;
    onChange?: (patch: Partial<F> & Record<string, unknown>) => void;
    onPageChange?: (page: number) => void;
    selection?: DataTableSelection<T>;
    className?: string;
}