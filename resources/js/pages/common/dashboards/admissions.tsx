import { useCallback, useMemo } from "react";
import { Download, GraduationCap, UserPlus, Users } from "lucide-react";
import { router } from "@inertiajs/react";
import { toast } from "sonner";
import type { RegistrarDashboardPropsPayload } from "@/types/dashboard";
import { formatIsoDate } from "@/lib/formatters";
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

// Wayfinder routes — paths match routes/web.php
import students from "@/routes/students";

type RegistrarDashboardPageProps = RegistrarDashboardPropsPayload & {
    onNavigate?: (href: string) => void;
};

type QuickActionItem = {
    id: string;
    label: string;
    icon: typeof UserPlus;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
};

export default function RegistrarDashboard({
    stats,
    recentStudents,
    institution,
    user,
    institution_folder,
    role,
    is_school_level,
    is_tertiary_level,
    modules,
    onNavigate,
}: RegistrarDashboardPageProps) {
    // ----------------------------------------------------------------------
    // Navigation — no hook needed. onNavigate overrides; otherwise Inertia.
    // ----------------------------------------------------------------------
    const nav = useCallback(
        (href: string) => {
            if (typeof onNavigate === "function") {
                onNavigate(href);
                return;
            }
            router.visit(href, { preserveScroll: false, preserveState: false });
        },
        [onNavigate],
    );

    const hasAcademics = Boolean(modules?.academics);

    // ----------------------------------------------------------------------
    // Stat cards — memoized so downstream consumers (PDF) can depend on them
    // ----------------------------------------------------------------------
    const statCards = useMemo<StatCardData[]>(() => {
        if (!hasAcademics) return [];
        const cards: StatCardData[] = [
            {
                id: "students",
                title: "Total students",
                value: stats.students.toLocaleString(),
                icon: Users,
                description: `${stats.active_students.toLocaleString()} active`,
            },
            {
                id: "new",
                title: "New this month",
                value: stats.new_this_month.toLocaleString(),
                icon: UserPlus,
                tone: "success",
            },
        ];
        if (is_school_level) {
            cards.push({
                id: "classes",
                title: "Classes",
                value: (stats.classes ?? 0).toLocaleString(),
                icon: GraduationCap,
                description: `${stats.streams ?? 0} streams`,
            });
        }
        if (is_tertiary_level) {
            cards.push({
                id: "programmes",
                title: "Programmes",
                value: (stats.programmes ?? 0).toLocaleString(),
                icon: GraduationCap,
                description: `${stats.courses ?? 0} courses`,
            });
            cards.push({
                id: "courses",
                title: "Courses",
                value: (stats.courses ?? 0).toLocaleString(),
                icon: GraduationCap,
                description: `${stats.courses ?? 0} courses`,
            });
        }
        return cards;
    }, [
        hasAcademics,
        stats.students,
        stats.active_students,
        stats.new_this_month,
        stats.classes,
        stats.streams,
        stats.programmes,
        stats.courses,
        is_school_level,
        is_tertiary_level,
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

    const hasAnyExportData =
        statCardsForPdf.length > 0 || recentStudents.length > 0;

    // ----------------------------------------------------------------------
    // PDF export
    // ----------------------------------------------------------------------
    const exportRegistrarPdf = useCallback(async () => {
        if (!hasAnyExportData) {
            toast.info("There is no registrar data to export yet.");
            return;
        }

        const kpis: PdfKpi[] = statCardsForPdf.map((c) => ({
            title: c.title,
            value: c.value,
            sub: c.description,
        }));

        const sections: PdfSection[] = [];

        if (hasAcademics) {
            sections.push({
                type: "kv",
                title: "Academic Snapshot",
                rows: [
                    ["Total students", stats.students.toLocaleString()],
                    ["Active students", stats.active_students.toLocaleString()],
                    ["New this month", String(stats.new_this_month)],
                    ...(is_school_level
                        ? ([
                              ["Classes", String(stats.classes ?? 0)],
                              ["Streams", String(stats.streams ?? 0)],
                          ] as Array<[string, string]>)
                        : []),
                    ...(is_tertiary_level
                        ? ([
                              ["Programmes", String(stats.programmes ?? 0)],
                              ["Courses", String(stats.courses ?? 0)],
                          ] as Array<[string, string]>)
                        : []),
                ],
            });

            if (recentStudents.length > 0) {
                sections.push({
                    type: "table",
                    title: "Recent Registrations",
                    columns: [
                        { header: "Admission #", weight: 1.1 },
                        { header: "Name", weight: 2 },
                        { header: "Registered", weight: 1, align: "right" },
                    ],
                    rows: recentStudents.map((s) => [
                        s.admission_number,
                        s.name,
                        s.created_at ? formatIsoDate(s.created_at) : "—",
                    ]),
                });
            }
        } else {
            sections.push({
                type: "note",
                title: "Academics Module",
                body: "The academics module is disabled for this institution, so student metrics are unavailable.",
            });
        }

        const filename = `registrar-dashboard-${new Date()
            .toISOString()
            .slice(0, 10)}`;

        const result = await generatePdfReport({
            title: "Registrar Dashboard Report",
            subtitle: user.role_label || undefined,
            institution: {
                name: institution.name || "Institution",
            },
            generatedBy: user.name || undefined,
            filename,
            kpis,
            sections,
        });

        if (!result.ok) {
            toast.error(result.error);
        }
    }, [
        hasAnyExportData,
        hasAcademics,
        statCardsForPdf,
        stats,
        recentStudents,
        is_school_level,
        is_tertiary_level,
        institution.name,
        user.name,
        user.role_label,
    ]);

    // ----------------------------------------------------------------------
    // Quick actions — Export sits alongside Enroll + Directory
    // ----------------------------------------------------------------------
    const quickActions = useMemo<QuickActionItem[]>(
        () => [
            {
                id: "enroll",
                label: "Enroll student",
                icon: UserPlus,
                href: students.create?.().url ?? students.index().url,
            },
            {
                id: "directory",
                label: "Student directory",
                icon: Users,
                href: students.index().url,
            },
            {
                id: "export",
                label: "Export PDF",
                icon: Download,
                onClick: () => {
                    void exportRegistrarPdf();
                },
                disabled: !hasAnyExportData,
            },
        ],
        [exportRegistrarPdf, hasAnyExportData],
    );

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

    // ----------------------------------------------------------------------
    // Salutation
    // ----------------------------------------------------------------------
    const salutationSummary = (
        <>
            {hasAcademics ? (
                <>
                    {stats.active_students.toLocaleString()} active students ·{" "}
                    {stats.new_this_month} new this month
                </>
            ) : (
                "The academics module is disabled for this institution."
            )}
        </>
    );

    const salutationFooter = hasAcademics ? (
        <>
            <SalutationFooterItem>
                {is_tertiary_level
                    ? `${stats.programmes ?? 0} programmes`
                    : `${stats.classes ?? 0} classes`}
            </SalutationFooterItem>
            {stats.new_this_month > 0 && (
                <SalutationFooterItem separator>
                    {stats.new_this_month} new this month
                </SalutationFooterItem>
            )}
        </>
    ) : undefined;

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="Registrar dashboard"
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
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-stretch">
                    {quickActions.map((action) => {
                        const Icon = action.icon;
                        return (
                            <button
                                key={action.id}
                                type="button"
                                disabled={action.disabled}
                                onClick={() => handleQuickAction(action)}
                                className="flex h-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 py-3 text-xs font-medium text-card-foreground transition-colors whitespace-nowrap hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-card-foreground"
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

            {hasAcademics && (
                <section className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
                        <div className="min-w-0">
                            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                <UserPlus className="w-4 h-4 text-primary" />
                                Recent registrations
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Latest students added
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => nav(students.index().url)}
                            className="shrink-0 text-xs font-medium whitespace-nowrap text-primary hover:underline"
                        >
                            Student directory
                        </button>
                    </div>
                    {recentStudents.length === 0 ? (
                        <div className="p-10 text-center text-xs text-muted-foreground">
                            No recent registrations.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                                        <th className="py-3 px-6">
                                            Admission #
                                        </th>
                                        <th className="py-3 px-4">Name</th>
                                        <th className="py-3 px-4">
                                            Registered
                                        </th>
                                        <th className="py-3 px-6 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border text-sm">
                                    {recentStudents.map((s) => (
                                        <tr
                                            key={s.id}
                                            className="hover:bg-muted/50"
                                        >
                                            <td className="py-3 px-6 font-mono text-xs text-card-foreground whitespace-nowrap">
                                                {s.admission_number}
                                            </td>
                                            <td className="py-3 px-4 font-medium text-foreground whitespace-nowrap">
                                                {s.name}
                                            </td>
                                            <td className="py-3 px-4 font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
                                                {s.created_at
                                                    ? formatIsoDate(
                                                          s.created_at,
                                                      )
                                                    : "—"}
                                            </td>
                                            <td className="py-3 px-6 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        nav(
                                                            students.show({
                                                                student: s.id,
                                                            }).url,
                                                        )
                                                    }
                                                    className="text-xs font-medium text-primary hover:underline"
                                                >
                                                    Open
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}
        </DashboardShell>
    );
}

RegistrarDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
