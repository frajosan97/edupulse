// resources/js/pages/landlord/database/show.tsx

import { Head, router, usePage } from "@inertiajs/react";
import { useEffect, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { motion } from "framer-motion";
import {
    AlertCircle,
    CheckCircle2,
    ChevronDown,
    Clock,
    Database,
    Download,
    FileCode2,
    FileSpreadsheet,
    HardDrive,
    Info,
    Layers,
    Play,
    Rows3,
    Server,
    Sprout,
    Table2,
    XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { cn } from "@/lib/utils";

import { index as databasesIndex } from "@/routes/database";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

interface TenantDatabaseTable {
    name: string;
    rows: number;
    data_size_bytes: number;
    index_size_bytes: number;
    total_size_bytes: number;
    data_size_mb: number;
    index_size_mb: number;
    total_size_mb: number;
}

interface TenantDatabase {
    id: string | number;
    name: string | null;
    database: string | null;
    institution_type: string | null;
    tenant_status: string | null;
    exists: boolean;
    database_status: "available" | "missing" | "error" | "unknown";
    tables_count: number;
    total_rows: number;
    data_size_bytes: number;
    index_size_bytes: number;
    total_size_bytes: number;
    data_size_mb: number;
    index_size_mb: number;
    total_size_mb: number;
    tables: TenantDatabaseTable[];
    error: string | null;
}

interface Props {
    database: TenantDatabase;
}

type Tab = "overview" | "tables";
type DatabaseStatus = TenantDatabase["database_status"];
type DatabaseAction = "migrate" | "seed" | null;

interface StatusConfig {
    label: string;
    className: string;
    icon: ComponentType<{ className?: string }>;
}

const easeOut = [0.16, 1, 0.3, 1] as const;

/* -------------------------------------------------------------------------- */
/*                            Status configuration                            */
/* -------------------------------------------------------------------------- */

const DATABASE_STATUS_MAP: Record<DatabaseStatus, StatusConfig> = {
    available: {
        label: "Available",
        className: "bg-emerald-600 text-white",
        icon: CheckCircle2,
    },
    missing: {
        label: "Missing",
        className: "bg-amber-500 text-white",
        icon: AlertCircle,
    },
    error: {
        label: "Inspection failed",
        className: "bg-red-600 text-white",
        icon: XCircle,
    },
    unknown: {
        label: "Unknown",
        className: "bg-slate-500 text-white",
        icon: Clock,
    },
};

function StatusBadge({ status }: { status: DatabaseStatus }) {
    const config = DATABASE_STATUS_MAP[status] ?? DATABASE_STATUS_MAP.unknown;
    const Icon = config.icon;

    return (
        <Badge
            className={cn(
                "rounded-full border-none px-3 py-1 font-semibold",
                config.className,
            )}
        >
            <Icon className="mr-1.5 h-3.5 w-3.5" />
            {config.label}
        </Badge>
    );
}

function TenantStatusBadge({ status }: { status: string | null | undefined }) {
    const normalized = (status ?? "unknown").toLowerCase();

    const styles: Record<string, string> = {
        active: "bg-emerald-600 text-white",
        pending: "bg-amber-500 text-white",
        suspended: "bg-red-600 text-white",
        cancelled: "bg-slate-500 text-white",
    };

    return (
        <Badge
            className={cn(
                "rounded-full border-none px-3 py-1 font-semibold capitalize",
                styles[normalized] ?? "bg-slate-500 text-white",
            )}
        >
            {normalized.replace(/_/g, " ")}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
/* -------------------------------------------------------------------------- */

function numeric(value: number | string | null | undefined): number {
    const parsed = Number(value ?? 0);
    return Number.isFinite(parsed) ? parsed : 0;
}

function formatNumber(value: number | string | null | undefined): string {
    return new Intl.NumberFormat("en-KE").format(numeric(value));
}

function formatBytes(value: number | string | null | undefined): string {
    const bytes = numeric(value);

    if (bytes <= 0) return "0 Bytes";

    const units = ["Bytes", "KB", "MB", "GB", "TB"];

    const index = Math.min(
        Math.floor(Math.log(bytes) / Math.log(1024)),
        units.length - 1,
    );

    return `${(bytes / Math.pow(1024, index)).toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

function formatInstitutionType(value: string | null | undefined): string {
    if (!value) return "—";

    return value
        .replace(/[_-]/g, " ")
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

function tenantInitials(name: string | null | undefined): string {
    return (
        (name ?? "")
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part.charAt(0).toUpperCase())
            .join("") || "DB"
    );
}

function percentage(value: number, total: number): number {
    if (total <= 0) return 0;

    return Math.min(100, Math.max(0, (value / total) * 100));
}

/* -------------------------------------------------------------------------- */
/*                                  Components                                */
/* -------------------------------------------------------------------------- */

/* -------------------------------- Avatar --------------------------------- */

function TenantAvatar({ name }: { name: string | null | undefined }) {
    return (
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
            <span className="text-lg font-bold">{tenantInitials(name)}</span>
        </div>
    );
}

/* ------------------------------- Detail row ------------------------------ */

function DetailRow({
    icon: Icon,
    label,
    children,
}: {
    icon: ComponentType<{ className?: string }>;
    label: string;
    children: ReactNode;
}) {
    return (
        <div className="flex items-start gap-3 py-3.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Icon className="h-3.5 w-3.5" />
            </div>

            <div className="min-w-0 flex-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {label}
                </div>

                <div className="mt-1 break-words text-sm text-foreground">
                    {children}
                </div>
            </div>
        </div>
    );
}

/* ------------------------------ Storage card ----------------------------- */

function StorageBreakdown({
    dataSize,
    indexSize,
    totalSize,
}: {
    dataSize: number;
    indexSize: number;
    totalSize: number;
}) {
    const dataPercentage = percentage(dataSize, totalSize);
    const indexPercentage = percentage(indexSize, totalSize);

    return (
        <div className="space-y-4 rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h3 className="font-semibold text-foreground">
                        Storage breakdown
                    </h3>

                    <p className="mt-0.5 text-xs text-muted-foreground">
                        Database data and index allocation
                    </p>
                </div>

                <HardDrive className="h-5 w-5 text-muted-foreground" />
            </div>

            <div className="h-3 overflow-hidden rounded-full bg-muted">
                <div className="flex h-full w-full">
                    <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${dataPercentage}%` }}
                    />

                    <div
                        className="h-full bg-amber-500 transition-all"
                        style={{ width: `${indexPercentage}%` }}
                    />
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
                <div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="h-2.5 w-2.5 rounded-sm bg-primary" />
                        Data size
                    </div>

                    <p className="mt-1 font-semibold text-foreground">
                        {formatBytes(dataSize)}
                    </p>

                    <p className="text-xs text-muted-foreground">
                        {dataPercentage.toFixed(1)}%
                    </p>
                </div>

                <div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
                        Index size
                    </div>

                    <p className="mt-1 font-semibold text-foreground">
                        {formatBytes(indexSize)}
                    </p>

                    <p className="text-xs text-muted-foreground">
                        {indexPercentage.toFixed(1)}%
                    </p>
                </div>

                <div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="h-2.5 w-2.5 rounded-sm bg-muted-foreground" />
                        Total size
                    </div>

                    <p className="mt-1 font-semibold text-foreground">
                        {formatBytes(totalSize)}
                    </p>

                    <p className="text-xs text-muted-foreground">
                        100% allocated
                    </p>
                </div>
            </div>
        </div>
    );
}

/* ------------------------------ Tables list ------------------------------ */

function TablesTable({ tables }: { tables: TenantDatabaseTable[] }) {
    if (tables.length === 0) {
        return (
            <div className="rounded-lg border border-dashed py-10 text-center">
                <Table2 className="mx-auto h-7 w-7 text-muted-foreground" />

                <p className="mt-2 text-sm text-muted-foreground">
                    No tables found in this database.
                </p>
            </div>
        );
    }

    return (
        <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
                <thead className="bg-muted/40 text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                        <th className="px-3 py-2 font-semibold">Table</th>

                        <th className="px-3 py-2 text-right font-semibold">
                            Rows
                        </th>

                        <th className="px-3 py-2 text-right font-semibold">
                            Data
                        </th>

                        <th className="px-3 py-2 text-right font-semibold">
                            Index
                        </th>

                        <th className="px-3 py-2 text-right font-semibold">
                            Total
                        </th>
                    </tr>
                </thead>

                <tbody className="divide-y divide-border">
                    {tables.map((table) => (
                        <tr key={table.name} className="align-middle">
                            <td className="px-3 py-2.5">
                                <div className="flex items-center gap-2 font-medium text-foreground">
                                    <Table2 className="h-4 w-4 shrink-0 text-muted-foreground" />

                                    <span className="break-all">
                                        {table.name}
                                    </span>
                                </div>
                            </td>

                            <td className="px-3 py-2.5 text-right text-foreground">
                                {formatNumber(table.rows)}
                            </td>

                            <td className="px-3 py-2.5 text-right text-muted-foreground">
                                {formatBytes(table.data_size_bytes)}
                            </td>

                            <td className="px-3 py-2.5 text-right text-muted-foreground">
                                {formatBytes(table.index_size_bytes)}
                            </td>

                            <td className="px-3 py-2.5 text-right font-semibold text-foreground">
                                {formatBytes(table.total_size_bytes)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/*                                    Page                                    */
/* -------------------------------------------------------------------------- */

export default function DatabaseShow({ database }: Props) {
    const { flash } = usePage<{
        flash?: {
            success?: string;
            error?: string;
        };
    }>().props;

    const [tab, setTab] = useState<Tab>("overview");

    const [activeAction, setActiveAction] = useState<DatabaseAction>(null);

    const [pendingAction, setPendingAction] = useState<DatabaseAction>(null);

    const tables = database.tables ?? [];
    const tableCount = tables.length;

    const dataSize = numeric(database.data_size_bytes);
    const indexSize = numeric(database.index_size_bytes);
    const totalSize = numeric(database.total_size_bytes);

    const databaseStatus = database.database_status ?? "unknown";

    const isDatabaseReady =
        database.exists && !database.error && databaseStatus === "available";

    /*
    |--------------------------------------------------------------------------
    | Tenant database endpoints
    |--------------------------------------------------------------------------
    |
    | POST /database/{tenant}/migrate
    | POST /database/{tenant}/seed
    | GET  /database/{tenant}/export/excel
    | GET  /database/{tenant}/export/sql
    |
    */

    const databaseUrl = `/database/${encodeURIComponent(String(database.id))}`;

    /* ---------------------------------------------------------------------- */
    /*                              Flash messages                            */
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
    /*                            Database actions                            */
    /* ---------------------------------------------------------------------- */

    const handleDatabaseAction = (action: "migrate" | "seed") => {
        if (!isDatabaseReady || activeAction) return;

        setPendingAction(action);
    };

    const confirmDatabaseAction = () => {
        if (!pendingAction || !isDatabaseReady || activeAction) return;

        const action = pendingAction;

        setPendingAction(null);
        setActiveAction(action);

        router.post(
            `${databaseUrl}/${action}`,
            {},
            {
                preserveScroll: true,

                onSuccess: () => {
                    toast.success(
                        action === "migrate"
                            ? "Database migrations completed."
                            : "Database seeding completed.",
                    );
                },

                onError: () => {
                    toast.error(
                        action === "migrate"
                            ? "Failed to run database migrations."
                            : "Failed to run database seeders.",
                    );
                },

                onFinish: () => {
                    setActiveAction(null);
                },
            },
        );
    };

    /* ---------------------------------------------------------------------- */
    /*                                Database export                         */
    /* ---------------------------------------------------------------------- */

    const handleExport = (format: "excel" | "sql") => {
        if (!isDatabaseReady) {
            toast.error("The tenant database is unavailable.");
            return;
        }

        window.location.assign(`${databaseUrl}/export/${format}`);
    };

    /* ---------------------------------------------------------------------- */
    /*                                   Tabs                                 */
    /* ---------------------------------------------------------------------- */

    const tabs: {
        id: Tab;
        label: string;
        icon: ComponentType<{ className?: string }>;
        badge?: number;
    }[] = [
        {
            id: "overview",
            label: "Overview",
            icon: Info,
        },
        {
            id: "tables",
            label: "Tables",
            icon: Layers,
            badge: tableCount,
        },
    ];

    /* ---------------------------------------------------------------------- */
    /*                                Statistics                              */
    /* ---------------------------------------------------------------------- */

    const statCards: StatCardData[] = [
        {
            id: "tables",
            label: "Tables",
            value: formatNumber(database.tables_count),
            icon: Layers,
            accent: true,
        },
        {
            id: "rows",
            label: "Total rows",
            value: formatNumber(database.total_rows),
            icon: Rows3,
        },
        {
            id: "data",
            label: "Data size",
            value: formatBytes(dataSize),
            icon: Database,
        },
        {
            id: "storage",
            label: "Total storage",
            value: formatBytes(totalSize),
            icon: HardDrive,
        },
    ];

    /* ---------------------------------------------------------------------- */
    /*                                  Render                                */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title={`Database - ${database.name ?? "Tenant"}`} />

            <div className="mx-auto w-full max-w-5xl space-y-4 p-4 md:p-6">
                {/* Page header */}
                <PageHeader
                    title={database.name?.trim() || "Tenant Database"}
                    icon={<TenantAvatar name={database.name} />}
                    meta={
                        <>
                            <span>
                                Database:{" "}
                                <span className="font-medium text-foreground">
                                    {database.database || "Not configured"}
                                </span>
                            </span>

                            <span className="mx-2">•</span>

                            <span>
                                {formatInstitutionType(
                                    database.institution_type,
                                )}
                            </span>

                            <span className="mx-2">•</span>

                            <span>
                                {formatNumber(database.tables_count)} tables
                            </span>
                        </>
                    }
                    statuses={
                        <>
                            <StatusBadge status={databaseStatus} />

                            <TenantStatusBadge
                                status={database.tenant_status}
                            />
                        </>
                    }
                    backHref={databasesIndex.url()}
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            {/* Migrate */}
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={
                                    !isDatabaseReady || activeAction !== null
                                }
                                onClick={() => handleDatabaseAction("migrate")}
                                title="Run tenant database migrations"
                            >
                                <Play
                                    className={cn(
                                        "mr-1.5 h-4 w-4",
                                        activeAction === "migrate" &&
                                            "animate-pulse",
                                    )}
                                />

                                {activeAction === "migrate"
                                    ? "Migrating..."
                                    : "Migrate"}
                            </Button>

                            {/* Seed */}
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={
                                    !isDatabaseReady || activeAction !== null
                                }
                                onClick={() => handleDatabaseAction("seed")}
                                title="Run tenant database seeders"
                            >
                                <Sprout
                                    className={cn(
                                        "mr-1.5 h-4 w-4",
                                        activeAction === "seed" &&
                                            "animate-pulse",
                                    )}
                                />

                                {activeAction === "seed"
                                    ? "Seeding..."
                                    : "Seed"}
                            </Button>

                            {/* Export dropdown */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        disabled={!isDatabaseReady}
                                    >
                                        <Download className="mr-1.5 h-4 w-4" />
                                        Export
                                        <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
                                    </Button>
                                </DropdownMenuTrigger>

                                <DropdownMenuContent
                                    align="end"
                                    className="w-48"
                                >
                                    <DropdownMenuItem
                                        onSelect={() => handleExport("excel")}
                                        className="cursor-pointer"
                                    >
                                        <FileSpreadsheet className="mr-2 h-4 w-4 text-emerald-600" />
                                        Export as Excel
                                    </DropdownMenuItem>

                                    <DropdownMenuItem
                                        onSelect={() => handleExport("sql")}
                                        className="cursor-pointer"
                                    >
                                        <FileCode2 className="mr-2 h-4 w-4 text-blue-600" />
                                        Export as SQL
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    }
                />

                {/* Statistics */}
                <StatsCards data={statCards} />

                {/* Database inspection error */}
                {database.error && (
                    <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-400"
                    >
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />

                        <div className="min-w-0">
                            <p className="font-semibold">
                                Database inspection failed
                            </p>

                            <p className="mt-1 break-words text-sm">
                                {database.error}
                            </p>
                        </div>
                    </motion.div>
                )}

                {/* Database unavailable */}
                {!isDatabaseReady && !database.error && (
                    <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />

                        <p>
                            Database management actions are unavailable because
                            this tenant database is not ready.
                        </p>
                    </div>
                )}

                {/* Tabs */}
                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: 0.4,
                        delay: 0.2,
                        ease: easeOut,
                    }}
                    className="rounded-xl border bg-card shadow-sm"
                >
                    {/* Tab navigation */}
                    <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b px-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                        {tabs.map((item) => {
                            const Icon = item.icon;
                            const active = tab === item.id;

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setTab(item.id)}
                                    aria-current={active ? "page" : undefined}
                                    className={cn(
                                        "relative flex shrink-0 items-center gap-1.5 px-3 py-3 text-sm font-medium transition-colors",
                                        active
                                            ? "text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" />

                                    {item.label}

                                    {item.badge !== undefined &&
                                        item.badge > 0 && (
                                            <span className="ml-0.5 rounded-full bg-muted px-1.5 text-[10px] font-semibold text-muted-foreground">
                                                {item.badge}
                                            </span>
                                        )}

                                    {active && (
                                        <motion.div
                                            layoutId="database-tab-underline"
                                            className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary"
                                            transition={{
                                                type: "spring",
                                                stiffness: 380,
                                                damping: 30,
                                            }}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <div className="p-4 md:p-5">
                        {/* Overview */}
                        {tab === "overview" && (
                            <div className="space-y-5">
                                <div className="divide-y divide-border">
                                    <DetailRow
                                        icon={Database}
                                        label="Tenant name"
                                    >
                                        {database.name || "—"}
                                    </DetailRow>

                                    <DetailRow
                                        icon={Server}
                                        label="Database name"
                                    >
                                        {database.database || "Not configured"}
                                    </DetailRow>

                                    <DetailRow icon={Info} label="Tenant ID">
                                        {database.id}
                                    </DetailRow>

                                    <DetailRow
                                        icon={Layers}
                                        label="Institution type"
                                    >
                                        {formatInstitutionType(
                                            database.institution_type,
                                        )}
                                    </DetailRow>

                                    <DetailRow
                                        icon={CheckCircle2}
                                        label="Database existence"
                                    >
                                        {database.exists ? (
                                            <span className="font-medium text-emerald-600">
                                                Database exists
                                            </span>
                                        ) : (
                                            <span className="font-medium text-amber-600">
                                                Database does not exist
                                            </span>
                                        )}
                                    </DetailRow>

                                    <DetailRow
                                        icon={Server}
                                        label="Database status"
                                    >
                                        <StatusBadge status={databaseStatus} />
                                    </DetailRow>

                                    <DetailRow
                                        icon={Info}
                                        label="Tenant status"
                                    >
                                        <TenantStatusBadge
                                            status={database.tenant_status}
                                        />
                                    </DetailRow>
                                </div>

                                <Separator />

                                {database.exists && !database.error && (
                                    <StorageBreakdown
                                        dataSize={dataSize}
                                        indexSize={indexSize}
                                        totalSize={totalSize}
                                    />
                                )}

                                {!database.exists && (
                                    <div className="rounded-lg border border-dashed py-8 text-center">
                                        <Database className="mx-auto h-7 w-7 text-muted-foreground" />

                                        <p className="mt-2 font-medium text-foreground">
                                            Database unavailable
                                        </p>

                                        <p className="mt-1 text-sm text-muted-foreground">
                                            Database statistics and table
                                            information are unavailable.
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Tables */}
                        {tab === "tables" && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <h3 className="font-semibold text-foreground">
                                            Database tables
                                        </h3>

                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            Storage and row statistics for each
                                            table.
                                        </p>
                                    </div>

                                    <Badge
                                        variant="secondary"
                                        className="rounded-full"
                                    >
                                        {formatNumber(tableCount)} tables
                                    </Badge>
                                </div>

                                {!database.exists || database.error ? (
                                    <div className="rounded-lg border border-dashed py-10 text-center">
                                        <Table2 className="mx-auto h-7 w-7 text-muted-foreground" />

                                        <p className="mt-2 text-sm text-muted-foreground">
                                            Table information is unavailable.
                                        </p>
                                    </div>
                                ) : (
                                    <TablesTable tables={tables} />
                                )}

                                {database.exists &&
                                    !database.error &&
                                    tableCount > 0 && (
                                        <div className="flex flex-wrap justify-between gap-3 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
                                            <span>
                                                Total rows:{" "}
                                                <strong className="text-foreground">
                                                    {formatNumber(
                                                        database.total_rows,
                                                    )}
                                                </strong>
                                            </span>

                                            <span>
                                                Total size:{" "}
                                                <strong className="text-foreground">
                                                    {formatBytes(totalSize)}
                                                </strong>
                                            </span>
                                        </div>
                                    )}
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>

            {/* ---------------------------------------------------------------- */}
            {/*                    Database action confirmation                  */}
            {/* ---------------------------------------------------------------- */}

            <AlertDialog
                open={pendingAction !== null}
                onOpenChange={(open) => {
                    if (!open && activeAction === null) {
                        setPendingAction(null);
                    }
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {pendingAction === "migrate"
                                ? "Run database migrations?"
                                : "Run database seeders?"}
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            {pendingAction === "migrate" ? (
                                <>
                                    You are about to run pending migrations
                                    against{" "}
                                    <strong className="font-semibold text-foreground">
                                        {database.name || "this tenant"}
                                    </strong>
                                    's database. This operation may modify the
                                    database structure. Make sure you have a
                                    recent backup before proceeding.
                                </>
                            ) : (
                                <>
                                    You are about to run database seeders
                                    against{" "}
                                    <strong className="font-semibold text-foreground">
                                        {database.name || "this tenant"}
                                    </strong>
                                    's database. Depending on the seeder
                                    implementation, existing records may be
                                    inserted or updated.
                                </>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={activeAction !== null}>
                            Cancel
                        </AlertDialogCancel>

                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                confirmDatabaseAction();
                            }}
                            disabled={activeAction !== null || !isDatabaseReady}
                            className={cn(
                                pendingAction === "seed" &&
                                    "bg-emerald-600 text-white hover:bg-emerald-700",
                            )}
                        >
                            {pendingAction === "migrate" ? (
                                <>
                                    <Play className="mr-2 h-4 w-4" />
                                    Run migrations
                                </>
                            ) : (
                                <>
                                    <Sprout className="mr-2 h-4 w-4" />
                                    Run seeders
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/*                                   Layout                                   */
/* -------------------------------------------------------------------------- */

DatabaseShow.layout = (props: Props) => ({
    breadcrumbs: [
        {
            title: "Databases",
            href: databasesIndex.url(),
        },
        {
            title: props.database?.name?.trim() || "Tenant Database",
            href: databasesIndex.url(),
        },
    ],
});
