// resources/js/Pages/tenant/students/show.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import {
    Calendar,
    ClipboardCheck,
    GraduationCap,
    Info,
    Loader2,
    Mail,
    Pencil,
    Phone,
    Receipt,
    School,
    Trash2,
    User as UserIcon,
    UserCog,
    Wallet,
    type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import { ProfileTab } from "@/components/partials/student/tabs/profile-tab";
import { SubjectsTab } from "@/components/partials/student/tabs/subjects-tab";
import { UnitsTab } from "@/components/partials/student/tabs/units-tab";
import { ExamsTab } from "@/components/partials/student/tabs/exams-tab";
import { FeesTab } from "@/components/partials/student/tabs/fees-tab";

import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/user-avatar";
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

import { cn, formatDate } from "@/lib/utils";

import {
    destroy as studentsDestroy,
    edit as studentsEdit,
    index as studentsIndex,
} from "@/routes/students";

import type { Student } from "@/types/student";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type ShowTab = "profile" | "subjects" | "units" | "exams" | "fees";

interface StudentSummary {
    average_score?: number | string | null;
    total_fees?: number | string | null;
    fee_arrears?: number | string | null;
    currency?: string | null;
}

interface Props {
    student: Student;
    summary?: StudentSummary | null;
    can?: {
        update: boolean;
        delete: boolean;
    };
}

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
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
    graduated: {
        label: "Graduated",
        dot: "bg-sky-600",
        text: "text-sky-700 dark:text-sky-400",
    },
    withdrawn: {
        label: "Withdrawn",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    },
};

function toOptionalNumber(
    value: number | string | null | undefined,
): number | null {
    if (value === null || value === undefined || value === "") return null;
    const n = typeof value === "string" ? Number(value) : value;
    return Number.isFinite(n) ? n : null;
}

function formatMoney(value: number, currency?: string | null): string {
    const formatted = value.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
    return currency?.trim() ? `${currency.trim()} ${formatted}` : formatted;
}

