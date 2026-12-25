// resources/js/components/partials/student/tabs/units-tab.tsx
import {
    CalendarDays,
    ChevronDown,
    Clock,
    Layers,
    Search,
    UserCog,
    X,
} from "lucide-react";
import { useMemo, useState } from "react";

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

import type { EnrolledUnit, Student } from "@/types/student";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface UnitsTabProps {
    student: Student;
}

type StatusFilter = "all" | "active" | "completed" | "dropped" | "failed";

interface PeriodGroup {
    key: string;
    periodName: string | null;
    periodId: number | null;
    units: EnrolledUnit[];
}

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    registered: {
        label: "Registered",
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
    failed: {
        label: "Failed",
        dot: "bg-rose-600",
        text: "text-rose-700 dark:text-rose-400",
    },
    dropped: {
        label: "Dropped",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
};

function isActiveStatus(status: string | null): boolean {
    const s = (status ?? "").toLowerCase();
    return s === "registered" || s === "active";
}

function StatusIndicator({ status }: { status: string | null }) {
    if (!status) {
        return <span className="text-xs text-muted-foreground">—</span>;
    }

    const key = status.trim().toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: key
            .replace(/[_-]+/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase()),
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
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

function groupByPeriod(units: EnrolledUnit[]): PeriodGroup[] {
    if (units.length === 0) return [];

    const periodMap = new Map<string, PeriodGroup>();

    for (const unit of units) {
        const periodKey = String(unit.academic_period_id ?? "none");
        if (!periodMap.has(periodKey)) {
            periodMap.set(periodKey, {
                key: periodKey,
                periodId: unit.academic_period_id,
                periodName: unit.academic_period_name,
                units: [],
            });
        }
        periodMap.get(periodKey)!.units.push(unit);
    }

    return Array.from(periodMap.values())
        .map((period) => ({
            ...period,
            units: [...period.units].sort((a, b) => {
                const aActive = isActiveStatus(a.status) ? 0 : 1;
                const bActive = isActiveStatus(b.status) ? 0 : 1;
                if (aActive !== bActive) return aActive - bActive;
                return String(a.unit_code ?? "").localeCompare(
                    String(b.unit_code ?? ""),
                );
            }),
        }))
        .sort((a, b) => {
            if (a.periodId === null && b.periodId !== null) return 1;
            if (a.periodId !== null && b.periodId === null) return -1;
            return (a.periodId ?? 0) - (b.periodId ?? 0);
        });
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function UnitsTab({ student }: UnitsTabProps) {
    const enrolment = student.programme_enrolment;
    const units = useMemo(() => enrolment?.units ?? [], [enrolment?.units]);

    const [query, setQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [collapsedPeriods, setCollapsedPeriods] = useState<Set<string>>(
        () => new Set(),
    );

    const counts = useMemo(() => {
        let active = 0;
        let completed = 0;
        let dropped = 0;
        let failed = 0;

        for (const u of units) {
            const s = (u.status ?? "").toLowerCase();
            if (s === "registered" || s === "active") active += 1;
            else if (s === "completed") completed += 1;
            else if (s === "dropped") dropped += 1;
            else if (s === "failed") failed += 1;
        }

        return { active, completed, dropped, failed, total: units.length };
    }, [units]);

    const filteredUnits = useMemo(() => {
        const q = query.trim().toLowerCase();
        return units.filter((u) => {
            if (statusFilter !== "all") {
                const s = (u.status ?? "").toLowerCase();
                if (statusFilter === "active") {
                    if (!isActiveStatus(s)) return false;
                } else if (s !== statusFilter) {
                    return false;
                }
            }

            if (!q) return true;
            return (
                String(u.unit_code ?? "")
                    .toLowerCase()
                    .includes(q) ||
                String(u.unit_name ?? "")
                    .toLowerCase()
                    .includes(q) ||
                String(u.academic_period_name ?? "")
                    .toLowerCase()
                    .includes(q)
            );
        });
    }, [units, query, statusFilter]);

    const periods = useMemo(
        () => groupByPeriod(filteredUnits),
        [filteredUnits],
    );

    if (!student.is_tertiary_level) {
        return null;
    }

    if (!enrolment) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <UserCog className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                        No programme enrolment
                    </p>
                    <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                        Enrol the student in a programme before registering
                        units.
                    </p>
                </div>
            </div>
        );
    }

    if (units.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Layers className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                        No units yet
                    </p>
                    <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                        Units registered from the student&apos;s portal will
                        appear here.
                    </p>
                </div>
            </div>
        );
    }

    const togglePeriod = (key: string) => {
        setCollapsedPeriods((prev) => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    };

    const filterOptions: {
        value: StatusFilter;
        label: string;
        count: number;
    }[] = [
        { value: "all", label: "All", count: counts.total },
        { value: "active", label: "Active", count: counts.active },
        { value: "completed", label: "Completed", count: counts.completed },
        { value: "dropped", label: "Dropped", count: counts.dropped },
        ...(counts.failed > 0
            ? [
                  {
                      value: "failed" as const,
                      label: "Failed",
                      count: counts.failed,
                  },
              ]
            : []),
    ];

    return (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
            {/* Header + Filter Bar */}
            <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                    <CalendarDays
                        className="h-4 w-4 shrink-0 text-primary"
                        aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-foreground">
                        {enrolment.academic_year_code ?? "Academic year"}
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        · {filteredUnits.length} of {counts.total} unit
                        {counts.total === 1 ? "" : "s"}
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {units.length > 5 && (
                        <div className="relative w-full sm:w-52">
                            <Search
                                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                                aria-hidden="true"
                            />
                            <Input
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Filter units…"
                                aria-label="Filter units"
                                className="h-8 pl-8 pr-7 text-xs"
                            />
                            {query && (
                                <button
                                    type="button"
                                    onClick={() => setQuery("")}
                                    aria-label="Clear filter"
                                    className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    )}

                    <div
                        className="inline-flex flex-wrap items-center gap-0.5 rounded-lg bg-muted/60 p-0.5"
                        role="group"
                        aria-label="Filter units by status"
                    >
                        {filterOptions.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => setStatusFilter(opt.value)}
                                aria-pressed={statusFilter === opt.value}
                                className={cn(
                                    "rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors",
                                    statusFilter === opt.value
                                        ? "bg-card text-foreground shadow-xs"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {opt.label}{" "}
                                <span className="font-mono tabular-nums opacity-70">
                                    {opt.count}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Period Sections */}
            {periods.length === 0 ? (
                <div className="px-6 py-10 text-center text-xs text-muted-foreground">
                    No units match the current filter.
                </div>
            ) : (
                <div className="divide-y divide-border">
                    {periods.map((period) => {
                        const isOpen = !collapsedPeriods.has(period.key);
                        return (
                            <div key={period.key}>
                                <button
                                    type="button"
                                    onClick={() => togglePeriod(period.key)}
                                    aria-expanded={isOpen}
                                    className="flex w-full items-center justify-between gap-3 bg-muted/25 px-5 py-3 text-left transition-colors hover:bg-muted/50"
                                >
                                    <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                                        <Clock
                                            className="h-3.5 w-3.5 text-muted-foreground"
                                            aria-hidden="true"
                                        />
                                        <span>
                                            {period.periodName ??
                                                "Unassigned period"}
                                        </span>
                                        <span className="font-mono font-normal tabular-nums text-muted-foreground">
                                            · {period.units.length} unit
                                            {period.units.length === 1
                                                ? ""
                                                : "s"}
                                        </span>
                                    </span>
                                    <ChevronDown
                                        className={cn(
                                            "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                                            isOpen && "rotate-180",
                                        )}
                                        aria-hidden="true"
                                    />
                                </button>

                                {isOpen && (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="bg-muted/10 hover:bg-muted/10">
                                                    <TableHead className="w-28 pl-5 text-xs">
                                                        Code
                                                    </TableHead>
                                                    <TableHead className="text-xs">
                                                        Unit
                                                    </TableHead>
                                                    <TableHead className="w-32 text-xs">
                                                        Attempt
                                                    </TableHead>
                                                    <TableHead className="w-36 pr-5 text-right text-xs">
                                                        Status
                                                    </TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {period.units.map((unit) => (
                                                    <TableRow key={unit.id}>
                                                        <TableCell className="pl-5 font-mono text-xs text-muted-foreground">
                                                            {unit.unit_code ??
                                                                "—"}
                                                        </TableCell>
                                                        <TableCell className="text-sm font-medium text-foreground">
                                                            {unit.unit_name ??
                                                                "Unknown unit"}
                                                        </TableCell>
                                                        <TableCell className="text-xs text-muted-foreground tabular-nums">
                                                            {unit.is_repeat ? (
                                                                <span className="font-medium text-amber-700 dark:text-amber-400">
                                                                    Repeat #
                                                                    {unit.attempt_number ??
                                                                        "?"}
                                                                </span>
                                                            ) : (
                                                                "1st"
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="pr-5 text-right">
                                                            <StatusIndicator
                                                                status={
                                                                    unit.status
                                                                }
                                                            />
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
