// resources/js/Pages/tenant/finance/audit-trail/index.tsx
import { Head, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    Check,
    Copy,
    Eye,
    FileCheck2,
    Filter,
    Layers,
    RotateCcw,
    Users,
} from "lucide-react";
import { toast } from "sonner";

import { DataTable } from "@/components/data-table";
import type {
    DataTableColumn,
    DataTableFilters,
    LengthAwarePaginator,
    RouteAction,
} from "@/types/data-table";
import { PageHeader } from "@/components/page-header";
import { StatsCards } from "@/components/stats-card";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { index as auditIndex } from "@/routes/audit-trail";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface AuditLog {
    id: number;
    action: string;
    auditable_type: string;
    auditable_id: number;
    old_values: Record<string, unknown> | null;
    new_values: Record<string, unknown> | null;
    user: { id: number; name: string } | null;
    created_at: string;
}

interface AuditFilters extends DataTableFilters {
    search?: string;
    action?: string;
    auditable_type?: string;
    from?: string;
    to?: string;
}

interface FlashToast {
    type?: "success" | "error" | "warning" | "info";
    message?: string;
}

interface FlashPayload {
    toast?: FlashToast | null;
    success?: string | null;
    error?: string | null;
    warning?: string | null;
    info?: string | null;
}

interface Props {
    logs?: Partial<LengthAwarePaginator<AuditLog>> | null;
    filters?: Record<string, string | number | undefined> | null;
    actions?: string[] | null;
    auditable_types?: string[] | null;
}

type DiffKind = "added" | "removed" | "changed" | "unchanged";

interface DiffRow {
    key: string;
    before: string;
    after: string;
    kind: DiffKind;
}

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const ACTION_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    created: {
        label: "Created",
        dot: "bg-primary",
        text: "text-primary",
    },
    approved: {
        label: "Approved",
        dot: "bg-primary",
        text: "text-primary",
    },
    posted: {
        label: "Posted",
        dot: "bg-primary/70",
        text: "text-foreground",
    },
    updated: {
        label: "Updated",
        dot: "bg-foreground/60",
        text: "text-foreground",
    },
    reversed: {
        label: "Reversed",
        dot: "bg-accent",
        text: "text-foreground/85",
    },
    deleted: {
        label: "Deleted",
        dot: "bg-destructive",
        text: "text-destructive",
    },
};

function shortType(type: string): string {
    const parts = String(type ?? "").split("\\");
    return parts[parts.length - 1] || type;
}

function formatActionLabel(raw: string): string {
    const key = String(raw ?? "").toLowerCase();
    return (
        ACTION_META[key]?.label ??
        (key
            ? key
                  .replace(/[_-]+/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())
            : "Unknown")
    );
}

function formatFieldLabel(key: string): string {
    return key.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDateTime(value: string): { date: string; time: string } {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) {
        return { date: value || "—", time: "" };
    }
    return {
        date: d.toLocaleDateString(undefined, {
            day: "2-digit",
            month: "short",
            year: "numeric",
        }),
        time: d.toLocaleTimeString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        }),
    };
}

function stringifyValue(value: unknown): string {
    if (value === null || value === undefined || value === "") return "—";
    if (typeof value === "boolean") return value ? "true" : "false";
    if (typeof value === "object") {
        try {
            return JSON.stringify(value, null, 2);
        } catch {
            return String(value);
        }
    }
    return String(value);
}

function areValuesEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (a === null || a === undefined || b === null || b === undefined) {
        return false;
    }
    if (typeof a === "object" && typeof b === "object") {
        try {
            return JSON.stringify(a) === JSON.stringify(b);
        } catch {
            return false;
        }
    }
    return String(a) === String(b);
}

function computeDiffRows(
    oldValues: Record<string, unknown> | null,
    newValues: Record<string, unknown> | null,
): DiffRow[] {
    const oldObj = oldValues ?? {};
    const newObj = newValues ?? {};
    const keys = Array.from(
        new Set([...Object.keys(oldObj), ...Object.keys(newObj)]),
    ).sort();

    return keys.map((key) => {
        const hasOld = Object.prototype.hasOwnProperty.call(oldObj, key);
        const hasNew = Object.prototype.hasOwnProperty.call(newObj, key);
        const oldVal = hasOld ? oldObj[key] : undefined;
        const newVal = hasNew ? newObj[key] : undefined;

        let kind: DiffKind = "unchanged";
        if (!hasOld && hasNew) kind = "added";
        else if (hasOld && !hasNew) kind = "removed";
        else if (!areValuesEqual(oldVal, newVal)) kind = "changed";

        return {
            key,
            before: hasOld ? stringifyValue(oldVal) : "—",
            after: hasNew ? stringifyValue(newVal) : "—",
            kind,
        };
    });
}

