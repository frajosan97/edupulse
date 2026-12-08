import { Head, Link, usePage } from "@inertiajs/react";
import { useEffect, useMemo } from "react";
import {
    Activity,
    AlertTriangle,
    Building2,
    CheckCircle2,
    Database,
    Eye,
    HardDrive,
    Layers,
    Table2,
    Users,
    XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import type {
    DataTableColumn,
    DataTableFilters,
    RouteAction,
} from "@/types/data-table";

import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-cards";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { cn, formatNumber } from "@/lib/utils";

import {
    index as databaseIndex,
    show as databaseShow,
} from "@/routes/database";

import type { PaginatedData } from "@/types";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface TenantDatabase {
    id: string | number;
    name: string;
    database: string | null;
    institution_type: string;
    tenant_status: string;

    exists: boolean;
    database_status: DatabaseStatus;

    tables_count: number;
    total_rows: number;

    data_size_bytes: number;
    index_size_bytes: number;
    total_size_bytes: number;

    data_size_mb: number;
    index_size_mb: number;
    total_size_mb: number;

    error: string | null;
}

type DatabaseStatus = "available" | "missing" | "error" | "unknown";

interface DatabaseFiltersFull extends DataTableFilters {
    per_page: number;
}

interface DatabaseStatistics {
    total: number;
    available: number;
    missing: number;
    errors: number;
    tables: number;
    rows: number;
    storage: number;
}

interface Props {
    databases: PaginatedData<TenantDatabase>;
    filters?: Partial<DatabaseFiltersFull>;
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const DEFAULT_FILTERS: DatabaseFiltersFull = {
    search: "",
    sort: "name",
    dir: "desc",
    per_page: 10,
};

const INSTITUTION_LABELS: Record<string, string> = {
    primary: "Primary School",
    secondary: "Secondary School",
    college: "College",
    university: "University",
};

const DATABASE_STATUS_CONFIG: Record<
    DatabaseStatus,
    {
        label: string;
        className: string;
        icon: typeof CheckCircle2;
    }
> = {
    available: {
        label: "Available",
        className: "bg-[#16a34a] text-white hover:bg-[#16a34a]/90",
        icon: CheckCircle2,
    },
    missing: {
        label: "Missing",
        className: "bg-destructive text-destructive-foreground",
        icon: XCircle,
    },
    error: {
        label: "Inspection Error",
        className: "bg-[#eab308] text-white hover:bg-[#eab308]/90",
        icon: AlertTriangle,
    },
    unknown: {
        label: "Unknown",
        className: "bg-slate-500 text-white hover:bg-slate-500/90",
        icon: AlertTriangle,
    },
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatSize(mb: number): string {
    const size = Number(mb ?? 0);

    if (!Number.isFinite(size) || size < 0.01) {
        return "0 MB";
    }

    if (size >= 1024) {
        return `${(size / 1024).toFixed(2)} GB`;
    }

    return `${size.toFixed(2)} MB`;
}

function institutionLabel(type: string): string {
    return INSTITUTION_LABELS[type] ?? type;
}

function statusLabel(status: string): string {
    if (!status) return "Unknown";

    return status
        .replaceAll("_", " ")
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

function resolveFilters(
    filters?: Partial<DatabaseFiltersFull>,
): DatabaseFiltersFull {
    const dir =
        filters?.dir === "asc" || filters?.dir === "desc"
            ? filters.dir
            : DEFAULT_FILTERS.dir;

    return {
        search: filters?.search ?? DEFAULT_FILTERS.search,
        sort: filters?.sort ?? DEFAULT_FILTERS.sort,
        dir,
        per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
    };
}

/* -------------------------------------------------------------------------- */
/* Tenant Avatar                                                              */
/* -------------------------------------------------------------------------- */

function TenantAvatar({ name }: { name: string }) {
    const initial = name.trim().charAt(0).toUpperCase() || "?";

    return (
        <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted font-semibold text-foreground"
            aria-hidden="true"
        >
            {initial}
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Database Status                                                            */
/* -------------------------------------------------------------------------- */

function DatabaseStatusBadge({ status }: { status: DatabaseStatus }) {
    const config =
        DATABASE_STATUS_CONFIG[status] ?? DATABASE_STATUS_CONFIG.unknown;

    const Icon = config.icon;

    return (
        <Badge
            className={cn(
                "gap-1.5 rounded-full border-none px-2.5 py-0.5 font-medium",
                config.className,
            )}
        >
            <Icon className="h-3 w-3" />
            {config.label}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Tenant Status                                                              */
/* -------------------------------------------------------------------------- */

function TenantStatusBadge({ status }: { status: string }) {
    const normalizedStatus = status?.toLowerCase() ?? "unknown";

    const className =
        normalizedStatus === "active"
            ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
            : normalizedStatus === "suspended"
              ? "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400"
              : normalizedStatus === "cancelled"
                ? "border-destructive/20 bg-destructive/10 text-destructive"
                : "border-border bg-muted text-muted-foreground";

    return (
        <Badge
            variant="outline"
            className={cn("rounded-full font-medium", className)}
        >
            {statusLabel(normalizedStatus)}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function DatabaseIndex({ databases, filters }: Props) {
    const { flash } = usePage<{
        flash?: {
            success?: string | null;
            error?: string | null;
        } | null;
    }>().props;

    const resolvedFilters = useMemo(() => resolveFilters(filters), [filters]);

    const records = databases?.data ?? [];

    /* ---------------------------------------------------------------------- */
    /* Notifications                                                          */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        if (flash?.success) {
            toast.success(flash.success);
        }

        if (flash?.error) {
            toast.error(flash.error);
        }
    }, [flash?.success, flash?.error]);

    /* ---------------------------------------------------------------------- */
    /* Statistics                                                             */
    /* ---------------------------------------------------------------------- */

    const resolvedStats = useMemo<DatabaseStatistics>(() => {
        const available = records.filter(
            (database) => database.database_status === "available",
        );

        return {
            total: records.length,

            available: available.length,

            missing: records.filter(
                (database) => database.database_status === "missing",
            ).length,

            errors: records.filter(
                (database) => database.database_status === "error",
            ).length,

            tables: available.reduce(
                (total, database) => total + Number(database.tables_count ?? 0),
                0,
            ),

            rows: available.reduce(
                (total, database) => total + Number(database.total_rows ?? 0),
                0,
            ),

            storage: available.reduce(
                (total, database) =>
                    total + Number(database.total_size_bytes ?? 0),
                0,
            ),
        };
    }, [records]);

    const statCards: StatCardData[] = useMemo(
        () => [
            {
                id: "total-databases",
                label: "Tenant Databases",
                value: formatNumber(resolvedStats.total),
                description: "Registered tenants on this page",
                icon: Database,
            },
            {
                id: "available-databases",
                label: "Available",
                value: formatNumber(resolvedStats.available),
                description: "Successfully inspected databases",
                icon: CheckCircle2,
                tone: "success",
            },
            {
                id: "database-tables",
                label: "Total Tables",
                value: formatNumber(resolvedStats.tables),
                description: "Across available databases",
                icon: Layers,
            },
            {
                id: "database-storage",
                label: "Total Storage",
                value: formatSize(resolvedStats.storage / 1048576),
                description: "Combined data and index size",
                icon: HardDrive,
            },
        ],
        [resolvedStats],
    );

    /* ---------------------------------------------------------------------- */
    /* Routes                                                                 */
    /* ---------------------------------------------------------------------- */

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                databaseIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Active Filters                                                         */
    /* ---------------------------------------------------------------------- */

    const hasActiveFilters = Boolean(resolvedFilters.search);

    /* ---------------------------------------------------------------------- */
    /* Table Columns                                                          */
    /* ---------------------------------------------------------------------- */

    const columns: DataTableColumn<TenantDatabase>[] = useMemo(
        () => [
            {
                key: "name",
                label: "Tenant / Database",
                sortable: true,
                icon: Building2,
                headerClassName: "w-[30%]",

                cell: (database) => (
                    <div className="flex min-w-0 items-center gap-3">
                        <TenantAvatar name={database.name} />

                        <div className="min-w-0 space-y-1">
                            <div className="truncate font-semibold text-foreground">
                                {database.name}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                                <span>
                                    {institutionLabel(
                                        database.institution_type,
                                    )}
                                </span>

                                <span aria-hidden="true">·</span>

                                <span
                                    className="max-w-[180px] truncate font-mono"
                                    title={database.database ?? undefined}
                                >
                                    {database.database ?? "Not configured"}
                                </span>
                            </div>
                        </div>
                    </div>
                ),
            },

            {
                key: "tables_count",
                label: "Tables",
                sortable: true,
                icon: Table2,
                headerClassName: "hidden w-[12%] md:table-cell",
                className: "hidden md:table-cell",

                cell: (database) =>
                    database.database_status === "available" ? (
                        <span className="font-medium tabular-nums">
                            {formatNumber(database.tables_count)}
                        </span>
                    ) : (
                        <span className="text-muted-foreground">—</span>
                    ),
            },

            {
                key: "total_rows",
                label: "Estimated Rows",
                sortable: true,
                icon: Activity,
                headerClassName: "hidden w-[16%] lg:table-cell",
                className: "hidden lg:table-cell",

                cell: (database) =>
                    database.database_status === "available" ? (
                        <span className="tabular-nums">
                            {formatNumber(database.total_rows)}
                        </span>
                    ) : (
                        <span className="text-muted-foreground">—</span>
                    ),
            },

            {
                key: "total_size_bytes",
                label: "Storage",
                sortable: true,
                icon: HardDrive,
                headerClassName: "w-[16%]",

                cell: (database) =>
                    database.database_status === "available" ? (
                        <div className="space-y-1">
                            <div className="font-semibold tabular-nums text-foreground">
                                {formatSize(database.total_size_mb)}
                            </div>

                            <div className="text-xs text-muted-foreground">
                                Data + Index
                            </div>
                        </div>
                    ) : (
                        <span className="text-muted-foreground">—</span>
                    ),
            },

            {
                key: "database_status",
                label: "Database Status",
                sortable: true,
                icon: Database,
                headerClassName: "w-[17%]",

                cell: (database) => (
                    <div className="space-y-1.5">
                        <DatabaseStatusBadge
                            status={database.database_status}
                        />

                        <div className="text-xs text-muted-foreground">
                            Tenant: {statusLabel(database.tenant_status)}
                        </div>
                    </div>
                ),
            },
        ],
        [],
    );

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title="Tenant Databases" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Tenant Databases"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <Database className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Monitor tenant databases, storage consumption, table
                            counts and database health.
                        </p>
                    }
                />

                <StatsCards data={statCards} />

                <DataTable<TenantDatabase, DatabaseFiltersFull>
                    paginator={databases}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(database) => database.id}
                    searchPlaceholder="Search by tenant, database or status…"
                    emptyIcon={Database}
                    emptyTitle="No tenant databases found"
                    emptyDescription={
                        hasActiveFilters
                            ? "Try adjusting your search."
                            : "There are no registered tenant databases yet."
                    }
                    actions={(database) => (
                        <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                        >
                            <Link
                                href={databaseShow(database.id).url}
                                aria-label={`Show database for ${database.name}`}
                                title="Show database"
                            >
                                <Eye className="h-4 w-4" />
                            </Link>
                        </Button>
                    )}
                />
            </div>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/* Layout                                                                     */
/* -------------------------------------------------------------------------- */

DatabaseIndex.layout = {
    breadcrumbs: [
        {
            title: "Tenant Databases",
            href: "/database",
        },
    ],
};
