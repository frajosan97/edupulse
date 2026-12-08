// resources/js/pages/tenant/staff/show.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { AnimatePresence, motion } from "framer-motion";
import {
    BadgeCheck,
    Bell,
    BookOpen,
    Calendar,
    CalendarCheck,
    CheckCircle2,
    CreditCard,
    Info,
    Layers,
    Loader2,
    Mail,
    Pencil,
    Phone,
    Receipt,
    RotateCcw,
    ShieldCheck,
    Trash2,
    User as UserIcon,
    UserCog,
    Users,
    Wallet,
    XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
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

import { StatsCards, type StatCardData } from "@/components/stats-cards";

import { ProfileTab } from "@/components/partials/staff/tabs/profile-tab";
// Uncomment as you implement each tab partial + counter:
// import { ClassesTab } from "@/components/partials/staff/tabs/classes-tab";
// import { SubjectsTab } from "@/components/partials/staff/tabs/subjects-tab";
// import { InvoicesTab } from "@/components/partials/staff/tabs/invoices-tab";
// import { PaymentsTab } from "@/components/partials/staff/tabs/payments-tab";
// import { ExpensesTab } from "@/components/partials/staff/tabs/expenses-tab";
// import { AttendanceTab } from "@/components/partials/staff/tabs/attendance-tab";
// import { NotificationsTab } from "@/components/partials/staff/tabs/notifications-tab";

import { cn, formatDate, formatNumber } from "@/lib/utils";

import {
    destroy as staffDestroy,
    edit as staffEdit,
    index as staffIndex,
} from "@/routes/staff";

import type { Staff } from "@/types/staff";

const easeOut = [0.16, 1, 0.3, 1] as const;

type ShowTab = "profile" | "activity";

interface Props {
    staff: Staff;
}

export default function StaffShow({ staff }: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: { type?: "success" | "error"; message?: string } | null;
            success?: string | null;
            error?: string | null;
        } | null;
    }>().props;

    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [tab, setTab] = useState<ShowTab>("profile");

    /* ---------------------------------------------------------------------- */
    /* Flash                                                                  */
    /* ---------------------------------------------------------------------- */

    useEffect(() => {
        const t = flash?.toast;
        if (t?.message) {
            if (t.type === "error") toast.error(t.message);
            else toast.success(t.message);
            return;
        }
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.toast, flash?.success, flash?.error]);

    /* ---------------------------------------------------------------------- */
    /* Derived                                                                */
    /* ---------------------------------------------------------------------- */

    const isActive = staff.status === "active";
    const statusLabel =
        staff.status_label ?? (isActive ? "Active" : "Inactive");
    const roleLabel = staff.primary_role_label ?? "No role";
    const roleSlug = staff.primary_role_slug ?? staff.role_slugs?.[0] ?? null;

    const isAdmin = roleSlug === "admin";
    const isTeacher = roleSlug === "teacher";
    const isFinance = roleSlug === "finance";

    const showTeaching = isTeacher || isAdmin;
    const showFinance = isFinance || isAdmin;

    /* ---------------------------------------------------------------------- */
    /* Delete                                                                 */
    /* ---------------------------------------------------------------------- */

    const confirmDelete = useCallback(() => {
        if (deleting) return;
        setDeleting(true);
        router.delete(staffDestroy(staff.id).url, {
            preserveScroll: true,
            onError: () => toast.error("Failed to delete staff member."),
            onFinish: () => setDeleting(false),
        });
    }, [deleting, staff.id]);

    /* ---------------------------------------------------------------------- */
    /* Refresh                                                                */
    /* ---------------------------------------------------------------------- */

    const handleRefresh = useCallback(() => {
        if (refreshing) return;
        setRefreshing(true);
        router.reload({
            onSuccess: () => toast.success("Staff profile refreshed."),
            onError: () => toast.error("Failed to refresh staff profile."),
            onFinish: () => setRefreshing(false),
        });
    }, [refreshing]);

    /* ---------------------------------------------------------------------- */
    /* Stat cards                                                             */
    /* ---------------------------------------------------------------------- */

    const statCards = useMemo<StatCardData[]>(() => {
        const cards: StatCardData[] = [];

        if (showTeaching) {
            cards.push({
                id: "teaching",
                label: "Teaching",
                value: isTeacher ? "Teacher" : "Admin",
                hint: "Instructional role",
                icon: BookOpen,
                accent: true,
            });
        }

        if (showFinance) {
            cards.push({
                id: "finance",
                label: "Finance",
                value: isFinance ? "Finance" : "Admin",
                hint: "Handles billing & payments",
                icon: Wallet,
                accent: !showTeaching,
            });
        }

        cards.push({
            id: "status",
            label: "Status",
            value: (
                <span
                    className={cn(
                        "inline-flex items-center gap-1.5",
                        isActive ? "text-emerald-600" : "text-amber-600",
                    )}
                >
                    {isActive ? (
                        <CheckCircle2 className="h-4 w-4" />
                    ) : (
                        <XCircle className="h-4 w-4" />
                    )}
                    {statusLabel}
                </span>
            ),
            hint: staff.can_login ? "Can sign in" : "Login disabled",
            icon: UserCog,
        });

        cards.push({
            id: "password",
            label: "Password",
            value: staff.password_changed ? "Changed" : "Temporary",
            hint: staff.password_changed
                ? "User set their own password"
                : "Generated invite still active",
            icon: ShieldCheck,
        });

        return cards;
    }, [
        showTeaching,
        showFinance,
        isTeacher,
        isFinance,
        staff.can_login,
        staff.password_changed,
        isActive,
        statusLabel,
    ]);

    /* ---------------------------------------------------------------------- */
    /* Tabs                                                                   */
    /* ---------------------------------------------------------------------- */

    const tabs = useMemo<
        {
            id: ShowTab;
            label: string;
            icon: React.ComponentType<{ className?: string }>;
        }[]
    >(
        () => [
            { id: "profile", label: "Profile", icon: UserIcon },
            { id: "activity", label: "Activity", icon: Bell },
        ],
        [],
    );

    useEffect(() => {
        if (!tabs.some((t) => t.id === tab)) setTab("profile");
    }, [tabs, tab]);

    /* ---------------------------------------------------------------------- */
    /* Render                                                                 */
    /* ---------------------------------------------------------------------- */

    return (
        <>
            <Head title={staff.name} />

            <div className="w-full space-y-4 p-4 md:p-6">
                <PageHeader
                    title={staff.name}
                    icon={
                        <UserAvatar
                            name={staff.name}
                            src={staff.avatar_url}
                            size="lg"
                        />
                    }
                    meta={
                        <>
                            <span>
                                Role:{" "}
                                <span className="font-medium text-foreground">
                                    {roleLabel}
                                </span>
                            </span>
                            {staff.email && (
                                <>
                                    <span className="mx-2">•</span>
                                    <span className="inline-flex items-center gap-1">
                                        <Mail className="h-3 w-3" />
                                        {staff.email}
                                    </span>
                                </>
                            )}
                            {staff.phone && (
                                <>
                                    <span className="mx-2">•</span>
                                    <span className="inline-flex items-center gap-1">
                                        <Phone className="h-3 w-3" />
                                        {staff.phone}
                                    </span>
                                </>
                            )}
                        </>
                    }
                    statuses={
                        <>
                            <Badge
                                className={cn(
                                    "rounded-full border-none px-3 py-1 font-semibold text-white",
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
                                {statusLabel}
                            </Badge>
                            {roleLabel !== "No role" && (
                                <Badge
                                    variant="secondary"
                                    className="gap-1 rounded-full px-3 py-1 font-medium"
                                >
                                    <ShieldCheck className="h-3 w-3" />
                                    {roleLabel}
                                </Badge>
                            )}
                            <Badge
                                variant="outline"
                                className="rounded-full border-slate-200 bg-white px-3 py-1 font-semibold text-slate-700 shadow-sm"
                            >
                                <Calendar className="mr-1.5 h-3.5 w-3.5 text-slate-500" />
                                Joined {formatDate(staff.created_at)}
                            </Badge>
                        </>
                    }
                    backHref={staffIndex().url}
                    onRefresh={handleRefresh}
                    isRefreshing={refreshing}
                    actions={
                        <>
                            <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground"
                            >
                                <Link
                                    href={staffEdit(staff.id).url}
                                    aria-label={`Edit ${staff.name}`}
                                >
                                    <Pencil className="h-4 w-4" />
                                </Link>
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                onClick={() => setDeleteOpen(true)}
                                disabled={deleting}
                                aria-label={`Delete ${staff.name}`}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </>
                    }
                />

                <StatsCards data={statCards} cols={statCards.length} />

                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.2, ease: easeOut }}
                    className="rounded-xl border bg-card shadow-sm"
                >
                    <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b px-3">
                        {tabs.map((t) => {
                            const Icon = t.icon;
                            const active = tab === t.id;
                            return (
                                <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setTab(t.id)}
                                    className={cn(
                                        "relative flex items-center gap-1.5 whitespace-nowrap px-3 py-3 text-sm font-medium transition-colors",
                                        active
                                            ? "text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    {t.label}
                                    {active && (
                                        <motion.div
                                            layoutId="staff-show-tab-underline"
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
                                {tab === "profile" && (
                                    <ProfileTab
                                        staff={staff}
                                        teacher={null}
                                        isActive={isActive}
                                        statusLabel={statusLabel}
                                        showTeaching={showTeaching}
                                        showFinance={showFinance}
                                    />
                                )}

                                {tab === "activity" && (
                                    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
                                        <Bell className="h-8 w-8 text-muted-foreground/50" />
                                        <p className="text-sm font-medium">
                                            No recent activity
                                        </p>
                                        <p className="max-w-sm text-xs text-muted-foreground">
                                            Activity logs are not yet wired up
                                            for staff profiles. They&apos;ll
                                            appear here once enabled.
                                        </p>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </motion.div>

                <div className="flex items-start gap-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>
                        Staff records are part of your school directory. Use the
                        tabs above to review profile and activity. Detailed
                        records live in the corresponding modules (classes,
                        subjects, finance, attendance).
                    </span>
                </div>
            </div>

            <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Remove staff member?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            This will soft-delete <strong>{staff.name}</strong>.
                            Their account will be signed out and unable to log
                            in until restored. Linked records remain available.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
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

StaffShow.layout = (props: Props) => ({
    breadcrumbs: [
        { title: "Staff", href: staffIndex().url },
        {
            title: props.staff?.name ?? "Staff",
            href: props.staff?.id
                ? `/staff/${props.staff.id}`
                : staffIndex().url,
        },
    ],
});