function summarizeChanges(log: AuditLog): string {
    const oldCount = log.old_values ? Object.keys(log.old_values).length : 0;
    const newCount = log.new_values ? Object.keys(log.new_values).length : 0;
    if (oldCount === 0 && newCount === 0) return "—";

    const rows = computeDiffRows(log.old_values, log.new_values);
    const modified = rows.filter((r) => r.kind !== "unchanged").length;

    if (oldCount === 0 && newCount > 0) {
        return `${newCount} ${newCount === 1 ? "field" : "fields"} recorded`;
    }
    if (oldCount > 0 && newCount === 0) {
        return `${oldCount} ${oldCount === 1 ? "field" : "fields"} removed`;
    }
    if (modified === 0) return "No field changes";
    return `${modified} ${modified === 1 ? "field" : "fields"} changed`;
}

function resolveFlashToast(
    pageFlash?: FlashPayload | null,
    propsFlash?: FlashPayload | null,
): FlashToast | null {
    const sources = [pageFlash, propsFlash];
    for (const src of sources) {
        if (!src) continue;
        if (src.toast?.message) return src.toast;
        if (src.success) return { type: "success", message: src.success };
        if (src.error) return { type: "error", message: src.error };
        if (src.warning) return { type: "warning", message: src.warning };
        if (src.info) return { type: "info", message: src.info };
    }
    return null;
}

