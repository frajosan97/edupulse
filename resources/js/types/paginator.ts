// resources/js/types/paginator.d.ts

export interface PaginatorLink {
    url: string | null;
    label: string;
    active: boolean;
}

/**
 * Canonical paginator shape — mirrors Laravel's `->paginate()` JSON exactly.
 *
 * This is the SINGLE source of truth for paginated responses across the app.
 * Both `Paginator<T>` and `PaginatedData<T>` resolve to this one interface.
 *
 * Fields:
 *   - `data`            → the rows for the current page
 *   - `current_page`    → 1-based page number
 *   - `last_page`       → total pages
 *   - `per_page`        → rows per page
 *   - `total`           → total rows across all pages
 *   - `from` / `to`     → row range on the current page (null when empty)
 *   - `path`            → base URL
 *   - `*_url`           → Laravel's pre-built pagination URLs
 *   - `links`           → full link list (previous / numbered / next)
 */
export interface Paginator<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    path: string;
    first_page_url: string;
    last_page_url: string;
    next_page_url: string | null;
    prev_page_url: string | null;
    links: PaginatorLink[];
}

/** Alias — every existing page imports `PaginatedData<T>`. */
export type PaginatedData<T> = Paginator<T>;
export type Paginated<T> = Paginator<T>;
export type PaginationLink = PaginatorLink;