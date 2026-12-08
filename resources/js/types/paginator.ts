// resources/js/types/paginator.ts
export interface PaginatorLink {
    url: string | null;
    label: string;
    active: boolean;
}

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

/** Aliases kept for backward/import ergonomics. */
export type PaginatedData<T> = Paginator<T>;
export type Paginated<T> = Paginator<T>;
export type PaginationLink = PaginatorLink;

/** What the server sends before/without pagination (e.g. option lists). */
export type Unpaginated<T> = {
    data: T[];
    total: number;
};