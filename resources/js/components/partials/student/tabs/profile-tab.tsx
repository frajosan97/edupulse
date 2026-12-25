// resources/js/components/partials/student/tabs/profile-tab.tsx
import {
    BookOpen,
    Building2,
    CalendarDays,
    CheckCircle2,
    GraduationCap,
    Hash,
    History,
    Layers,
    Mail,
    MapPin,
    Navigation,
    Phone,
    School,
    ShieldCheck,
    User as UserIcon,
    Users,
} from "lucide-react";

import { ProfileSection } from "@/components/ui/profile-section";
import { DetailRow } from "@/components/ui/detail-row";
import { cn, formatDate } from "@/lib/utils";

import type {
    ClassEnrolmentHistoryRow,
    ProgrammeEnrolmentHistoryRow,
    Student,
    StudentGeo,
    StudentGuardian,
} from "@/types/student";

interface ProfileTabProps {
    student: Student;
}

/* -------------------------------------------------------------------------- */
/* Helpers & Small Primitives                                                 */
/* -------------------------------------------------------------------------- */

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    active: {
        label: "Active",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    enrolled: {
        label: "Enrolled",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    completed: {
        label: "Completed",
        dot: "bg-sky-600",
        text: "text-sky-700 dark:text-sky-400",
    },
    inactive: {
        label: "Inactive",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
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
    dropped: {
        label: "Dropped",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
};

function formatStatusLabel(value: string | null | undefined): string {
    const key = String(value ?? "")
        .trim()
        .toLowerCase();
    return (
        STATUS_META[key]?.label ??
        (key
            ? key
                  .replace(/[_-]+/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase())
            : "Unknown")
    );
}

function EmptyValue() {
    return (
        <span className="text-xs italic text-muted-foreground/70">Not set</span>
    );
}

/** Unboxed status dot indicator (zero-pill hairline convention) */
function StatusIndicator({
    value,
    activeFallback,
}: {
    value: string | null | undefined;
    activeFallback?: boolean;
}) {
    const key = String(value ?? "")
        .trim()
        .toLowerCase();
    const mapped = STATUS_META[key];

    const dot = mapped
        ? mapped.dot
        : activeFallback === true
          ? "bg-emerald-600"
          : activeFallback === false
            ? "bg-amber-500"
            : "bg-muted-foreground/60";

    const text = mapped
        ? mapped.text
        : activeFallback === true
          ? "text-emerald-700 dark:text-emerald-400"
          : activeFallback === false
            ? "text-amber-700 dark:text-amber-400"
            : "text-muted-foreground";

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium",
                text,
            )}
        >
            <span
                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", dot)}
                aria-hidden="true"
            />
            {formatStatusLabel(value)}
        </span>
    );
}

function resolveGeo(student: Student): StudentGeo {
    if (student.geo) return student.geo;

    return {
        county_id: student.county_id ?? null,
        county_name: student.county_name ?? null,
        constituency_id: student.constituency_id ?? null,
        constituency_name: student.constituency_name ?? null,
        ward_id: student.ward_id ?? null,
        ward_name: student.ward_name ?? null,
        location_id: student.location_id ?? null,
        location_name: student.location_name ?? null,
    };
}

/* -------------------------------------------------------------------------- */
/* Guardians Section                                                          */
/* -------------------------------------------------------------------------- */

function GuardiansSection({ student }: { student: Student }) {
    const guardians = student.guardians ?? [];

    return (
        <ProfileSection
            title={
                guardians.length > 0
                    ? `Guardians (${guardians.length})`
                    : "Guardians"
            }
        >
            {guardians.length === 0 ? (
                <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                    <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
                    No guardians linked to this student.
                </div>
            ) : (
                <ul className="divide-y divide-border/70">
                    {guardians.map((g) => (
                        <GuardianRow key={g.id} guardian={g} />
                    ))}
                </ul>
            )}
        </ProfileSection>
    );
}

