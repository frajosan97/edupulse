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

import { Badge } from "@/components/ui/badge";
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

/* ------------------------------------------------------------------------- */
/* Small primitives                                                           */
/* ------------------------------------------------------------------------- */

function EmptyValue() {
    return (
        <span className="text-xs italic text-muted-foreground/70">Not set</span>
    );
}

function StatusBadge({
    value,
    active,
}: {
    value: string | null;
    active: boolean;
}) {
    return (
        <Badge
            className={cn(
                "rounded-full border-none px-2.5 py-0.5 text-xs font-semibold capitalize",
                active
                    ? "bg-emerald-600 text-white hover:bg-emerald-600/90"
                    : "bg-amber-500 text-white hover:bg-amber-500/90",
            )}
        >
            <span
                className={cn(
                    "mr-1.5 inline-block h-1.5 w-1.5 rounded-full",
                    active ? "bg-emerald-200" : "bg-amber-200",
                )}
            />
            {value || "Unknown"}
        </Badge>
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

/* ------------------------------------------------------------------------- */
/* Guardians section                                                          */
/* ------------------------------------------------------------------------- */

function GuardiansSection({ student }: { student: Student }) {
    const guardians = student.guardians ?? [];

    return (
        <ProfileSection title="Guardians">
            {guardians.length === 0 ? (
                <div className="flex items-center gap-2 py-1 text-sm text-muted-foreground">
                    <Users className="h-4 w-4 shrink-0" />
                    No guardians linked to this student.
                </div>
            ) : (
                <ul className="divide-y divide-border/60">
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
        g.full_name ||
        [g.first_name, g.last_name].filter(Boolean).join(" ") ||
        "Unnamed guardian";

    const initials = [g.first_name, g.last_name]
        .filter(Boolean)
        .map((s) => s.charAt(0).toUpperCase())
        .join("")
        .slice(0, 2);

    return (
        <li className="py-3 first:pt-0 last:pb-0">
            {/* Vertically centered row */}
            <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {initials || <Users className="h-4 w-4" />}
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium leading-5">
                                {displayName}
                            </p>
                            {g.relationship && (
                                <p className="text-xs capitalize text-muted-foreground">
                                    {g.relationship}
                                </p>
                            )}
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1">
                            {g.is_primary_contact && (
                                <Badge
                                    variant="outline"
                                    className="rounded-full border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                                >
                                    Primary
                                </Badge>
                            )}
                            {g.is_emergency_contact && (
                                <Badge
                                    variant="outline"
                                    className="rounded-full border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
                                >
                                    Emergency
                                </Badge>
                            )}
                            {g.can_collect && (
                                <Badge
                                    variant="outline"
                                    className="rounded-full border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300"
                                >
                                    Can collect
                                </Badge>
                            )}
                        </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {g.phone && (
                            <a
                                href={`tel:${g.phone}`}
                                className="inline-flex items-center gap-1.5 text-emerald-600 hover:underline dark:text-emerald-400"
                            >
                                <Phone className="h-3 w-3 shrink-0" />
                                {g.phone}
                            </a>
                        )}
                        {g.alternative_phone && (
                            <span className="inline-flex items-center gap-1.5">
                                <Phone className="h-3 w-3 shrink-0" />
                                {g.alternative_phone}
                                <span className="text-muted-foreground/70">
                                    (alt)
                                </span>
                            </span>
                        )}
                        {g.email && (
                            <a
                                href={`mailto:${g.email}`}
                                className="inline-flex items-center gap-1.5 break-all text-blue-600 hover:underline dark:text-blue-400"
                            >
                                <Mail className="h-3 w-3 shrink-0" />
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
                                <MapPin className="h-3 w-3 shrink-0" />
                                {g.residential_address}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </li>
    );
}

/* ------------------------------------------------------------------------- */
/* Enrolment history section                                                  */
/* ------------------------------------------------------------------------- */

type HistoryRow =
    | (ClassEnrolmentHistoryRow & { kind: "class" })
    | (ProgrammeEnrolmentHistoryRow & { kind: "programme" });

function EnrolmentHistorySection({ student }: { student: Student }) {
    const rows: HistoryRow[] = student.is_school_level
        ? student.class_enrolment_history.map((r) => ({
              ...r,
              kind: "class" as const,
          }))
        : student.programme_enrolment_history.map((r) => ({
              ...r,
              kind: "programme" as const,
          }));

    return (
        <ProfileSection title="Enrolment History">
            {rows.length === 0 ? (
                <div className="flex items-center gap-2 py-1 text-sm text-muted-foreground">
                    <History className="h-4 w-4 shrink-0" />
                    No enrolment history recorded.
                </div>
            ) : (
                <ul className="divide-y divide-border/60">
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
        <li className="py-3 first:pt-0 last:pb-0">
            {/* Vertically centered row */}
            <div className="flex items-center gap-3">
                {/* Status dot — vertically centered */}
                <span
                    className={cn(
                        "h-2.5 w-2.5 shrink-0 rounded-full ring-2",
                        isCurrent
                            ? "bg-emerald-500 ring-emerald-200 dark:ring-emerald-900"
                            : isPositiveStatus
                              ? "bg-sky-500 ring-sky-200 dark:ring-sky-900"
                              : "bg-muted-foreground/40 ring-muted",
                    )}
                />

                <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                            <p className="truncate text-sm font-medium leading-5">
                                {title}
                            </p>
                            {subtitle && (
                                <p className="truncate text-xs text-muted-foreground">
                                    {subtitle}
                                </p>
                            )}
                        </div>

                        {isCurrent && (
                            <Badge
                                variant="outline"
                                className="shrink-0 rounded-full border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                            >
                                Current
                            </Badge>
                        )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {row.enrolment_date && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground">
                                <CalendarDays className="h-3 w-3" />
                                Enrolled {formatDate(row.enrolment_date)}
                            </span>
                        )}

                        {row.completion_date && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-muted/60 px-2 py-0.5 text-xs text-muted-foreground">
                                <CheckCircle2 className="h-3 w-3" />
                                Completed {formatDate(row.completion_date)}
                            </span>
                        )}

                        {row.status && (
                            <span
                                className={cn(
                                    "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium capitalize",
                                    isPositiveStatus
                                        ? "bg-emerald-100/70 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                        : "bg-amber-100/70 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
                                )}
                            >
                                {row.status}
                            </span>
                        )}
                    </div>

                    {row.remarks && (
                        <p className="mt-1.5 border-l-2 border-muted-foreground/20 pl-2 text-xs italic text-muted-foreground">
                            {row.remarks}
                        </p>
                    )}
                </div>
            </div>
        </li>
    );
}

/* ------------------------------------------------------------------------- */
/* ProfileTab                                                                 */
/* ------------------------------------------------------------------------- */

export function ProfileTab({ student }: ProfileTabProps) {
    const displayName = student.name?.trim() || "Unnamed student";
    const isActive = student.student_status === "active";
    const isAccountActive = student.status === "active";

    const classEnrolment = student.class_enrolment;
    const programmeEnrolment = student.programme_enrolment;

    const isSchoolLevel = student.is_school_level;
    const isTertiaryLevel = student.is_tertiary_level;

    const geo = resolveGeo(student);

    const hasGeo = Boolean(
        geo.county_id || geo.constituency_id || geo.ward_id || geo.location_id,
    );

    return (
        <div className="grid gap-5 md:grid-cols-2">
            {/* Left column */}
            <div className="space-y-5">
                <ProfileSection title="Personal Information">
                    <DetailRow icon={UserIcon} label="Full Name">
                        <span className="font-medium">{displayName}</span>
                    </DetailRow>

                    <DetailRow icon={Mail} label="Email">
                        {student.email ? (
                            <a
                                href={`mailto:${student.email}`}
                                className="break-all text-blue-600 hover:underline dark:text-blue-400"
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
                                className="text-emerald-600 hover:underline dark:text-emerald-400"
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
                        <span className="font-medium">
                            {student.admission_number || <EmptyValue />}
                        </span>
                    </DetailRow>

                    <DetailRow icon={CheckCircle2} label="Student Status">
                        <StatusBadge
                            value={student.student_status}
                            active={isActive}
                        />
                    </DetailRow>

                    <DetailRow icon={ShieldCheck} label="Account Status">
                        <StatusBadge
                            value={student.status}
                            active={isAccountActive}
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

            {/* Right column */}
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
                            <span className="capitalize">
                                {classEnrolment.status || <EmptyValue />}
                            </span>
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
                            <span className="capitalize">
                                {programmeEnrolment.status || <EmptyValue />}
                            </span>
                        </DetailRow>
                    </ProfileSection>
                )}

                <GuardiansSection student={student} />

                <EnrolmentHistorySection student={student} />
            </div>
        </div>
    );
}
