import { Head, Link, router, usePage } from "@inertiajs/react";
import { AnimatePresence, motion } from "framer-motion";
import {
    Calendar,
    CheckCircle2,
    Info,
    Loader2,
    Mail,
    Pencil,
    Phone,
    School,
    ShieldCheck,
    Trash2,
    User as UserIcon,
    UserCog,
    XCircle,
    GraduationCap,
    ClipboardCheck,
    Wallet,
    Banknote,
    Receipt,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-cards";
import { ProfileTab } from "@/components/partials/student/tabs/profile-tab";

import { Badge } from "@/components/ui/badge";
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

const easeOut = [0.16, 1, 0.3, 1] as const;

type ShowTab = "profile" | "activity" | "assessments" | "fees";

interface Props {
    student: Student;
    can?: {
        update: boolean;
        delete: boolean;
    };
}

export default function StudentShow({
    student,
    can = { update: false, delete: false },
}: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error";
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
    const isActive = student.student_status === "active";

    useEffect(() => {
        const message = flash?.toast;

        if (message?.message) {
            if (message.type === "error") {
                toast.error(message.message);
            } else {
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

    const statCards = useMemo<StatCardData[]>(() => {
        const cards: StatCardData[] = [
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
        ];

        if (student.is_school_level) {
            cards.push({
                id: "class",
                label: "Class",
                value: student.class_enrolment?.class_name || "Not enrolled",
                hint: student.class_enrolment?.stream_name
                    ? `Stream: ${student.class_enrolment.stream_name}`
                    : "No stream assigned",
                icon: School,
            });
        }

        if (student.is_tertiary_level) {
            cards.push({
                id: "programme",
                label: "Programme",
                value:
                    student.programme_enrolment?.programme_name ||
                    "Not enrolled",
                hint:
                    student.programme_enrolment?.course_name ||
                    "No course selected",
                icon: UserCog,
            });
        }

        cards.push(
            {
                id: "performance",
                label: "Overall performance",
                value: "0%",
                hint: "Average academic performance",
                icon: GraduationCap,
            },
            {
                id: "fees",
                label: "Total fees",
                value: "KES 0",
                hint: "Total fees charged",
                icon: Wallet,
            },
            {
                id: "arrears",
                label: "Fee arrears",
                value: "KES 0",
                hint: "Outstanding balance requiring payment",
                icon: Banknote,
            },
            {
                id: "status",
                label: "Student status",
                value: (
                    <span
                        className={cn(
                            "inline-flex items-center gap-1.5 capitalize",
                            isActive ? "text-emerald-600" : "text-amber-600",
                        )}
                    >
                        {isActive ? (
                            <CheckCircle2 className="h-4 w-4" />
                        ) : (
                            <XCircle className="h-4 w-4" />
                        )}
                        {student.student_status || "Unknown"}
                    </span>
                ),
                hint: "Current enrolment status",
                icon: ShieldCheck,
            },
        );

        return cards;
    }, [student, isActive]);

    const tabs = useMemo(
        () => [
            {
                id: "profile" as const,
                label: "Profile",
                icon: UserIcon,
            },
            {
                id: "assessments" as const,
                label: "Assessments",
                icon: ClipboardCheck,
            },
            {
                id: "fees" as const,
                label: "Fees",
                icon: Receipt,
            },
            {
                id: "activity" as const,
                label: "Activity",
                icon: Info,
            },
        ],
        [],
    );

    return (
        <>
            <Head title={displayName} />

            <div className="mx-auto w-full max-w-6xl space-y-4 p-4 md:p-6">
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
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                            {student.admission_number && (
                                <span>
                                    Admission:{" "}
                                    <span className="font-medium text-foreground">
                                        {student.admission_number}
                                    </span>
                                </span>
                            )}

                            {student.email && (
                                <span className="inline-flex items-center gap-1">
                                    <Mail className="h-3 w-3" />
                                    {student.email}
                                </span>
                            )}

                            {student.phone && (
                                <span className="inline-flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    {student.phone}
                                </span>
                            )}
                        </div>
                    }
                    statuses={
                        <>
                            <Badge
                                className={cn(
                                    "rounded-full border-none px-3 py-1 font-semibold capitalize text-white",
                                    isActive
                                        ? "bg-[#16a34a] hover:bg-[#16a34a]/90"
                                        : "bg-[#eab308] hover:bg-[#eab308]/90",
                                )}
                            >
                                {isActive ? (
                                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                ) : (
                                    <XCircle className="mr-1.5 h-3.5 w-3.5" />
                                )}
                                {student.student_status || "Unknown"}
                            </Badge>

                            <Badge
                                variant="outline"
                                className="rounded-full border-slate-200 bg-white px-3 py-1 font-semibold text-slate-700 shadow-sm"
                            >
                                <Calendar className="mr-1.5 h-3.5 w-3.5 text-slate-500" />
                                Joined {formatDate(student.created_at)}
                            </Badge>
                        </>
                    }
                    backHref={studentsIndex().url}
                    onRefresh={handleRefresh}
                    isRefreshing={refreshing}
                    actions={
                        <>
                            {can.update && (
                                <Button
                                    asChild
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground"
                                >
                                    <Link
                                        href={studentsEdit(student.id).url}
                                        aria-label={`Edit ${displayName}`}
                                    >
                                        <Pencil className="h-4 w-4" />
                                    </Link>
                                </Button>
                            )}

                            {can.delete && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setDeleteOpen(true)}
                                    disabled={deleting}
                                    aria-label={`Delete ${displayName}`}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </>
                    }
                />

                <StatsCards data={statCards} cols={statCards.length} />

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
                    {/* Tabs */}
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

                                    {active && (
                                        <motion.div
                                            layoutId="student-show-tab-underline"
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

                    {/* Tab content */}
                    <div className="p-4 md:p-5">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={tab}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{
                                    duration: 0.15,
                                    ease: easeOut,
                                }}
                            >
                                {tab === "profile" && (
                                    <ProfileTab student={student} />
                                )}

                                {tab === "activity" && (
                                    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                                        <Info className="h-8 w-8 text-muted-foreground/50" />
                                        <p className="text-sm font-medium">
                                            No recent activity
                                        </p>
                                        <p className="max-w-sm text-xs text-muted-foreground">
                                            Student activity will appear here
                                            once activity tracking is connected.
                                        </p>
                                    </div>
                                )}

                                {tab === "assessments" && (
                                    <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                                        <div className="rounded-full bg-muted p-4">
                                            <ClipboardCheck className="h-7 w-7 text-muted-foreground" />
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-sm font-semibold">
                                                No assessment records
                                            </p>
                                            <p className="mx-auto max-w-sm text-xs text-muted-foreground">
                                                Assessment results, grades and
                                                academic performance will appear
                                                here once assessment records are
                                                available.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {tab === "fees" && (
                                    <div className="space-y-4">
                                        <div className="grid gap-3 sm:grid-cols-3">
                                            {[
                                                {
                                                    label: "Total fees",
                                                    value: "KES 0",
                                                    description:
                                                        "Total fees charged",
                                                    icon: Wallet,
                                                },
                                                {
                                                    label: "Amount paid",
                                                    value: "KES 0",
                                                    description:
                                                        "Total payments received",
                                                    icon: Banknote,
                                                },
                                                {
                                                    label: "Outstanding arrears",
                                                    value: "KES 0",
                                                    description:
                                                        "Unpaid balance requiring payment",
                                                    icon: Receipt,
                                                },
                                            ].map((item) => {
                                                const Icon = item.icon;

                                                return (
                                                    <div
                                                        key={item.label}
                                                        className="rounded-lg border bg-background p-4"
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <p className="text-xs font-medium text-muted-foreground">
                                                                {item.label}
                                                            </p>
                                                            <Icon className="h-4 w-4 text-muted-foreground" />
                                                        </div>
                                                        <p className="mt-2 text-xl font-semibold tracking-tight">
                                                            {item.value}
                                                        </p>
                                                        <p className="mt-1 text-xs text-muted-foreground">
                                                            {item.description}
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <div className="flex flex-col items-center justify-center gap-2 border-t py-10 text-center">
                                            <Info className="h-7 w-7 text-muted-foreground/50" />
                                            <p className="text-sm font-medium">
                                                No fee transactions
                                            </p>
                                            <p className="max-w-sm text-xs text-muted-foreground">
                                                Fee invoices, payments and
                                                outstanding balances will appear
                                                here once financial records are
                                                available.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </motion.div>

                {/* Information */}
                <div className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />

                    <span>
                        Student identity and account information is managed
                        through the user account. Student-specific information,
                        admission details and enrolments are maintained in the
                        student profile.
                    </span>
                </div>
            </div>

            {/* Delete confirmation */}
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
                                    Removing…
                                </>
                            ) : (
                                "Remove"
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
        {
            title: "Students",
            href: studentsIndex().url,
        },
        {
            title: props.student?.name ?? "Student",
            href: props.student?.id
                ? `/students/${props.student.id}`
                : studentsIndex().url,
        },
    ],
});