function GuardianRow({ guardian: g }: { guardian: StudentGuardian }) {
    const displayName =
        g.full_name?.trim() ||
        [g.first_name, g.last_name].filter(Boolean).join(" ").trim() ||
        "Unnamed guardian";

    const initials = [g.first_name, g.last_name]
        .filter((s): s is string => Boolean(s && s.trim()))
        .map((s) => s.trim().charAt(0).toUpperCase())
        .join("")
        .slice(0, 2);

    const roleFlags: { label: string; className: string }[] = [];
    if (g.is_primary_contact) {
        roleFlags.push({
            label: "Primary",
            className: "text-emerald-700 dark:text-emerald-400",
        });
    }
    if (g.is_emergency_contact) {
        roleFlags.push({
            label: "Emergency",
            className: "text-amber-700 dark:text-amber-400",
        });
    }
    if (g.can_collect) {
        roleFlags.push({
            label: "Can collect",
            className: "text-sky-700 dark:text-sky-400",
        });
    }

    return (
        <li className="py-3.5 first:pt-0 last:pb-0">
            <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {initials || (
                        <Users className="h-4 w-4" aria-hidden="true" />
                    )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium leading-5 text-foreground">
                                {displayName}
                            </p>
                            {g.relationship && (
                                <p className="text-xs capitalize text-muted-foreground">
                                    {g.relationship}
                                </p>
                            )}
                        </div>

                        {roleFlags.length > 0 && (
                            <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-medium">
                                {roleFlags.map((flag, idx) => (
                                    <span
                                        key={flag.label}
                                        className="inline-flex items-center gap-2"
                                    >
                                        {idx > 0 && (
                                            <span
                                                className="text-border"
                                                aria-hidden="true"
                                            >
                                                ·
                                            </span>
                                        )}
                                        <span className={flag.className}>
                                            {flag.label}
                                        </span>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {g.phone && (
                            <a
                                href={`tel:${g.phone}`}
                                className="inline-flex items-center gap-1.5 font-mono text-primary hover:underline"
                            >
                                <Phone
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                {g.phone}
                            </a>
                        )}
                        {g.alternative_phone && (
                            <span className="inline-flex items-center gap-1.5 font-mono">
                                <Phone
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                {g.alternative_phone}
                                <span className="font-sans text-[11px] text-muted-foreground/70">
                                    (alt)
                                </span>
                            </span>
                        )}
                        {g.email && (
                            <a
                                href={`mailto:${g.email}`}
                                className="inline-flex items-center gap-1.5 break-all text-primary hover:underline"
                            >
                                <Mail
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                {g.email}
                            </a>
                        )}
                        {g.occupation && (
                            <span className="inline-flex items-center gap-1.5">
                                {g.occupation}
                            </span>
                        )}
                        {g.residential_address && (
                            <span className="inline-flex items-center gap-1.5">
                                <MapPin
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                {g.residential_address}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </li>
    );
}

/* -------------------------------------------------------------------------- */
/* Enrolment History Section                                                  */
/* -------------------------------------------------------------------------- */

type HistoryRow =
    | (ClassEnrolmentHistoryRow & { kind: "class" })
    | (ProgrammeEnrolmentHistoryRow & { kind: "programme" });

function EnrolmentHistorySection({ student }: { student: Student }) {
    const classHistory = student.class_enrolment_history ?? [];
    const programmeHistory = student.programme_enrolment_history ?? [];

    const rows: HistoryRow[] = student.is_school_level
        ? classHistory.map((r) => ({ ...r, kind: "class" as const }))
        : programmeHistory.map((r) => ({ ...r, kind: "programme" as const }));

    return (
        <ProfileSection
            title={
                rows.length > 0
                    ? `Enrolment History (${rows.length})`
                    : "Enrolment History"
            }
        >
            {rows.length === 0 ? (
                <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                    <History className="h-4 w-4 shrink-0" aria-hidden="true" />
                    No enrolment history recorded.
                </div>
            ) : (
                <ul className="divide-y divide-border/70">
                    {rows.map((row) => (
                        <HistoryRowItem
                            key={`${row.kind}-${row.id}`}
                            row={row}
                            student={student}
                        />
                    ))}
                </ul>
            )}
        </ProfileSection>
    );
}

function HistoryRowItem({
    row,
    student,
}: {
    row: HistoryRow;
    student: Student;
}) {
    const isCurrent =
        row.kind === "class"
            ? student.class_enrolment?.id === row.id
            : student.programme_enrolment?.id === row.id;

    const title =
        row.kind === "class"
            ? (row.class_name ?? "Unknown class")
            : (row.programme_name ?? "Unknown programme");

    const subtitle =
        row.kind === "class"
            ? [row.academic_year_code, row.stream_name, row.pathway_name]
                  .filter(Boolean)
                  .join(" · ")
            : [row.academic_year_code, row.course_name]
                  .filter(Boolean)
                  .join(" · ");

    const statusLower = (row.status ?? "").toLowerCase();
    const isPositiveStatus = ["enrolled", "active", "completed"].includes(
        statusLower,
    );

    return (
        <li className="py-3.5 first:pt-0 last:pb-0">
            <div className="flex items-start gap-3">
                <span
                    className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        isCurrent
                            ? "bg-emerald-600"
                            : isPositiveStatus
                              ? "bg-sky-600"
                              : "bg-muted-foreground/50",
                    )}
                    aria-hidden="true"
                />

                <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium leading-5 text-foreground">
                                {title}
                            </p>
                            {subtitle && (
                                <p className="truncate text-xs text-muted-foreground">
                                    {subtitle}
                                </p>
                            )}
                        </div>

                        {isCurrent && (
                            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                                Current
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        {row.enrolment_date && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                                <CalendarDays
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                Enrolled {formatDate(row.enrolment_date)}
                            </span>
                        )}

                        {row.completion_date && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                                <CheckCircle2
                                    className="h-3 w-3 shrink-0"
                                    aria-hidden="true"
                                />
                                Completed {formatDate(row.completion_date)}
                            </span>
                        )}

                        {row.status && (
                            <StatusIndicator
                                value={row.status}
                                activeFallback={isPositiveStatus}
                            />
                        )}
                    </div>

                    {row.remarks && (
                        <p className="pt-1 text-xs italic leading-relaxed text-muted-foreground">
                            {row.remarks}
                        </p>
                    )}
                </div>
            </div>
        </li>
    );
}

/* -------------------------------------------------------------------------- */
/* ProfileTab                                                                 */
/* -------------------------------------------------------------------------- */

export function ProfileTab({ student }: ProfileTabProps) {
    const displayName = student.name?.trim() || "Unnamed student";
    const isActive = student.student_status === "active";
    const isAccountActive = student.status === "active";

    const classEnrolment = student.class_enrolment;
    const programmeEnrolment = student.programme_enrolment;

    const isSchoolLevel = Boolean(student.is_school_level);
    const isTertiaryLevel = Boolean(student.is_tertiary_level);

    const geo = resolveGeo(student);
    const hasGeo = Boolean(
        geo.county_id ||
        geo.county_name ||
        geo.constituency_id ||
        geo.constituency_name ||
        geo.ward_id ||
        geo.ward_name ||
        geo.location_id ||
        geo.location_name,
    );

    return (
        <div className="grid gap-5 md:grid-cols-2">
            {/* Left Column */}
            <div className="space-y-5">
                <ProfileSection title="Personal Information">
                    <DetailRow icon={UserIcon} label="Full Name">
                        <span className="font-medium text-foreground">
                            {displayName}
                        </span>
                    </DetailRow>

                    <DetailRow icon={Mail} label="Email">
                        {student.email ? (
                            <a
                                href={`mailto:${student.email}`}
                                className="break-all text-primary hover:underline"
                            >
                                {student.email}
                            </a>
                        ) : (
                            <EmptyValue />
                        )}
                    </DetailRow>

                    <DetailRow icon={Phone} label="Phone">
                        {student.phone ? (
                            <a
                                href={`tel:${student.phone}`}
                                className="font-mono text-primary hover:underline"
                            >
                                {student.phone}
                            </a>
                        ) : (
                            <EmptyValue />
                        )}
                    </DetailRow>

                    <DetailRow icon={MapPin} label="Residential Address">
                        {student.residential_address || <EmptyValue />}
                    </DetailRow>
                </ProfileSection>

                <ProfileSection title="Admission Information">
                    <DetailRow icon={Hash} label="Admission Number">
                        {student.admission_number ? (
                            <span className="font-mono font-medium text-foreground">
                                {student.admission_number}
                            </span>
                        ) : (
                            <EmptyValue />
                        )}
                    </DetailRow>

                    <DetailRow icon={CheckCircle2} label="Student Status">
                        <StatusIndicator
                            value={student.student_status}
                            activeFallback={isActive}
                        />
                    </DetailRow>

                    <DetailRow icon={ShieldCheck} label="Account Status">
                        <StatusIndicator
                            value={student.status}
                            activeFallback={isAccountActive}
                        />
                    </DetailRow>
                </ProfileSection>

                {hasGeo && (
                    <ProfileSection title="Location">
                        <DetailRow icon={MapPin} label="County">
                            {geo.county_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={Building2} label="Constituency">
                            {geo.constituency_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={Navigation} label="Ward">
                            {geo.ward_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={MapPin} label="Location">
                            {geo.location_name || <EmptyValue />}
                        </DetailRow>
                    </ProfileSection>
                )}
            </div>

            {/* Right Column */}
            <div className="space-y-5">
                {isSchoolLevel && classEnrolment && (
                    <ProfileSection title="Academic Placement">
                        <DetailRow icon={School} label="Class">
                            {classEnrolment.class_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={Layers} label="Stream">
                            {classEnrolment.stream_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={CalendarDays} label="Academic Year">
                            {classEnrolment.academic_year_code || (
                                <EmptyValue />
                            )}
                        </DetailRow>

                        <DetailRow icon={CheckCircle2} label="Enrolment Status">
                            {classEnrolment.status ? (
                                <StatusIndicator
                                    value={classEnrolment.status}
                                />
                            ) : (
                                <EmptyValue />
                            )}
                        </DetailRow>
                    </ProfileSection>
                )}

                {isTertiaryLevel && programmeEnrolment && (
                    <ProfileSection title="Programme Placement">
                        <DetailRow icon={GraduationCap} label="Programme">
                            {programmeEnrolment.programme_name || (
                                <EmptyValue />
                            )}
                        </DetailRow>

                        <DetailRow icon={BookOpen} label="Course">
                            {programmeEnrolment.course_name || <EmptyValue />}
                        </DetailRow>

                        <DetailRow icon={CalendarDays} label="Academic Year">
                            {programmeEnrolment.academic_year_code || (
                                <EmptyValue />
                            )}
                        </DetailRow>

                        <DetailRow icon={CheckCircle2} label="Enrolment Status">
                            {programmeEnrolment.status ? (
                                <StatusIndicator
                                    value={programmeEnrolment.status}
                                />
                            ) : (
                                <EmptyValue />
                            )}
                        </DetailRow>
                    </ProfileSection>
                )}

                <GuardiansSection student={student} />

                <EnrolmentHistorySection student={student} />
            </div>
        </div>
    );
}
