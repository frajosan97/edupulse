import { Head, router } from "@inertiajs/react";
import { AnimatePresence, motion } from "framer-motion";
import {
    Check,
    Clock,
    History,
    Layers,
    Loader2,
    Plus,
    Search,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { UnitsTab } from "@/components/partials/student/tabs/units-tab";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

const easeOut = [0.16, 1, 0.3, 1] as const;

export default function RegisterUnits({
    student,
    enrolment,
    active_period_id,
    active_period_name,
    units,
}: Props) {
    const [tab, setTab] = useState<TabId>("history");

    const [available, setAvailable] = useState<AvailableUnit[]>([]);
    const [availableLoading, setAvailableLoading] = useState(false);
    const [availableSearch, setAvailableSearch] = useState("");
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [registering, setRegistering] = useState(false);

    const isActive = enrolment.status === "enrolled";

    /* ── Fetch available units when the Available tab opens ──────────────── */

    useEffect(() => {
        if (tab !== "available" || !active_period_id) return;

        let cancelled = false;

        setAvailableLoading(true);
        setAvailable([]);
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
                r.ok ? r.json() : Promise.reject(new Error("fetch failed")),
            )
            .then((data) => {
                if (!cancelled) setAvailable(data as AvailableUnit[]);
            })
            .catch(() => {
                if (!cancelled) setAvailable([]);
            })
            .finally(() => {
                if (!cancelled) setAvailableLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [tab, active_period_id]);

    const filteredAvailable = useMemo(() => {
        const q = availableSearch.trim().toLowerCase();
        if (!q) return available;

        return available.filter(
            (u) =>
                u.label.toLowerCase().includes(q) ||
                (u.code ?? "").toLowerCase().includes(q),
        );
    }, [available, availableSearch]);

    const allSelected =
        filteredAvailable.length > 0 &&
        filteredAvailable.every((u) => selectedIds.includes(u.value));

    const toggleAll = useCallback(() => {
        if (allSelected) {
            setSelectedIds((prev) =>
                prev.filter(
                    (id) => !filteredAvailable.some((u) => u.value === id),
                ),
            );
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
        if (selectedIds.length === 0 || !active_period_id || registering)
            return;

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
                    setSelectedIds([]);
                },
                onFinish: () => setRegistering(false),
            },
        );
    }, [selectedIds, active_period_id, registering]);

    /* ── Build a Student-shaped prop for UnitsTab ────────────────────────── */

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

    /* ── Tabs ────────────────────────────────────────────────────────────── */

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
                    tab === "available" && !availableLoading
                        ? available.length
                        : undefined,
            },
        ],
        [units.length, tab, availableLoading, available.length],
    );

    /* ── Render ──────────────────────────────────────────────────────────── */

    return (
        <>
            <Head title={`Units — ${student.name ?? "Student"}`} />

            <div className="mx-auto w-full max-w-6xl space-y-4 p-4 md:p-6">
                <PageHeader
                    title="Units Management"
                    meta={
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                            <span>{enrolment.programme_name}</span>
                            <span>·</span>
                            <span>{enrolment.academic_year_code}</span>
                            {active_period_name && (
                                <>
                                    <span>·</span>
                                    <span className="inline-flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        {active_period_name}
                                    </span>
                                </>
                            )}
                        </div>
                    }
                />

                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.2, ease: easeOut }}
                    className="rounded-xl border bg-card shadow-sm"
                >
                    <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b px-3">
                        {tabs.map((item) => {
                            const Icon = item.icon;
                            const active = tab === item.id;

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setTab(item.id)}
                                    className={cn(
                                        "relative flex items-center gap-1.5 whitespace-nowrap px-3 py-3 text-sm font-medium transition-colors",
                                        active
                                            ? "text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    {item.label}
                                    {typeof item.count === "number" && (
                                        <span
                                            className={cn(
                                                "ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                                                active
                                                    ? "bg-primary/10 text-primary"
                                                    : "bg-muted text-muted-foreground",
                                            )}
                                        >
                                            {item.count}
                                        </span>
                                    )}

                                    {active && (
                                        <motion.div
                                            layoutId="register-units-tab-underline"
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
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={tab}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.15, ease: easeOut }}
                            >
                                {tab === "history" && (
                                    <UnitsTab student={studentForUnitsTab} />
                                )}

                                {tab === "available" && (
                                    <AvailableUnitsPanel
                                        isActive={isActive}
                                        hasPeriod={active_period_id !== null}
                                        loading={availableLoading}
                                        available={available}
                                        filtered={filteredAvailable}
                                        search={availableSearch}
                                        onSearchChange={setAvailableSearch}
                                        selectedIds={selectedIds}
                                        allSelected={allSelected}
                                        onToggleAll={toggleAll}
                                        onToggleOne={toggleOne}
                                        registering={registering}
                                        onRegister={registerUnits}
                                    />
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </motion.div>
            </div>
        </>
    );
}

/* ------------------------------------------------------------------------- */
/* Available units panel — table with checkboxes                              */
/* ------------------------------------------------------------------------- */

function AvailableUnitsPanel({
    isActive,
    hasPeriod,
    loading,
    available,
    filtered,
    search,
    onSearchChange,
    selectedIds,
    allSelected,
    onToggleAll,
    onToggleOne,
    registering,
    onRegister,
}: {
    isActive: boolean;
    hasPeriod: boolean;
    loading: boolean;
    available: AvailableUnit[];
    filtered: AvailableUnit[];
    search: string;
    onSearchChange: (value: string) => void;
    selectedIds: number[];
    allSelected: boolean;
    onToggleAll: () => void;
    onToggleOne: (unitId: number) => void;
    registering: boolean;
    onRegister: () => void;
}) {
    if (!isActive) {
        return (
            <div className="flex items-center gap-2 rounded-md border border-dashed px-3 py-6 text-sm text-muted-foreground">
                <Layers className="h-4 w-4 shrink-0" />
                Unit registration is unavailable while the programme enrolment
                is not active.
            </div>
        );
    }

    if (!hasPeriod) {
        return (
            <EmptyState
                icon={Clock}
                title="No active period"
                description="There is no current academic period for your enrolment yet. Contact your administrator."
            />
        );
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading available units…
            </div>
        );
    }

    if (available.length === 0) {
        return (
            <EmptyState
                icon={Layers}
                title="No available units"
                description="All eligible units for this period are already registered."
            />
        );
    }

    return (
        <div className="space-y-3">
            <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search units by name or code…"
                    className="pl-8"
                />
            </div>

            {filtered.length === 0 ? (
                <div className="flex items-center gap-2 rounded-md border border-dashed px-3 py-6 text-sm text-muted-foreground">
                    No units match "{search}".
                </div>
            ) : (
                <>
                    <div className="rounded-lg border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-10">
                                        <Checkbox
                                            checked={allSelected}
                                            onCheckedChange={onToggleAll}
                                            aria-label="Select all"
                                        />
                                    </TableHead>
                                    <TableHead>Code</TableHead>
                                    <TableHead>Unit</TableHead>
                                    <TableHead className="w-24 text-right">
                                        Credits
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filtered.map((unit) => {
                                    const checked = selectedIds.includes(
                                        unit.value,
                                    );

                                    return (
                                        <TableRow
                                            key={unit.value}
                                            data-state={
                                                checked ? "selected" : undefined
                                            }
                                            className="cursor-pointer"
                                            onClick={() =>
                                                onToggleOne(unit.value)
                                            }
                                        >
                                            <TableCell
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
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
                                            <TableCell className="font-medium">
                                                {unit.label}
                                            </TableCell>
                                            <TableCell className="text-right text-sm text-muted-foreground">
                                                {unit.credits ?? "—"}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                        <p className="text-xs text-muted-foreground">
                            {selectedIds.length > 0 ? (
                                <>
                                    <Badge
                                        variant="outline"
                                        className="mr-2 rounded-full"
                                    >
                                        {selectedIds.length} selected
                                    </Badge>
                                    Ready to register.
                                </>
                            ) : (
                                "Select one or more units to register."
                            )}
                        </p>
                        <Button
                            type="button"
                            onClick={onRegister}
                            disabled={selectedIds.length === 0 || registering}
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
                                    {selectedIds.length > 0
                                        ? `(${selectedIds.length})`
                                        : ""}
                                </>
                            )}
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
}
