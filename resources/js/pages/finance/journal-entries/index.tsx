// resources/js/Pages/tenant/finance/journal-entries/index.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    useCallback,
    useEffect,
    useMemo,
    useState,
    type ComponentType,
} from "react";
import {
    BookOpen,
    CheckCircle2,
    Eye,
    FileText,
    Loader2,
    Pencil,
    Plus,
    RotateCcw,
    Send,
    Trash2,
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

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

import { cn } from "@/lib/utils";

import {
    index as entriesIndex,
    show as entriesShow,
    destroy as entriesDestroy,
    post as entriesPost,
    reverse as entriesReverse,
} from "@/routes/journal-entries";

import type {
    JournalEntry,
    JournalEntryFormOptions,
    JournalEntryStatus,
} from "@/types/finance";
import type { PaginatedData } from "@/types";
import JournalEntryDialog from "@/components/modals/tenant/finance/journal-entry-dialog";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface JournalEntryFilters extends DataTableFilters {
    status: "" | JournalEntryStatus;
    academic_year_id: number | "";
    academic_period_id: number | "";
}

interface RowAbilities {
    update: boolean;
    delete: boolean;
    post: boolean;
    reverse: boolean;
}

interface Props {
    entries: PaginatedData<JournalEntry>;
    filters?: Partial<JournalEntryFilters>;
    options?: JournalEntryFormOptions;
    can: { create: boolean };
    abilities?: Record<number, RowAbilities>;
}

interface StatusConfig {
    label: string;
    className: string;
    icon: ComponentType<{ className?: string }>;
}

type QueryParams = Record<string, string | number | boolean>;

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const STATUSES: JournalEntryStatus[] = ["draft", "posted", "reversed"];

const DEFAULT_FILTERS: JournalEntryFilters = {
    search: "",
    status: "",
    academic_year_id: "",
    academic_period_id: "",
    sort: "entry_date",
    dir: "desc",
    per_page: 10,
};

const NONE = "__none__";

const STATUS_CONFIG: Record<JournalEntryStatus, StatusConfig> = {
    draft: {
        label: "Draft",
        className:
            "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400",
        icon: FileText,
    },
    posted: {
        label: "Posted",
        className:
            "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        icon: CheckCircle2,
    },
    reversed: {
        label: "Reversed",
        className:
            "border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400",
        icon: RotateCcw,
    },
};

/* -------------------------------------------------------------------------- */
/* Filters                                                                    */
/* -------------------------------------------------------------------------- */

function resolveFilters(
    filters?: Partial<JournalEntryFilters>,
): JournalEntryFilters {
    const status = filters?.status ?? "";

    return {
        search: filters?.search ?? "",
        status: STATUSES.includes(status as JournalEntryStatus)
            ? (status as JournalEntryStatus)
            : "",
        academic_year_id: filters?.academic_year_id ?? "",
        academic_period_id: filters?.academic_period_id ?? "",
        sort: filters?.sort || DEFAULT_FILTERS.sort,
        dir:
            filters?.dir === "asc" || filters?.dir === "desc"
                ? filters.dir
                : DEFAULT_FILTERS.dir,
        per_page: filters?.per_page ?? DEFAULT_FILTERS.per_page,
    };
}

function compactParams(
    obj: Record<string, unknown>,
): Record<string, string | number | boolean> {
    const out: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(obj)) {
        if (v === undefined || v === null || v === "") continue;
        out[k] = v as string | number | boolean;
    }
    return out;
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatDate(value: string | null | undefined): string {
    if (!value) return "—";
    const dateOnly = value.slice(0, 10);
    const [year, month, day] = dateOnly.split("-").map(Number);
    const date =
        year && month && day ? new Date(year, month - 1, day) : new Date(value);
    if (Number.isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function formatMoney(value: number | string | null | undefined): string {
    if (value === null || value === undefined) return "0.00";
    const num = typeof value === "string" ? Number(value) : value;
    if (Number.isNaN(num)) return "0.00";
    return num.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function StatusBadge({ status }: { status: JournalEntryStatus }) {
    const config = STATUS_CONFIG[status] ?? {
        label: status,
        className: "border-border bg-muted text-muted-foreground",
        icon: XCircle,
    };
    const Icon = config.icon;

    return (
        <Badge
            variant="outline"
            className={cn("gap-1.5 font-medium", config.className)}
        >
            <Icon className="h-3 w-3" />
            {config.label}
        </Badge>
    );
}

function BalancedBadge({ balanced }: { balanced: boolean }) {
    return (
        <Badge
            variant="outline"
            className={cn(
                "gap-1.5 font-medium",
                balanced
                    ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "border-destructive/20 bg-destructive/10 text-destructive",
            )}
        >
            {balanced ? (
                <CheckCircle2 className="h-3 w-3" />
            ) : (
                <XCircle className="h-3 w-3" />
            )}
            {balanced ? "Balanced" : "Unbalanced"}
        </Badge>
    );
}

/* -------------------------------------------------------------------------- */
/* Toolbar filters                                                            */
/* -------------------------------------------------------------------------- */

interface FilterBarProps {
    filters: JournalEntryFilters;
    routeAction: RouteAction;
}

function JournalEntryFilterBar({ filters, routeAction }: FilterBarProps) {
    const apply = useCallback(
        (patch: Partial<JournalEntryFilters>) => {
            const next = compactParams({ ...filters, ...patch, page: "" });
            router.get(routeAction.url({} as never), next, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [filters, routeAction],
    );

    return (
        <div className="flex flex-wrap items-center gap-2">
            <Select
                value={filters.status || NONE}
                onValueChange={(value) =>
                    apply({
                        status:
                            value === NONE ? "" : (value as JournalEntryStatus),
                    })
                }
            >
                <SelectTrigger className="h-9 w-full border-border bg-muted/50 sm:w-44">
                    <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE}>All statuses</SelectItem>
                    {STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                            {STATUS_CONFIG[status].label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function JournalEntryIndex({
    entries,
    filters,
    options,
    can,
    abilities = {},
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    const resolvedFilters = useMemo(() => resolveFilters(filters), [filters]);

    const [modalOpen, setModalOpen] = useState(false);
    const [editing, setEditing] = useState<JournalEntry | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<JournalEntry | null>(null);
    const [deleting, setDeleting] = useState(false);

    const [postTarget, setPostTarget] = useState<JournalEntry | null>(null);
    const [posting, setPosting] = useState(false);

    const [reverseTarget, setReverseTarget] = useState<JournalEntry | null>(
        null,
    );
    const [reversing, setReversing] = useState(false);

    useEffect(() => {
        const notification = flash?.toast;
        if (!notification?.message) return;

        switch (notification.type) {
            case "success":
                toast.success(notification.message);
                break;
            case "warning":
                toast.warning(notification.message);
                break;
            case "info":
                toast.info(notification.message);
                break;
            default:
                toast.error(notification.message);
        }
    }, [flash?.toast?.message, flash?.toast?.type]);

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                entriesIndex({
                    query: (params ?? {}) as QueryParams,
                }).url,
        }),
        [],
    );

    const openCreate = useCallback(() => {
        setEditing(null);
        setModalOpen(true);
    }, []);

    const openEdit = useCallback((entry: JournalEntry) => {
        setEditing(entry);
        setModalOpen(true);
    }, []);

    const handleModalChange = useCallback((open: boolean) => {
        setModalOpen(open);
        if (!open) setEditing(null);
    }, []);

    const handleModalSuccess = useCallback(() => {
        setModalOpen(false);
        setEditing(null);
    }, []);

    const openDelete = useCallback((entry: JournalEntry) => {
        setDeleteTarget(entry);
    }, []);

    const closeDelete = useCallback(() => {
        if (!deleting) setDeleteTarget(null);
    }, [deleting]);

    const confirmDelete = useCallback(() => {
        if (!deleteTarget || deleting) return;
        setDeleting(true);
        router.delete(entriesDestroy.url(deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onError: () => toast.error("Failed to delete journal entry."),
            onFinish: () => setDeleting(false),
        });
    }, [deleteTarget, deleting]);

    const openPost = useCallback((entry: JournalEntry) => {
        setPostTarget(entry);
    }, []);

    const closePost = useCallback(() => {
        if (!posting) setPostTarget(null);
    }, [posting]);

    const confirmPost = useCallback(() => {
        if (!postTarget || posting) return;
        setPosting(true);
        router.post(
            entriesPost.url(postTarget.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setPostTarget(null),
                onError: () => toast.error("Failed to post journal entry."),
                onFinish: () => setPosting(false),
            },
        );
    }, [postTarget, posting]);

    const openReverse = useCallback((entry: JournalEntry) => {
        setReverseTarget(entry);
    }, []);

    const closeReverse = useCallback(() => {
        if (!reversing) setReverseTarget(null);
    }, [reversing]);

    const confirmReverse = useCallback(() => {
        if (!reverseTarget || reversing) return;
        setReversing(true);
        router.post(
            entriesReverse.url(reverseTarget.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setReverseTarget(null),
                onError: () => toast.error("Failed to reverse journal entry."),
                onFinish: () => setReversing(false),
            },
        );
    }, [reverseTarget, reversing]);

    const columns: DataTableColumn<JournalEntry>[] = useMemo(
        () => [
            {
                key: "entry_number",
                label: "Entry",
                sortable: true,
                icon: BookOpen,
                headerClassName: "w-[28%]",

                cell: (entry) => (
                    <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-mono text-xs font-medium text-foreground">
                                {entry.entry_number}
                            </span>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                            {entry.description}
                        </p>
                    </div>
                ),
            },
            {
                key: "entry_date",
                label: "Date",
                sortable: true,
                headerClassName: "hidden w-[14%] md:table-cell",
                className: "hidden md:table-cell",

                cell: (entry) => (
                    <span className="text-sm text-muted-foreground">
                        {formatDate(entry.entry_date)}
                    </span>
                ),
            },
            {
                key: "total_debit",
                label: "Debit",
                sortable: false,
                headerClassName: "hidden w-[12%] lg:table-cell text-right",
                className: "hidden lg:table-cell text-right",

                cell: (entry) => (
                    <span className="tabular-nums text-sm text-muted-foreground">
                        {formatMoney(entry.total_debit)}
                    </span>
                ),
            },
            {
                key: "total_credit",
                label: "Credit",
                sortable: false,
                headerClassName: "hidden w-[12%] lg:table-cell text-right",
                className: "hidden lg:table-cell text-right",

                cell: (entry) => (
                    <span className="tabular-nums text-sm text-muted-foreground">
                        {formatMoney(entry.total_credit)}
                    </span>
                ),
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                headerClassName: "w-[16%]",

                cell: (entry) => (
                    <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={entry.status} />
                        {entry.status === "draft" && (
                            <BalancedBadge balanced={entry.is_balanced} />
                        )}
                    </div>
                ),
            },
        ],
        [],
    );

    const hasActiveFilters = Boolean(
        resolvedFilters.search ||
        resolvedFilters.status ||
        resolvedFilters.academic_year_id !== "" ||
        resolvedFilters.academic_period_id !== "",
    );

    return (
        <>
            <Head title="Journal Entries" />

            <div className="mx-auto w-full max-w-7xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Journal Entries"
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <BookOpen className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <p className="text-sm text-muted-foreground">
                            Record double-entry accounting journal entries and
                            post them to the ledger.
                        </p>
                    }
                    actions={
                        can.create && (
                            <Button onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                New Entry
                            </Button>
                        )
                    }
                />

                <DataTable<JournalEntry, JournalEntryFilters>
                    paginator={entries}
                    filters={resolvedFilters}
                    columns={columns}
                    routeAction={routeAction}
                    rowKey={(entry) => entry.id}
                    searchPlaceholder="Search by entry number or description..."
                    emptyIcon={BookOpen}
                    emptyTitle="No journal entries found"
                    emptyDescription={
                        hasActiveFilters
                            ? "No entries match your current filters. Try adjusting your search."
                            : "There are no journal entries yet. Create your first entry to get started."
                    }
                    emptyAction={
                        can.create && (
                            <Button size="sm" onClick={openCreate}>
                                <Plus className="mr-2 h-4 w-4" />
                                New Entry
                            </Button>
                        )
                    }
                    toolbar={
                        <JournalEntryFilterBar
                            filters={resolvedFilters}
                            routeAction={routeAction}
                        />
                    }
                    actions={(entry) => {
                        const ability = abilities[entry.id];

                        return (
                            <>
                                {/* View — always available */}
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                >
                                    <Link href={entriesShow(entry.id).url}>
                                        <Eye className="h-4 w-4" />
                                    </Link>
                                </Button>

                                {ability?.post && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-600"
                                        onClick={() => openPost(entry)}
                                        aria-label={`Post ${entry.entry_number}`}
                                    >
                                        <Send className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability?.reverse && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-amber-500/10 hover:text-amber-600"
                                        onClick={() => openReverse(entry)}
                                        aria-label={`Reverse ${entry.entry_number}`}
                                    >
                                        <RotateCcw className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability?.update && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => openEdit(entry)}
                                        aria-label={`Edit ${entry.entry_number}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Button>
                                )}

                                {ability?.delete && (
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                        onClick={() => openDelete(entry)}
                                        aria-label={`Delete ${entry.entry_number}`}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                )}
                            </>
                        );
                    }}
                />
            </div>

            <JournalEntryDialog
                open={modalOpen}
                onOpenChange={handleModalChange}
                entry={editing}
                chartAccounts={options?.chart_accounts ?? []}
                sourceTypes={options?.source_types ?? []}
                onSuccess={handleModalSuccess}
            />

            {/* Delete */}
            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open) closeDelete();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Delete journal entry?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to delete{" "}
                            <strong>{deleteTarget?.entry_number}</strong>. Only
                            draft entries can be deleted. This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                confirmDelete();
                            }}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                <>
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete Entry
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Post */}
            <AlertDialog
                open={!!postTarget}
                onOpenChange={(open) => {
                    if (!open) closePost();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Post journal entry?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to post{" "}
                            <strong>{postTarget?.entry_number}</strong> to the
                            ledger. Once posted, the entry cannot be edited —
                            only reversed.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={posting}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                confirmPost();
                            }}
                            disabled={posting}
                            className="bg-emerald-600 text-white hover:bg-emerald-600/90"
                        >
                            {posting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Posting...
                                </>
                            ) : (
                                <>
                                    <Send className="mr-2 h-4 w-4" />
                                    Post Entry
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Reverse */}
            <AlertDialog
                open={!!reverseTarget}
                onOpenChange={(open) => {
                    if (!open) closeReverse();
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Reverse journal entry?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to reverse{" "}
                            <strong>{reverseTarget?.entry_number}</strong>. A
                            new reversing entry with flipped debits and credits
                            will be created and posted. The original entry will
                            be marked as reversed.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={reversing}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                confirmReverse();
                            }}
                            disabled={reversing}
                            className="bg-amber-600 text-white hover:bg-amber-600/90"
                        >
                            {reversing ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Reversing...
                                </>
                            ) : (
                                <>
                                    <RotateCcw className="mr-2 h-4 w-4" />
                                    Reverse Entry
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

JournalEntryIndex.layout = {
    breadcrumbs: [{ title: "Journal Entries", href: "/journal-entries" }],
};
