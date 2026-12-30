import { useCallback, useMemo } from "react";
import { BookOpen, Download, GraduationCap, Users } from "lucide-react";
import { router } from "@inertiajs/react";
import { toast } from "sonner";
import type { HodDashboardPropsPayload } from "@/types/dashboard";
import {
    generatePdfReport,
    type PdfKpi,
    type PdfSection,
} from "@/lib/pdf-report";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import {
    SalutationCard,
    SalutationFooterItem,
} from "@/components/dashboard/salutation-card";

type HodDashboardPageProps = HodDashboardPropsPayload & {
    onNavigate?: (href: string) => void;
};

type QuickActionItem = {
    id: string;
    label: string;
    icon: typeof Users;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
    description?: string;
};

export default function HodDashboard({
    stats,
    department_id,
    institution,
    user,
    institution_folder,
    role,
    is_school_level,
    is_tertiary_level,
    modules,
    onNavigate,
}: HodDashboardPageProps) {
    const nav = useCallback(
        (href: string, opts?: { preserveState?: boolean }) => {
            if (typeof onNavigate === "function") {
                onNavigate(href);
                return;
            }
            router.visit(href, {
                preserveScroll: opts?.preserveState ?? false,
                preserveState: opts?.preserveState ?? false,
            });
        },
        [onNavigate],
    );

    const hasAcademics = Boolean(modules?.academics);
    const hasHR = Boolean(modules?.hr);

    const statCards = useMemo<StatCardData[]>(() => {
        const cards: StatCardData[] = [];
        if (hasHR) {
            cards.push({
                id: "teachers",
                title: "Teaching staff",
                value: stats.teachers,
                icon: Users,
            });
        }
        if (hasAcademics && is_school_level) {
            cards.push({
                id: "subjects",
                title: "Subjects",
                value: stats.subjects ?? 0,
                icon: BookOpen,
            });
            cards.push({
                id: "classes",
                title: "Classes",
                value: stats.classes ?? 0,
                icon: GraduationCap,
            });
        }
        if (hasAcademics && is_tertiary_level) {
            cards.push({
                id: "units",
                title: "Units",
                value: stats.units ?? 0,
                icon: BookOpen,
            });
            cards.push({
                id: "programmes",
                title: "Programmes",
                value: stats.programmes ?? 0,
                icon: GraduationCap,
            });
        }
        return cards;
    }, [
        hasHR,
        hasAcademics,
        is_school_level,
        is_tertiary_level,
        stats.teachers,
        stats.subjects,
        stats.classes,
        stats.units,
        stats.programmes,
    ]);

    const statCardsForPdf = useMemo(
        () =>
            statCards.map((c) => ({
                title: String(c.title ?? ""),
                value: String(c.value ?? ""),
                description:
                    typeof c.description === "string" ? c.description : "",
            })),
        [statCards],
    );

    const hasAnyExportData = statCardsForPdf.length > 0;

    const exportHodPdf = useCallback(async () => {
        if (!hasAnyExportData) {
            toast.info("There is no department data to export yet.");
            return;
        }

        const kpis: PdfKpi[] = statCardsForPdf.map((c) => ({
            title: c.title,
            value: c.value,
            sub: c.description,
        }));

        const sections: PdfSection[] = [];

        if (hasHR) {
            sections.push({
                type: "kv",
                title: "HR Snapshot",
                rows: [["Teaching staff", String(stats.teachers)]],
            });
        }
        if (hasAcademics && is_school_level) {
            sections.push({
                type: "kv",
                title: "Academic Snapshot",
                rows: [
                    ["Subjects", String(stats.subjects ?? 0)],
                    ["Classes", String(stats.classes ?? 0)],
                ],
            });
        }
        if (hasAcademics && is_tertiary_level) {
            sections.push({
                type: "kv",
                title: "Academic Snapshot",
                rows: [
                    ["Units", String(stats.units ?? 0)],
                    ["Programmes", String(stats.programmes ?? 0)],
                ],
            });
        }

        const filename = `hod-dashboard-${new Date()
            .toISOString()
            .slice(0, 10)}`;

        const result = await generatePdfReport({
            title: "Head of Department Report",
            subtitle: user.role_label || undefined,
            institution: { name: institution.name || "Institution" },
            generatedBy: user.name || undefined,
            filename,
            kpis,
            sections,
        });

        if (!result.ok) toast.error(result.error);
    }, [
        hasAnyExportData,
        hasHR,
        hasAcademics,
        is_school_level,
        is_tertiary_level,
        statCardsForPdf,
        stats.teachers,
        stats.subjects,
        stats.classes,
        stats.units,
        stats.programmes,
        institution.name,
        user.name,
        user.role_label,
    ]);

    const quickActions = useMemo<QuickActionItem[]>(() => {
        const items: QuickActionItem[] = [
            {
                id: "allocations",
                label: is_tertiary_level
                    ? "Unit allocations"
                    : "Subject allocations",
                icon: GraduationCap,
                href: "/academics/assignments",
                description: `Assign teaching staff to ${is_tertiary_level ? "units" : "subjects"}`,
            },
            {
                id: "exams",
                label: "Exams & results",
                icon: BookOpen,
                href: "/exams",
                description: "Review scheduled exams and published marks",
            },
            {
                id: "export",
                label: "Export PDF",
                icon: Download,
                onClick: () => {
                    void exportHodPdf();
                },
                disabled: !hasAnyExportData,
            },
        ];
        return items.filter((a) => (a.id === "exams" ? hasAcademics : true));
    }, [hasAcademics, is_tertiary_level, exportHodPdf, hasAnyExportData]);

    const handleQuickAction = useCallback(
        (action: QuickActionItem) => {
            if (action.disabled) return;
            if (typeof action.onClick === "function") {
                action.onClick();
                return;
            }
            if (action.href) nav(action.href);
        },
        [nav],
    );

    const salutationSummary = (
        <>
            {hasHR && `${stats.teachers} teaching staff`}
            {hasAcademics && is_school_level && (
                <>
                    {hasHR ? " · " : ""}
                    {stats.subjects ?? 0} subjects across {stats.classes ?? 0}{" "}
                    classes
                </>
            )}
            {hasAcademics && is_tertiary_level && (
                <>
                    {hasHR ? " · " : ""}
                    {stats.units ?? 0} units across {stats.programmes ?? 0}{" "}
                    programmes
                </>
            )}
            {!hasHR &&
                !hasAcademics &&
                "No modules active for your department yet."}
        </>
    );

    const salutationFooter = (
        <>
            {department_id != null && (
                <SalutationFooterItem>
                    Department #{department_id}
                </SalutationFooterItem>
            )}
            {hasHR && (
                <SalutationFooterItem separator={department_id != null}>
                    {stats.teachers} staff
                </SalutationFooterItem>
            )}
        </>
    );

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="Head of Department"
            subtitle={user.role_label}
        >
            <section className="space-y-4">
                <SalutationCard
                    userName={user.name}
                    institutionName={institution.name}
                    bannerUrl={institution.banner_url}
                    meta={[user.role_label]}
                    summary={salutationSummary}
                    footer={salutationFooter}
                />
                <div
                    className={`grid gap-3 items-stretch ${
                        quickActions.length >= 3
                            ? "grid-cols-1 sm:grid-cols-3"
                            : "grid-cols-2"
                    }`}
                >
                    {quickActions.map((action) => {
                        const Icon = action.icon;
                        return (
                            <button
                                key={action.id}
                                type="button"
                                disabled={action.disabled}
                                onClick={() => handleQuickAction(action)}
                                className="flex h-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 py-3 text-xs font-medium text-foreground transition-colors whitespace-nowrap hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-foreground"
                            >
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{action.label}</span>
                            </button>
                        );
                    })}
                </div>
            </section>

            {statCards.length > 0 && (
                <StatsCards data={statCards} cols={4} staggerDelay={0.06} />
            )}
        </DashboardShell>
    );
}

HodDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
