import { CalendarDays, Clock, Layers, UserCog } from "lucide-react";
import { useMemo } from "react";

import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { StatsCards } from "@/components/stats-cards";
import { cn } from "@/lib/utils";

import type { EnrolledUnit, Student } from "@/types/student";

/* ------------------------------------------------------------------------- */
/* Types                                                                      */
/* ------------------------------------------------------------------------- */

interface UnitsTabProps {
    student: Student;
}

interface PeriodGroup {
    key: string;
    periodName: string | null;
    periodId: number | null;
    units: EnrolledUnit[];
}

interface YearGroup {
    key: string;
    yearId: number | null;
    yearCode: string | null;
    periods: PeriodGroup[];
    totalUnits: number;
}

/* ------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* ------------------------------------------------------------------------- */

function isActiveStatus(status: string | null): boolean {
    const s = (status ?? "").toLowerCase();
    return s === "registered" || s === "active";
}

function groupUnits(
    units: EnrolledUnit[],
    academicYearId: number | null,
    academicYearCode: string | null,
): YearGroup[] {
    if (units.length === 0) return [];

    const periodMap = new Map<string, PeriodGroup>();

    for (const unit of units) {
        const periodKey = `${unit.academic_period_id ?? "none"}`;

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

    const periods = Array.from(periodMap.values())
        .map((p) => ({
            ...p,
            units: [...p.units].sort((a, b) => {
                const aActive = isActiveStatus(a.status) ? 0 : 1;
                const bActive = isActiveStatus(b.status) ? 0 : 1;
                if (aActive !== bActive) return aActive - bActive;
                return b.id - a.id;
            }),
        }))
        .sort((a, b) => {
            if (a.periodId === null && b.periodId !== null) return 1;
            if (a.periodId !== null && b.periodId === null) return -1;
            return (a.periodId ?? 0) - (b.periodId ?? 0);
        });

    const yearKey = `${academicYearId ?? "none"}`;

    return [
        {
            key: yearKey,
            yearId: academicYearId,
            yearCode: academicYearCode,
            periods,
            totalUnits: units.length,
        },
    ];
}

/* ------------------------------------------------------------------------- */
/* Small primitives                                                           */
/* ------------------------------------------------------------------------- */

function StatusBadge({ status }: { status: string | null }) {
    if (!status)
        return <span className="text-xs text-muted-foreground">—</span>;

    const lower = status.toLowerCase();
    const tone = isActiveStatus(status)
        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
        : lower === "completed"
          ? "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300"
          : lower === "failed"
            ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
            : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300";

    return (
        <Badge
            variant="outline"
            className={cn("shrink-0 rounded-full capitalize", tone)}
        >
            {status}
        </Badge>
    );
}

/* ------------------------------------------------------------------------- */
/* Component                                                                  */
/* ------------------------------------------------------------------------- */

export function UnitsTab({ student }: UnitsTabProps) {
    const enrolment = student.programme_enrolment;
    const units = enrolment?.units ?? [];

    const groups = useMemo(
        () =>
            groupUnits(
                units,
                enrolment?.academic_year_id ?? null,
                enrolment?.academic_year_code ?? null,
            ),
        [units, enrolment?.academic_year_id, enrolment?.academic_year_code],
    );

    const counts = useMemo(() => {
        let active = 0;
        let completed = 0;
        let dropped = 0;
        let failed = 0;

        for (const u of units) {
            const s = (u.status ?? "").toLowerCase();
            if (s === "registered" || s === "active") active++;
            else if (s === "completed") completed++;
            else if (s === "dropped") dropped++;
            else if (s === "failed") failed++;
        }

        return { active, completed, dropped, failed, total: units.length };
    }, [units]);

    const isTertiary = student.is_tertiary_level;

    if (!isTertiary) {
        return null;
    }

    if (!enrolment) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="rounded-full bg-muted p-4">
                    <UserCog className="h-7 w-7 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold">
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
                <div className="rounded-full bg-muted p-4">
                    <Layers className="h-7 w-7 text-muted-foreground" />
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-semibold">No units yet</p>
                    <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                        Units registered from the student's portal will appear
                        here.
                    </p>
                </div>
            </div>
        );
    }

    const defaultOpenYears = groups.map((g) => g.key);
    const defaultOpenPeriods = groups.flatMap((g) =>
        g.periods.map((p) => `${g.key}-${p.key}`),
    );

    return (
        <div className="space-y-5">
            {/* Summary cards */}
            <StatsCards
                data={[
                    {
                        id: "units-total",
                        label: "Total Units",
                        value: counts.total,
                        icon: Layers,
                        description: `Unit${counts.total === 1 ? "" : "s"} on record`,
                        accent: true,
                    },
                    {
                        id: "units-active",
                        label: "Active",
                        value: counts.active,
                        icon: Clock,
                        description:
                            counts.active > 0
                                ? "Currently registered"
                                : "None registered yet",
                        tone: counts.active > 0 ? "success" : undefined,
                    },
                    {
                        id: "units-completed",
                        label: "Completed",
                        value: counts.completed,
                        icon: CalendarDays,
                        description:
                            counts.completed > 0
                                ? "Finished units"
                                : "None completed yet",
                        tone: counts.completed > 0 ? "success" : undefined,
                    },
                    {
                        id: "units-dropped",
                        label: "Dropped",
                        value: counts.dropped,
                        icon: Layers,
                        description:
                            counts.dropped > 0
                                ? "Withdrawn units"
                                : "None dropped",
                        tone: counts.dropped > 0 ? "warning" : undefined,
                    },
                ]}
            />

            {/* Years → Periods → Table, all as accordions */}
            <Accordion
                type="multiple"
                defaultValue={defaultOpenYears}
                className="space-y-3"
            >
                {groups.map((year) => (
                    <AccordionItem
                        key={year.key}
                        value={year.key}
                        className="rounded-lg border bg-card"
                    >
                        <AccordionTrigger className="px-4 py-3 hover:no-underline">
                            <div className="flex flex-1 items-center gap-2 text-left">
                                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm font-semibold">
                                    {year.yearCode ?? "Unknown academic year"}
                                </span>
                                <Badge
                                    variant="outline"
                                    className="rounded-full text-xs font-medium"
                                >
                                    {year.totalUnits} unit
                                    {year.totalUnits === 1 ? "" : "s"}
                                </Badge>
                            </div>
                        </AccordionTrigger>

                        <AccordionContent className="px-4 pb-4 pt-0">
                            <Accordion
                                type="multiple"
                                defaultValue={defaultOpenPeriods}
                                className="space-y-2"
                            >
                                {year.periods.map((period) => (
                                    <AccordionItem
                                        key={`${year.key}-${period.key}`}
                                        value={`${year.key}-${period.key}`}
                                        className="rounded-md border"
                                    >
                                        <AccordionTrigger className="px-3 py-2 hover:no-underline">
                                            <div className="flex flex-1 items-center gap-2 text-left">
                                                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                                <span className="text-sm font-medium">
                                                    {period.periodName ??
                                                        "Unassigned period"}
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    · {period.units.length} unit
                                                    {period.units.length === 1
                                                        ? ""
                                                        : "s"}
                                                </span>
                                            </div>
                                        </AccordionTrigger>

                                        <AccordionContent className="px-3 pb-3 pt-0">
                                            <div className="rounded-lg border">
                                                <Table>
                                                    <TableHeader>
                                                        <TableRow>
                                                            <TableHead className="w-[110px]">
                                                                Code
                                                            </TableHead>
                                                            <TableHead>
                                                                Unit
                                                            </TableHead>
                                                            <TableHead className="w-28">
                                                                Attempt
                                                            </TableHead>
                                                            <TableHead className="w-32">
                                                                Status
                                                            </TableHead>
                                                        </TableRow>
                                                    </TableHeader>
                                                    <TableBody>
                                                        {period.units.map(
                                                            (unit) => (
                                                                <TableRow
                                                                    key={
                                                                        unit.id
                                                                    }
                                                                >
                                                                    <TableCell className="font-mono text-xs text-muted-foreground">
                                                                        {unit.unit_code ??
                                                                            "—"}
                                                                    </TableCell>
                                                                    <TableCell className="font-medium">
                                                                        {unit.unit_name ??
                                                                            "Unknown unit"}
                                                                    </TableCell>
                                                                    <TableCell className="text-sm text-muted-foreground">
                                                                        {unit.is_repeat
                                                                            ? `Attempt ${unit.attempt_number ?? "?"}`
                                                                            : "1"}
                                                                    </TableCell>
                                                                    <TableCell>
                                                                        <StatusBadge
                                                                            status={
                                                                                unit.status
                                                                            }
                                                                        />
                                                                    </TableCell>
                                                                </TableRow>
                                                            ),
                                                        )}
                                                    </TableBody>
                                                </Table>
                                            </div>
                                        </AccordionContent>
                                    </AccordionItem>
                                ))}
                            </Accordion>
                        </AccordionContent>
                    </AccordionItem>
                ))}
            </Accordion>
        </div>
    );
}
