// resources/js/types/data-table.ts
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import type { PaginatedData } from "@/types/paginator";

export interface DataTableFilters {
    search: string;
    sort: string;
    dir: "asc" | "desc";
    per_page?: number;
    [key: string]: string | number | boolean | undefined;
}

export interface Column<T> {
    key: string;
    label: string;
    icon?: LucideIcon;
    sortable?: boolean;
    headerClassName?: string;
    className?: string;
    cell: (row: T) => ReactNode;
}

export interface WayfinderRouteAction {
    url: (params?: any, options?: any) => string;
}

export interface DataTableProps<
    T,
    F extends DataTableFilters = DataTableFilters,
> {
    paginator: PaginatedData<T>;
    filters: F;
    columns: Column<T>[];

    routeAction: WayfinderRouteAction;

    routeParams?: Record<string, string | number>;
    rowKey: (row: T) => string | number;
    searchPlaceholder?: string;
    toolbar?: ReactNode;
    actions?: (row: T) => ReactNode;
    emptyIcon?: LucideIcon;
    emptyTitle?: string;
    emptyDescription?: string;
    emptyAction?: ReactNode;
    pageSizeOptions?: number[];
    extraParams?: Record<string, unknown>;
    showFilters?: boolean;
    defaultSort?: string;
    defaultDir?: "asc" | "desc";

    // Client-side mode
    onChange?: (
        patch: Partial<DataTableFilters> & Record<string, unknown>,
    ) => void;
    onPageChange?: (page: number) => void;
}