function StatusIndicator({ status }: { status: string | null | undefined }) {
    const key = String(status ?? "")
        .trim()
        .toLowerCase();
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

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function StudentShow({
    student,
    summary = null,
    can = { update: false, delete: false },
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
            success?: string | null;
            error?: string | null;
        } | null;
    }>().props;

    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [tab, setTab] = useState<ShowTab>("profile");

    const displayName = student.name?.trim() || "Unnamed student";
    const isSchool = Boolean(student.is_school_level);
    const isTertiary = Boolean(student.is_tertiary_level);

    useEffect(() => {
        const message = flash?.toast;

        if (message?.message) {
            switch (message.type) {
                case "error":
                    toast.error(message.message);
                    break;
                case "warning":
                    toast.warning(message.message);
                    break;
                case "info":
                    toast.info(message.message);
                    break;
                default:
                    toast.success(message.message);
            }
            return;
        }

        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.toast, flash?.success, flash?.error]);

    const confirmDelete = useCallback(() => {
        if (deleting) return;

        setDeleting(true);

        router.delete(studentsDestroy(student.id).url, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(`${displayName} was removed.`);
                setDeleteOpen(false);
            },
            onError: () => {
                toast.error("Failed to delete student.");
            },
            onFinish: () => {
                setDeleting(false);
            },
        });
    }, [deleting, student.id, displayName]);

    const handleRefresh = useCallback(() => {
        if (refreshing) return;

        setRefreshing(true);

        router.reload({
            onError: () => {
                toast.error("Failed to refresh student profile.");
            },
            onFinish: () => {
                setRefreshing(false);
            },
        });
    }, [refreshing]);

    /* ---------- Tabs (dynamic by institution level) ---------- */

    const tabs = useMemo<
        { id: ShowTab; label: string; icon: LucideIcon }[]
    >(() => {
        const base: { id: ShowTab; label: string; icon: LucideIcon }[] = [
            { id: "profile", label: "Profile", icon: UserIcon },
        ];

        if (isSchool) {
            base.push({
                id: "subjects",
                label: "Subjects",
                icon: GraduationCap,
            });
        }

        if (isTertiary) {
            base.push({
                id: "units",
                label: "Units",
                icon: UserCog,
            });
        }

        base.push(
            { id: "exams", label: "Exams", icon: ClipboardCheck },
            { id: "fees", label: "Fees", icon: Receipt },
        );

        return base;
    }, [isSchool, isTertiary]);

    const activeTab: ShowTab = tabs.some((item) => item.id === tab)
        ? tab
        : "profile";

    /* ---------- KPI Cards (4-column aligned, no fake zeros) ---------- */

    const statCards = useMemo<StatCardData[]>(() => {
        const avgScore = toOptionalNumber(summary?.average_score);
        const arrears = toOptionalNumber(summary?.fee_arrears);
        const totalFees = toOptionalNumber(summary?.total_fees);
        const currency = summary?.currency ?? null;

        const enrolmentCard: StatCardData = isSchool
            ? {
                  id: "class",
                  label: "Class",
                  value: student.class_enrolment?.class_name || "Not enrolled",
                  hint: student.class_enrolment?.stream_name
                      ? `Stream: ${student.class_enrolment.stream_name}`
                      : "No stream assigned",
                  icon: School,
              }
            : isTertiary
              ? {
                    id: "programme",
                    label: "Programme",
                    value:
                        student.programme_enrolment?.programme_name ||
                        "Not enrolled",
                    hint:
                        student.programme_enrolment?.course_name ||
                        "No course selected",
                    icon: UserCog,
                }
              : {
                    id: "status",
                    label: "Enrolment status",
                    value: student.student_status
                        ? student.student_status
                              .replace(/[_-]+/g, " ")
                              .replace(/\b\w/g, (c) => c.toUpperCase())
                        : "—",
                    hint: student.created_at
                        ? `Joined ${formatDate(student.created_at)}`
                        : "Date not set",
                    icon: School,
                };

        return [
            {
                id: "admission",
                label: "Admission number",
                value: student.admission_number || "—",
                hint: student.admission_date
                    ? `Admitted ${formatDate(student.admission_date)}`
                    : "Admission date not set",
                icon: UserIcon,
                accent: true,
            },
            enrolmentCard,
            {
                id: "performance",
                label: "Overall performance",
                value: avgScore !== null ? `${Math.round(avgScore)}%` : "—",
                hint:
                    avgScore !== null
                        ? "Average exam score"
                        : "View details in Exams tab",
                icon: GraduationCap,
            },
            {
                id: "arrears",
                label: "Fee balance",
                value: arrears !== null ? formatMoney(arrears, currency) : "—",
                hint:
                    totalFees !== null
                        ? `Total charged: ${formatMoney(totalFees, currency)}`
                        : "View billing in Fees tab",
                icon: Wallet,
            },
        ];
    }, [student, summary, isSchool, isTertiary]);

    return (
        <>
            <Head title={displayName} />

            <div className="mx-auto w-full max-w-6xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={displayName}
                    icon={
                        <UserAvatar
                            name={displayName}
                            src={student.avatar_url}
                            size="lg"
                        />
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            {student.admission_number && (
                                <span>
                                    Admission:{" "}
                                    <span className="font-mono font-medium text-foreground">
                                        {student.admission_number}
                                    </span>
                                </span>
                            )}

                            {student.email && (
                                <span className="inline-flex items-center gap-1.5">
                                    <Mail className="h-3 w-3 shrink-0" />
                                    {student.email}
                                </span>
                            )}

                            {student.phone && (
                                <span className="inline-flex items-center gap-1.5">
                                    <Phone className="h-3 w-3 shrink-0" />
                                    {student.phone}
                                </span>
                            )}
                        </div>
                    }
                    statuses={
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <StatusIndicator status={student.student_status} />
                            <span className="text-border" aria-hidden="true">
                                |
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5 shrink-0" />
                                Joined {formatDate(student.created_at)}
                            </span>
                        </div>
                    }
                    backHref={studentsIndex().url}
                    onRefresh={handleRefresh}
                    isRefreshing={refreshing}
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            {can.update && (
                                <Button asChild variant="outline" size="sm">
                                    <Link
                                        href={studentsEdit(student.id).url}
                                        aria-label={`Edit ${displayName}`}
                                    >
                                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                        Edit
                                    </Link>
                                </Button>
                            )}

                            {can.delete && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setDeleteOpen(true)}
                                    disabled={deleting}
                                    aria-label={`Remove ${displayName}`}
                                >
                                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                                    Remove
                                </Button>
                            )}
                        </div>
                    }
                />

                {/* Row 1: 4 Aligned KPI Cards */}
                <StatsCards data={statCards} cols={4} />

                {/* Row 2: Accessible Tab Bar + Content Panels */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 overflow-x-auto rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Student profile sections"
                    >
                        {tabs.map((item) => {
                            const Icon = item.icon;
                            const active = activeTab === item.id;

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="tab"
                                    id={`student-tab-${item.id}`}
                                    aria-selected={active}
                                    aria-controls={`student-panel-${item.id}`}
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
                                </button>
                            );
                        })}
                    </div>

                    <div
                        id={`student-panel-${activeTab}`}
                        role="tabpanel"
                        aria-labelledby={`student-tab-${activeTab}`}
                        className="rounded-xl border border-border bg-card p-4 md:p-5"
                    >
                        {activeTab === "profile" && (
                            <ProfileTab student={student} />
                        )}
                        {activeTab === "subjects" && isSchool && (
                            <SubjectsTab student={student} />
                        )}
                        {activeTab === "units" && isTertiary && (
                            <UnitsTab student={student} />
                        )}
                        {activeTab === "exams" && (
                            <ExamsTab student={student} />
                        )}
                        {activeTab === "fees" && <FeesTab student={student} />}
                    </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/30 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                    <Info
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        aria-hidden="true"
                    />
                    <span>
                        Student identity and login access are managed through
                        the linked user account. Admission details, academic
                        enrolments, and records are maintained in this student
                        profile.
                    </span>
                </div>
            </div>

            <AlertDialog
                open={deleteOpen}
                onOpenChange={(open) => {
                    if (!deleting) setDeleteOpen(open);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove student?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will remove <strong>{displayName}</strong>.
                            Their account will be signed out. The student
                            profile and linked records will be soft-deleted and
                            can be restored later.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Keep Student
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
                                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                    Removing…
                                </>
                            ) : (
                                "Remove Student"
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

StudentShow.layout = (props: Props) => ({
    breadcrumbs: [
        { title: "Students", href: studentsIndex().url },
        {
            title: props.student?.name ?? "Student",
            href: props.student?.id
                ? `/students/${props.student.id}`
                : studentsIndex().url,
        },
    ],
});