/** Unboxed status dot indicator matching student-credits/show.tsx */
function ActionIndicator({ action }: { action: string }) {
    const key = String(action ?? "").toLowerCase();
    const meta = ACTION_META[key] ?? {
        label: formatActionLabel(key),
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    };

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium",
                meta.text,
            )}
        >
            <span
                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)}
                aria-hidden="true"
            />
            {meta.label}
        </span>
    );
}

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function AuditTrailIndex({
    logs,
    filters,
    actions,
    auditable_types,
}: Props) {
    const page = usePage<{ flash?: FlashPayload | null }>();
    const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
    const [showUnchanged, setShowUnchanged] = useState(false);
    const [copiedJson, setCopiedJson] = useState(false);
    const copyTimerRef = useRef<number | null>(null);
    const lastFlashRef = useRef<string | null>(null);

    const flashToast = resolveFlashToast(
        (page as unknown as { flash?: FlashPayload | null }).flash,
        page.props.flash,
    );

    useEffect(() => {
        if (!flashToast?.message) return;
        const signature = `${flashToast.type ?? "error"}:${flashToast.message}`;
        if (lastFlashRef.current === signature) return;
        lastFlashRef.current = signature;

        switch (flashToast.type) {
            case "success":
                toast.success(flashToast.message);
                break;
            case "warning":
                toast.warning(flashToast.message);
                break;
            case "info":
                toast.info(flashToast.message);
                break;
            default:
                toast.error(flashToast.message);
        }
    }, [flashToast?.type, flashToast?.message]);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
        };
    }, []);

    const safeFilters = filters ?? {};
    const safeActions = useMemo(
        () => (Array.isArray(actions) ? actions : []),
        [actions],
    );
    const safeEntityTypes = useMemo(
        () => (Array.isArray(auditable_types) ? auditable_types : []),
        [auditable_types],
    );
    const safeRows = useMemo(
        () => (Array.isArray(logs?.data) ? logs.data : []),
        [logs?.data],
    );
    const safeTotal = Number.isFinite(Number(logs?.total))
        ? Number(logs?.total)
        : safeRows.length;
    const safeCurrentPage = Number(logs?.current_page) || 1;
    const safeLastPage = Math.max(1, Number(logs?.last_page) || 1);
    const safeFrom = logs?.from ?? null;
    const safeTo = logs?.to ?? null;

    const safeLogs: LengthAwarePaginator<AuditLog> = useMemo(
        () => ({
            data: safeRows,
            current_page: safeCurrentPage,
            last_page: safeLastPage,
            per_page: Number(logs?.per_page) || safeRows.length || 15,
            total: safeTotal,
            from: safeFrom,
            to: safeTo,
            links: Array.isArray(logs?.links) ? logs.links : [],
            first_page_url: logs?.first_page_url ?? null,
            last_page_url: logs?.last_page_url ?? null,
            prev_page_url: logs?.prev_page_url ?? null,
            next_page_url: logs?.next_page_url ?? null,
            path: logs?.path ?? "",
        }),
        [
            safeRows,
            safeCurrentPage,
            safeLastPage,
            logs?.per_page,
            safeTotal,
            safeFrom,
            safeTo,
            logs?.links,
            logs?.first_page_url,
            logs?.last_page_url,
            logs?.prev_page_url,
            logs?.next_page_url,
            logs?.path,
        ],
    );

    const activeAction = String(safeFilters.action ?? "").toLowerCase();
    const activeEntity = String(safeFilters.auditable_type ?? "");
    const activeFrom = String(safeFilters.from ?? "");
    const activeTo = String(safeFilters.to ?? "");
    const activeSearch = String(safeFilters.search ?? "");

    const hasFilters = Boolean(
        activeAction || activeEntity || activeFrom || activeTo || activeSearch,
    );

    const pageActorsCount = useMemo(() => {
        const actors = new Set<string>();
        for (const item of safeRows) {
            actors.add(item.user ? `user:${item.user.id}` : "system");
        }
        return actors.size;
    }, [safeRows]);

    const routeAction: RouteAction = useMemo(
        () => ({
            url: (params) =>
                auditIndex({
                    query: (params ?? {}) as Record<
                        string,
                        string | number | boolean
                    >,
                }).url,
        }),
        [],
    );

    const apply = (patch: Record<string, unknown>) => {
        const next: Record<string, unknown> = {
            ...safeFilters,
            ...patch,
            page: 1,
        };
        const clean: Record<string, string | number | boolean> = {};
        for (const [k, v] of Object.entries(next)) {
            if (v !== undefined && v !== null && v !== "") {
                clean[k] = v as string | number | boolean;
            }
        }
        router.get(
            auditIndex({ query: clean }).url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const resetFilters = () => {
        router.get(
            auditIndex().url,
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    };

    const stats = useMemo(
        () => [
            {
                id: "total",
                title: "Total events",
                icon: FileCheck2,
                value: safeTotal.toLocaleString(),
                hint: hasFilters
                    ? "Matching current filters"
                    : "All recorded events",
                accent: true,
            },
            {
                id: "page",
                title: "Shown on page",
                icon: Layers,
                value: String(safeRows.length),
                hint: `Page ${safeCurrentPage} of ${safeLastPage}`,
            },
            {
                id: "actors",
                title: "Unique actors",
                icon: Users,
                value: String(pageActorsCount),
                hint: "Distinct users on this page",
            },
            {
                id: "catalog",
                title: "Tracked actions",
                icon: Filter,
                value: String(safeActions.length),
                hint: `${safeEntityTypes.length} ${safeEntityTypes.length === 1 ? "entity" : "entities"}`,
            },
        ],
        [
            safeTotal,
            safeRows.length,
            safeCurrentPage,
            safeLastPage,
            hasFilters,
            pageActorsCount,
            safeActions.length,
            safeEntityTypes.length,
        ],
    );

    const columns: DataTableColumn<AuditLog>[] = useMemo(
        () => [
            {
                key: "created_at",
                label: "When",
                cell: (l) => {
                    const { date, time } = formatDateTime(l.created_at);
                    return (
                        <div className="whitespace-nowrap tabular-nums">
                            <div className="text-xs font-medium text-foreground">
                                {date}
                            </div>
                            {time && (
                                <div className="font-mono text-[11px] text-muted-foreground">
                                    {time}
                                </div>
                            )}
                        </div>
                    );
                },
            },
            {
                key: "user",
                label: "User",
                cell: (l) => (
                    <span
                        className={cn(
                            "text-sm",
                            l.user
                                ? "font-medium text-foreground"
                                : "text-muted-foreground",
                        )}
                    >
                        {l.user?.name ?? "System"}
                    </span>
                ),
            },
            {
                key: "action",
                label: "Action",
                cell: (l) => <ActionIndicator action={l.action} />,
            },
            {
                key: "auditable",
                label: "Entity",
                cell: (l) => (
                    <div className="min-w-0">
                        <span className="text-sm font-medium text-foreground">
                            {shortType(l.auditable_type)}
                        </span>{" "}
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            #{l.auditable_id}
                        </span>
                    </div>
                ),
            },
            {
                key: "changes",
                label: "Changes",
                cell: (l) => (
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {summarizeChanges(l)}
                    </span>
                ),
            },
        ],
        [],
    );

    const tableFilters: AuditFilters = useMemo(
        () => ({
            search: activeSearch,
            action: String(safeFilters.action ?? ""),
            auditable_type: activeEntity,
            from: activeFrom,
            to: activeTo,
        }),
        [activeSearch, safeFilters.action, activeEntity, activeFrom, activeTo],
    );

    const selectedDiffRows = useMemo(
        () =>
            selectedLog
                ? computeDiffRows(
                      selectedLog.old_values,
                      selectedLog.new_values,
                  )
                : [],
        [selectedLog],
    );

    const unchangedCount = useMemo(
        () => selectedDiffRows.filter((r) => r.kind === "unchanged").length,
        [selectedDiffRows],
    );

    const visibleDiffRows = useMemo(
        () =>
            showUnchanged
                ? selectedDiffRows
                : selectedDiffRows.filter((r) => r.kind !== "unchanged"),
        [selectedDiffRows, showUnchanged],
    );

    const openInspector = (log: AuditLog) => {
        setShowUnchanged(false);
        setCopiedJson(false);
        setSelectedLog(log);
    };

    const handleCopyPayload = async () => {
        if (!selectedLog) return;
        const payload = JSON.stringify(
            {
                id: selectedLog.id,
                action: selectedLog.action,
                entity: shortType(selectedLog.auditable_type),
                entity_type: selectedLog.auditable_type,
                entity_id: selectedLog.auditable_id,
                actor: selectedLog.user?.name ?? "System",
                created_at: selectedLog.created_at,
                old_values: selectedLog.old_values,
                new_values: selectedLog.new_values,
            },
            null,
            2,
        );
        try {
            await navigator.clipboard.writeText(payload);
            setCopiedJson(true);
            toast.success("Audit event JSON copied");
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
            }
            copyTimerRef.current = window.setTimeout(() => {
                setCopiedJson(false);
            }, 1600);
        } catch {
            toast.error("Unable to copy to clipboard");
        }
    };

    return (
        <>
            <Head title="Audit Trail" />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Audit Trail"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <FileCheck2
                                className="h-5 w-5"
                                aria-hidden="true"
                            />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span className="tabular-nums">
                                {safeTotal.toLocaleString()}{" "}
                                {safeTotal === 1 ? "event" : "events"}
                            </span>
                            {safeFrom !== null && safeTo !== null && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span className="tabular-nums">
                                        Showing {safeFrom}–{safeTo}
                                    </span>
                                </>
                            )}
                            {activeAction && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <ActionIndicator action={activeAction} />
                                </>
                            )}
                        </div>
                    }
                    actions={
                        hasFilters ? (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={resetFilters}
                            >
                                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                                Reset filters
                            </Button>
                        ) : undefined
                    }
                />

                {/* Row 1: 4 KPI Cards */}
                <StatsCards data={stats} cols={4} />

                {/* Row 2: Action Tab Bar + Unified Audit Table Card */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Filter by action"
                    >
                        {[
                            { id: "", label: "All actions" },
                            ...safeActions.map((action) => ({
                                id: action,
                                label: formatActionLabel(action),
                            })),
                        ].map((tab) => {
                            const isActive =
                                activeAction === tab.id.toLowerCase();
                            return (
                                <button
                                    key={tab.id || "__all__"}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => apply({ action: tab.id })}
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors",
                                        isActive
                                            ? "border border-border/80 bg-card text-foreground shadow-xs"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <span>{tab.label}</span>
                                    {isActive && (
                                        <span className="font-mono text-[11px] font-semibold tabular-nums text-primary">
                                            {safeTotal.toLocaleString()}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    <section className="overflow-hidden rounded-xl border border-border bg-card">
                        <div className="flex flex-col gap-3 border-b border-border px-6 py-4 xl:flex-row xl:items-end xl:justify-between">
                            <div>
                                <h2 className="text-sm font-semibold text-foreground">
                                    Activity log
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Inspect every create, update, approval,
                                    posting, reversal, and deletion
                                </p>
                            </div>

                            <div className="flex flex-wrap items-end gap-3">
                                <div className="space-y-1">
                                    <Label
                                        htmlFor="audit-entity"
                                        className="text-xs text-muted-foreground"
                                    >
                                        Entity
                                    </Label>
                                    <Select
                                        value={activeEntity || "__all__"}
                                        onValueChange={(v) =>
                                            apply({
                                                auditable_type:
                                                    v === "__all__" ? "" : v,
                                            })
                                        }
                                    >
                                        <SelectTrigger
                                            id="audit-entity"
                                            className="h-9 w-44 rounded-lg text-xs"
                                        >
                                            <SelectValue placeholder="All entities" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="__all__">
                                                All entities
                                            </SelectItem>
                                            {safeEntityTypes.map((t) => (
                                                <SelectItem key={t} value={t}>
                                                    {shortType(t)}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1">
                                    <Label
                                        htmlFor="audit-from"
                                        className="text-xs text-muted-foreground"
                                    >
                                        From
                                    </Label>
                                    <Input
                                        id="audit-from"
                                        type="date"
                                        value={activeFrom}
                                        max={activeTo || undefined}
                                        onChange={(e) =>
                                            apply({ from: e.target.value })
                                        }
                                        className="h-9 w-40 rounded-lg text-xs"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <Label
                                        htmlFor="audit-to"
                                        className="text-xs text-muted-foreground"
                                    >
                                        To
                                    </Label>
                                    <Input
                                        id="audit-to"
                                        type="date"
                                        value={activeTo}
                                        min={activeFrom || undefined}
                                        onChange={(e) =>
                                            apply({ to: e.target.value })
                                        }
                                        className="h-9 w-40 rounded-lg text-xs"
                                    />
                                </div>
                            </div>
                        </div>

                        <DataTable<AuditLog, AuditFilters>
                            className="rounded-none border-0"
                            paginator={safeLogs}
                            showFilters={false}
                            filters={tableFilters}
                            columns={columns}
                            routeAction={routeAction}
                            rowKey={(l) => l.id}
                            density="compact"
                            verticalAlign="middle"
                            showDensityToggle={false}
                            searchPlaceholder="Search action, entity, or user…"
                            emptyIcon={FileCheck2}
                            emptyTitle="No audit records"
                            emptyDescription="Audit entries will appear here as users create, update, and delete finance records."
                            actions={(l) => (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => openInspector(l)}
                                    aria-label={`Inspect audit event ${l.id}`}
                                    title="Inspect changes"
                                    className="h-8 w-8 rounded-md text-muted-foreground hover:text-foreground"
                                >
                                    <Eye className="h-4 w-4" />
                                </Button>
                            )}
                        />
                    </section>
                </div>
            </div>

            {/* Event Diff Inspector Dialog */}
            <Dialog
                open={selectedLog !== null}
                onOpenChange={(open) => {
                    if (!open) setSelectedLog(null);
                }}
            >
                <DialogContent className="max-w-2xl rounded-xl">
                    {selectedLog && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex flex-wrap items-center gap-2.5">
                                    <span>
                                        {shortType(selectedLog.auditable_type)}
                                    </span>
                                    <span className="font-mono text-sm font-medium text-muted-foreground tabular-nums">
                                        #{selectedLog.auditable_id}
                                    </span>
                                    <ActionIndicator
                                        action={selectedLog.action}
                                    />
                                </DialogTitle>
                                <DialogDescription>
                                    {
                                        formatDateTime(selectedLog.created_at)
                                            .date
                                    }{" "}
                                    at{" "}
                                    {
                                        formatDateTime(selectedLog.created_at)
                                            .time
                                    }{" "}
                                    · Recorded by{" "}
                                    {selectedLog.user?.name ?? "System"}
                                </DialogDescription>
                            </DialogHeader>

                            <dl className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/30 px-4 py-3 text-xs sm:grid-cols-3">
                                <div>
                                    <dt className="text-muted-foreground">
                                        Event ID
                                    </dt>
                                    <dd className="mt-0.5 font-mono font-medium text-foreground tabular-nums">
                                        #{selectedLog.id}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground">
                                        Entity type
                                    </dt>
                                    <dd className="mt-0.5 font-medium text-foreground">
                                        {shortType(selectedLog.auditable_type)}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-muted-foreground">
                                        Actor
                                    </dt>
                                    <dd className="mt-0.5 font-medium text-foreground">
                                        {selectedLog.user?.name ?? "System"}
                                    </dd>
                                </div>
                            </dl>

                            <div className="space-y-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-xs font-semibold text-foreground">
                                        Recorded field values
                                    </h3>
                                    {unchangedCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowUnchanged((v) => !v)
                                            }
                                            className="text-xs font-medium text-primary hover:underline"
                                        >
                                            {showUnchanged
                                                ? "Show changed only"
                                                : `Show ${unchangedCount} unchanged`}
                                        </button>
                                    )}
                                </div>

                                {selectedDiffRows.length === 0 ? (
                                    <p className="rounded-lg border border-border bg-muted/20 px-4 py-6 text-center text-xs text-muted-foreground">
                                        No field-level snapshot was stored for
                                        this event.
                                    </p>
                                ) : visibleDiffRows.length === 0 ? (
                                    <p className="rounded-lg border border-border bg-muted/20 px-4 py-6 text-center text-xs text-muted-foreground">
                                        No fields changed between before and
                                        after snapshots.
                                    </p>
                                ) : (
                                    <div className="max-h-72 overflow-auto rounded-lg border border-border">
                                        <table className="w-full border-collapse text-left text-xs">
                                            <thead className="sticky top-0 border-b border-border bg-muted/60 text-muted-foreground">
                                                <tr>
                                                    <th className="px-3 py-2 font-medium">
                                                        Field
                                                    </th>
                                                    <th className="px-3 py-2 font-medium">
                                                        Before
                                                    </th>
                                                    <th className="px-3 py-2 font-medium">
                                                        After
                                                    </th>
                                                    <th className="px-3 py-2 text-right font-medium">
                                                        Change
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-border">
                                                {visibleDiffRows.map((row) => (
                                                    <tr
                                                        key={row.key}
                                                        className={cn(
                                                            row.kind ===
                                                                "unchanged"
                                                                ? "bg-background"
                                                                : "bg-muted/20",
                                                        )}
                                                    >
                                                        <td className="align-top px-3 py-2">
                                                            <div className="font-medium text-foreground">
                                                                {formatFieldLabel(
                                                                    row.key,
                                                                )}
                                                            </div>
                                                            <div className="font-mono text-[11px] text-muted-foreground">
                                                                {row.key}
                                                            </div>
                                                        </td>
                                                        <td className="align-top px-3 py-2 font-mono text-[11px] text-muted-foreground break-all whitespace-pre-wrap">
                                                            {row.before}
                                                        </td>
                                                        <td className="align-top px-3 py-2 font-mono text-[11px] text-foreground break-all whitespace-pre-wrap">
                                                            {row.after}
                                                        </td>
                                                        <td className="align-top px-3 py-2 text-right whitespace-nowrap">
                                                            <span
                                                                className={cn(
                                                                    "text-[11px] font-medium capitalize",
                                                                    row.kind ===
                                                                        "added"
                                                                        ? "text-primary"
                                                                        : row.kind ===
                                                                            "removed"
                                                                          ? "text-destructive"
                                                                          : row.kind ===
                                                                              "changed"
                                                                            ? "text-foreground"
                                                                            : "text-muted-foreground",
                                                                )}
                                                            >
                                                                {row.kind}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            <DialogFooter className="gap-2 sm:gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleCopyPayload}
                                >
                                    {copiedJson ? (
                                        <>
                                            <Check className="mr-1.5 h-3.5 w-3.5 text-primary" />
                                            Copied JSON
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="mr-1.5 h-3.5 w-3.5" />
                                            Copy JSON
                                        </>
                                    )}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => setSelectedLog(null)}
                                >
                                    Close
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

AuditTrailIndex.layout = {
    breadcrumbs: [{ title: "Audit Trail", href: "/audit-trail" }],
};
