// resources/js/Pages/tenant/student/units/index.tsx
import { Head, router } from "@inertiajs/react";
import {
    AlertCircle,
    Check,
    CheckCircle2,
    ChevronDown,
    Clock,
    Download,
    FileSpreadsheet,
    FileText,
    History,
    Layers,
    Loader2,
    Plus,
    RotateCcw,
    Search,
    X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import { UnitsTab } from "@/components/partials/student/tabs/units-tab";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import { cn } from "@/lib/utils";
import studentUnits from "@/routes/student-units";
import type { EnrolledUnit, Student } from "@/types/student";
import type { AvailableUnit } from "@/types/unit";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    student: {
        id: number;
        name: string | null;
        admission_number: string | null;
    };
    enrolment: {
        id: number;
        programme_name: string | null;
        programme_code: string | null;
        course_name: string | null;
        course_code: string | null;
        academic_year_code: string | null;
        status: string;
    };
    active_period_id: number | null;
    active_period_name: string | null;
    units: EnrolledUnit[];
}

type TabId = "history" | "available";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    enrolled: {
        label: "Enrolled",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    active: {
        label: "Active",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    completed: {
        label: "Completed",
        dot: "bg-sky-600",
        text: "text-sky-700 dark:text-sky-400",
    },
    suspended: {
        label: "Suspended",
        dot: "bg-rose-600",
        text: "text-rose-700 dark:text-rose-400",
    },
    withdrawn: {
        label: "Withdrawn",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    },
    inactive: {
        label: "Inactive",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
};

function StatusIndicator({ status }: { status: string }) {
    const key = status.trim().toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: key
            ? key
                  .replace(/[_-]+/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())
            : "Unknown",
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

/**
 * Resolve code / name / credits from an EnrolledUnit regardless of whether
 * the payload is flat or wraps the unit in a nested object.
 */
function resolveUnitFields(u: EnrolledUnit): {
    code: string;
    name: string;
    credits: string | number;
} {
    const anyU = u as unknown as Record<string, unknown>;
    const nested = (anyU.unit ??
        anyU.course_unit ??
        anyU.unit_details ??
        anyU) as Record<string, unknown>;

    const code = String(
        nested.code ??
            nested.unit_code ??
            nested.course_code ??
            anyU.unit_code ??
            anyU.course_code ??
            "",
    );

    const name = String(
        nested.label ??
            nested.name ??
            nested.unit_name ??
            nested.course_name ??
            nested.title ??
            anyU.unit_name ??
            anyU.course_name ??
            "",
    );

    const rawCredits =
        nested.credits ??
        nested.credit_units ??
        nested.credit ??
        nested.credit_hours ??
        anyU.credits ??
        anyU.credit_units ??
        "";

    const credits =
        typeof rawCredits === "number" || typeof rawCredits === "string"
            ? rawCredits
            : "";

    return { code, name, credits };
}

function toNumberOrZero(value: unknown): number {
    if (value === null || value === undefined || value === "") return 0;
    const n = typeof value === "string" ? Number(value) : Number(value);
    return Number.isFinite(n) ? n : 0;
}

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function StudentUnitsIndex({
    student,
    enrolment,
    active_period_id,
    active_period_name,
    units,
}: Props) {
    const [tab, setTab] = useState<TabId>("history");

    const [available, setAvailable] = useState<AvailableUnit[]>([]);
    const [availableLoading, setAvailableLoading] = useState(false);
    const [availableError, setAvailableError] = useState<string | null>(null);
    const [reloadToken, setReloadToken] = useState(0);
    const [availableSearch, setAvailableSearch] = useState("");
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [registering, setRegistering] = useState(false);

    const isActive = enrolment.status === "enrolled";

    /* ---------- Unit Rollup Stats ---------- */

    const unitStats = useMemo(() => {
        let active = 0;
        let completed = 0;
        let dropped = 0;
        let failed = 0;
        let totalCredits = 0;
        const periodIds = new Set<string>();

        for (const u of units) {
            const s = (u.status ?? "").toLowerCase();
            if (s === "registered" || s === "active") active += 1;
            else if (s === "completed") completed += 1;
            else if (s === "dropped") dropped += 1;
            else if (s === "failed") failed += 1;

            const { credits } = resolveUnitFields(u);
            totalCredits += toNumberOrZero(credits);
            periodIds.add(String(u.academic_period_id ?? "none"));
        }

        return {
            total: units.length,
            active,
            completed,
            dropped,
            failed,
            totalCredits,
            periodCount: periodIds.size,
        };
    }, [units]);

    const statCards = useMemo<StatCardData[]>(
        () => [
            {
                id: "units-total",
                label: "Total Units",
                value: unitStats.total,
                icon: Layers,
                hint:
                    unitStats.totalCredits > 0
                        ? `${unitStats.totalCredits} credits total`
                        : `${unitStats.periodCount} ${unitStats.periodCount === 1 ? "period" : "periods"} on record`,
                accent: true,
            },
            {
                id: "units-active",
                label: "Active",
                value: unitStats.active,
                icon: Clock,
                hint:
                    unitStats.active > 0
                        ? "Currently registered"
                        : "None registered yet",
                tone: unitStats.active > 0 ? ("success" as const) : undefined,
            },
            {
                id: "units-completed",
                label: "Completed",
                value: unitStats.completed,
                icon: CheckCircle2,
                hint:
                    unitStats.completed > 0
                        ? "Finished units"
                        : "None completed yet",
                tone:
                    unitStats.completed > 0 ? ("success" as const) : undefined,
            },
            {
                id: "units-issues",
                label: unitStats.failed > 0 ? "Dropped / Failed" : "Dropped",
                value:
                    unitStats.failed > 0
                        ? unitStats.dropped + unitStats.failed
                        : unitStats.dropped,
                icon: AlertCircle,
                hint:
                    unitStats.failed > 0
                        ? `${unitStats.dropped} dropped · ${unitStats.failed} failed`
                        : unitStats.dropped > 0
                          ? "Withdrawn units"
                          : "None dropped",
                tone:
                    unitStats.dropped + unitStats.failed > 0
                        ? ("warning" as const)
                        : undefined,
            },
        ],
        [unitStats],
    );

    /* ---------- Fetch available units when Available tab opens ---------- */

    useEffect(() => {
        if (tab !== "available" || !active_period_id || !isActive) return;

        let cancelled = false;

        setAvailableLoading(true);
        setAvailableError(null);
        setSelectedIds([]);

        const url = new URL(
            studentUnits.available.url(),
            window.location.origin,
        );
        url.searchParams.set("academic_period_id", String(active_period_id));

        fetch(url.toString(), {
            headers: { Accept: "application/json" },
            credentials: "same-origin",
        })
            .then((r) =>
                r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)),
            )
            .then((data) => {
                if (!cancelled) {
                    setAvailable(
                        Array.isArray(data) ? (data as AvailableUnit[]) : [],
                    );
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setAvailable([]);
                    setAvailableError(
                        "Could not load available units for this period. Please try again.",
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setAvailableLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [tab, active_period_id, isActive, reloadToken]);

    const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

    const filteredAvailable = useMemo(() => {
        const q = availableSearch.trim().toLowerCase();
        if (!q) return available;

        return available.filter(
            (u) =>
                u.label.toLowerCase().includes(q) ||
                (u.code ?? "").toLowerCase().includes(q),
        );
    }, [available, availableSearch]);

    const selectedCredits = useMemo(() => {
        let total = 0;
        for (const u of available) {
            if (selectedSet.has(u.value)) {
                total += toNumberOrZero(u.credits);
            }
        }
        return total;
    }, [available, selectedSet]);

    const selectedVisibleCount = useMemo(
        () => filteredAvailable.filter((u) => selectedSet.has(u.value)).length,
        [filteredAvailable, selectedSet],
    );

    const allSelected =
        filteredAvailable.length > 0 &&
        selectedVisibleCount === filteredAvailable.length;
    const someSelected = selectedVisibleCount > 0 && !allSelected;

    const toggleAll = useCallback(() => {
        if (allSelected) {
            const visibleIds = new Set(filteredAvailable.map((u) => u.value));
            setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
        } else {
            setSelectedIds((prev) =>
                Array.from(
                    new Set([
                        ...prev,
                        ...filteredAvailable.map((u) => u.value),
                    ]),
                ),
            );
        }
    }, [allSelected, filteredAvailable]);

    const toggleOne = useCallback((unitId: number) => {
        setSelectedIds((prev) =>
            prev.includes(unitId)
                ? prev.filter((id) => id !== unitId)
                : [...prev, unitId],
        );
    }, []);

    const registerUnits = useCallback(() => {
        if (selectedIds.length === 0 || !active_period_id || registering) {
            return;
        }

        const count = selectedIds.length;
        setRegistering(true);

        router.post(
            studentUnits.store.url(),
            {
                unit_ids: selectedIds,
                academic_period_id: active_period_id,
            },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    toast.success(
                        `${count} ${count === 1 ? "unit" : "units"} registered successfully.`,
                    );
                    setSelectedIds([]);
                    setReloadToken((n) => n + 1);
                },
                onError: () => {
                    toast.error("Failed to register selected units.");
                },
                onFinish: () => setRegistering(false),
            },
        );
    }, [selectedIds, active_period_id, registering]);

    /* ---------- Export Handlers ---------- */

    const exportToPdf = useCallback(() => {
        if (units.length === 0) {
            toast.info("There are no registered units to export.");
            return;
        }

        Promise.all([import("jspdf"), import("jspdf-autotable")])
            .then(([{ default: jsPDF }, { default: autoTable }]) => {
                const doc = new jsPDF();

                doc.setFontSize(14);
                doc.text("Units Management", 14, 16);

                doc.setFontSize(10);
                const meta = [
                    student.name,
                    enrolment.programme_name,
                    enrolment.academic_year_code,
                    active_period_name,
                ]
                    .filter(Boolean)
                    .join(" · ");
                if (meta) doc.text(meta, 14, 22);

                autoTable(doc, {
                    startY: meta ? 28 : 24,
                    head: [["Code", "Unit", "Credits", "Status"]],
                    body: units.map((u) => {
                        const { code, name, credits } = resolveUnitFields(u);
                        return [
                            code || "—",
                            name || "—",
                            credits !== "" && credits != null
                                ? String(credits)
                                : "—",
                            u.status || "—",
                        ];
                    }),
                    styles: { fontSize: 9 },
                    headStyles: { fillColor: [15, 92, 77] },
                });

                doc.save(
                    `units-${enrolment.academic_year_code ?? "export"}.pdf`,
                );
            })
            .catch(() => {
                toast.error("Failed to generate PDF export.");
            });
    }, [units, student.name, enrolment, active_period_name]);

    const exportToExcel = useCallback(() => {
        if (units.length === 0) {
            toast.info("There are no registered units to export.");
            return;
        }

        import("xlsx")
            .then((XLSX) => {
                const rows = units.map((u) => {
                    const { code, name, credits } = resolveUnitFields(u);
                    return {
                        Code: code,
                        Unit: name,
                        Credits: credits,
                        Status: u.status ?? "",
                    };
                });

                const ws = XLSX.utils.json_to_sheet(rows);
                ws["!cols"] = [
                    { wch: 14 },
                    { wch: 42 },
                    { wch: 10 },
                    { wch: 14 },
                ];

                const wb = XLSX.utils.book_new();
                XLSX.utils.book_append_sheet(wb, ws, "Units");
                XLSX.writeFile(
                    wb,
                    `units-${enrolment.academic_year_code ?? "export"}.xlsx`,
                );
            })
            .catch(() => {
                toast.error("Failed to generate Excel export.");
            });
    }, [units, enrolment]);

    /* ---------- Build Student-shaped prop for UnitsTab ---------- */

    const studentForUnitsTab: Student = useMemo(
        () => ({
            ...({} as Student),
            id: student.id,
            name: student.name,
            admission_number: student.admission_number,
            is_tertiary_level: true,
            is_school_level: false,
            programme_enrolment: {
                id: enrolment.id,
                programme_id: null,
                programme_code: enrolment.programme_code,
                programme_name: enrolment.programme_name,
                course_id: null,
                course_code: enrolment.course_code,
                course_name: enrolment.course_name,
                academic_year_id: null,
                academic_year_code: enrolment.academic_year_code,
                enrolment_date: null,
                status: enrolment.status,
                is_active: isActive,
                display_label: null,
                units,
            },
            class_enrolment: null,
        }),
        [student, enrolment, units, isActive],
    );

    const tabs = useMemo(
        () => [
            {
                id: "history" as TabId,
                label: "Units History",
                icon: History,
                count: units.length,
            },
            {
                id: "available" as TabId,
                label: "Available Units",
                icon: Plus,
                count:
                    tab === "available" && !availableLoading && !availableError
                        ? available.length
                        : undefined,
            },
        ],
        [units.length, tab, availableLoading, availableError, available.length],
    );

    return (
        <>
            <Head title={`Units — ${student.name ?? "Student"}`} />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title="Units Management"
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Layers className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            {enrolment.programme_name && (
                                <span className="font-medium text-foreground">
                                    {enrolment.programme_name}
                                </span>
                            )}
                            {enrolment.academic_year_code && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span>{enrolment.academic_year_code}</span>
                                </>
                            )}
                            {active_period_name && (
                                <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1">
                                        <Clock className="h-3 w-3 shrink-0" />
                                        {active_period_name}
                                    </span>
                                </>
                            )}
                            <span aria-hidden="true">·</span>
                            <StatusIndicator status={enrolment.status} />
                        </div>
                    }
                    actions={
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={units.length === 0}
                                >
                                    <Download className="mr-1.5 h-3.5 w-3.5" />
                                    Export
                                    <ChevronDown className="ml-1.5 h-3.5 w-3.5 opacity-60" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem
                                    onClick={exportToPdf}
                                    className="cursor-pointer"
                                >
                                    <FileText className="mr-2 h-4 w-4" />
                                    Export as PDF
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={exportToExcel}
                                    className="cursor-pointer"
                                >
                                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                                    Export as Excel
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    }
                />

                {/* Row 1: 4 Aligned KPI Stats Cards */}
                <StatsCards data={statCards} cols={4} />

                {/* Row 2: Accessible Tab Bar + Content Panels */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Unit management sections"
                    >
                        {tabs.map((item) => {
                            const Icon = item.icon;
                            const active = tab === item.id;

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="tab"
                                    id={`units-tab-${item.id}`}
                                    aria-selected={active}
                                    aria-controls={`units-panel-${item.id}`}
                                    onClick={() => setTab(item.id)}
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors",
                                        active
                                            ? "border border-border/80 bg-card text-foreground shadow-xs"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon
                                        className="h-3.5 w-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>{item.label}</span>
                                    {typeof item.count === "number" && (
                                        <span
                                            className={cn(
                                                "font-mono text-[11px] tabular-nums",
                                                active
                                                    ? "font-semibold text-primary"
                                                    : "text-muted-foreground/80",
                                            )}
                                        >
                                            {item.count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {tab === "history" && (
                        <div
                            id="units-panel-history"
                            role="tabpanel"
                            aria-labelledby="units-tab-history"
                        >
                            {/* UnitsTab renders its own single-surface card (no StatsCards inside) */}
                            <UnitsTab student={studentForUnitsTab} />
                        </div>
                    )}

                    {tab === "available" && (
                        <section
                            id="units-panel-available"
                            role="tabpanel"
                            aria-labelledby="units-tab-available"
                            className="overflow-hidden rounded-xl border border-border bg-card"
                        >
                            <AvailableUnitsPanel
                                isActive={isActive}
                                hasPeriod={active_period_id !== null}
                                loading={availableLoading}
                                error={availableError}
                                onRetry={() => setReloadToken((n) => n + 1)}
                                available={available}
                                filtered={filteredAvailable}
                                search={availableSearch}
                                onSearchChange={setAvailableSearch}
                                selectedSet={selectedSet}
                                selectedCount={selectedIds.length}
                                selectedCredits={selectedCredits}
                                allSelected={allSelected}
                                someSelected={someSelected}
                                onToggleAll={toggleAll}
                                onToggleOne={toggleOne}
                                onClearSelection={() => setSelectedIds([])}
                                registering={registering}
                                onRegister={registerUnits}
                            />
                        </section>
                    )}
                </div>
            </div>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/* Available Units Panel — Single-Surface Table with Selection Footer         */
/* -------------------------------------------------------------------------- */

function AvailableUnitsPanel({
    isActive,
    hasPeriod,
    loading,
    error,
    onRetry,
    available,
    filtered,
    search,
    onSearchChange,
    selectedSet,
    selectedCount,
    selectedCredits,
    allSelected,
    someSelected,
    onToggleAll,
    onToggleOne,
    onClearSelection,
    registering,
    onRegister,
}: {
    isActive: boolean;
    hasPeriod: boolean;
    loading: boolean;
    error: string | null;
    onRetry: () => void;
    available: AvailableUnit[];
    filtered: AvailableUnit[];
    search: string;
    onSearchChange: (value: string) => void;
    selectedSet: Set<number>;
    selectedCount: number;
    selectedCredits: number;
    allSelected: boolean;
    someSelected: boolean;
    onToggleAll: () => void;
    onToggleOne: (unitId: number) => void;
    onClearSelection: () => void;
    registering: boolean;
    onRegister: () => void;
}) {
    if (!isActive) {
        return (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Layers className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-foreground">
                    Registration unavailable
                </p>
                <p className="max-w-sm text-xs text-muted-foreground">
                    Unit registration is disabled while this programme enrolment
                    is not active.
                </p>
            </div>
        );
    }

    if (!hasPeriod) {
        return (
            <div className="p-6">
                <EmptyState
                    icon={Clock}
                    title="No active period"
                    description="There is no current academic period for your enrolment yet. Contact your administrator."
                />
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2 px-6 py-12 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading available units…
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                    <AlertCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                        Unable to load units
                    </p>
                    <p className="max-w-sm text-xs text-muted-foreground">
                        {error}
                    </p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onRetry}
                >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    Retry
                </Button>
            </div>
        );
    }

    if (available.length === 0) {
        return (
            <div className="p-6">
                <EmptyState
                    icon={Layers}
                    title="No available units"
                    description="All eligible units for this period are already registered."
                />
            </div>
        );
    }

    return (
        <>
            {/* Header + Search */}
            <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-sm font-semibold text-foreground">
                        Available for registration
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                        {available.length} eligible{" "}
                        {available.length === 1 ? "unit" : "units"} for the
                        active period
                    </p>
                </div>

                <div className="relative w-full sm:w-64">
                    <Search
                        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                    />
                    <Input
                        type="search"
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Search by unit name or code…"
                        aria-label="Search available units"
                        className="h-8 pl-8 pr-7 text-xs"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => onSearchChange("")}
                            aria-label="Clear search"
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="px-6 py-10 text-center text-xs text-muted-foreground">
                    No units match &ldquo;{search.trim()}&rdquo;.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/20 hover:bg-muted/20">
                                <TableHead className="w-11 pl-5">
                                    <Checkbox
                                        checked={
                                            allSelected
                                                ? true
                                                : someSelected
                                                  ? "indeterminate"
                                                  : false
                                        }
                                        onCheckedChange={onToggleAll}
                                        aria-label="Select all visible units"
                                    />
                                </TableHead>
                                <TableHead className="w-28 text-xs">
                                    Code
                                </TableHead>
                                <TableHead className="text-xs">Unit</TableHead>
                                <TableHead className="w-24 pr-5 text-right text-xs">
                                    Credits
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.map((unit) => {
                                const checked = selectedSet.has(unit.value);

                                return (
                                    <TableRow
                                        key={unit.value}
                                        data-state={
                                            checked ? "selected" : undefined
                                        }
                                        className={cn(
                                            "cursor-pointer transition-colors",
                                            checked && "bg-primary/[0.04]",
                                        )}
                                        onClick={() => onToggleOne(unit.value)}
                                    >
                                        <TableCell
                                            className="pl-5"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <Checkbox
                                                checked={checked}
                                                onCheckedChange={() =>
                                                    onToggleOne(unit.value)
                                                }
                                                aria-label={`Select ${unit.label}`}
                                            />
                                        </TableCell>
                                        <TableCell className="font-mono text-xs text-muted-foreground">
                                            {unit.code ?? "—"}
                                        </TableCell>
                                        <TableCell className="text-sm font-medium text-foreground">
                                            {unit.label}
                                        </TableCell>
                                        <TableCell className="pr-5 text-right font-mono text-xs tabular-nums text-muted-foreground">
                                            {unit.credits ?? "—"}
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}

            {/* Action Footer */}
            <div className="flex flex-col gap-3 border-t border-border bg-muted/30 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground tabular-nums">
                    {selectedCount > 0 ? (
                        <>
                            <span className="font-mono font-semibold text-foreground">
                                {selectedCount} selected
                            </span>
                            {selectedCredits > 0 && (
                                <span className="ml-2 font-mono text-muted-foreground">
                                    · {selectedCredits} credits
                                </span>
                            )}
                            <span className="ml-2">Ready to register.</span>
                        </>
                    ) : (
                        "Select one or more units to register."
                    )}
                </p>

                <div className="flex items-center gap-2">
                    {selectedCount > 0 && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={registering}
                            onClick={onClearSelection}
                        >
                            Clear
                        </Button>
                    )}

                    <Button
                        type="button"
                        onClick={onRegister}
                        disabled={selectedCount === 0 || registering}
                        size="sm"
                    >
                        {registering ? (
                            <>
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                Registering…
                            </>
                        ) : (
                            <>
                                <Check className="mr-1.5 h-3.5 w-3.5" />
                                Register{" "}
                                {selectedCount > 0 ? `(${selectedCount})` : ""}
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </>
    );
}
