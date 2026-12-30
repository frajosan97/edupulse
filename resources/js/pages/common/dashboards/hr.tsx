import { useCallback, useMemo } from "react";
import { CheckCircle2, Download, UserCog, Users } from "lucide-react";
import { router } from "@inertiajs/react";
import { toast } from "sonner";
import type { ModuleScopedPropsPayload } from "@/types/dashboard";
import {
    generatePdfReport,
    type PdfKpi,
    type PdfSection,
} from "@/lib/pdf-report";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ModuleDisabled } from "@/components/dashboard/module-disabled";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import { SalutationCard } from "@/components/dashboard/salutation-card";

type HrDashboardPageProps = ModuleScopedPropsPayload & {
    onNavigate?: (href: string) => void;
};

type QuickActionItem = {
    id: string;
    label: string;
    icon: typeof Users;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
};

export default function HrDashboard({
    moduleDisabled,
    stats,
    institution,
    user,
    institution_folder,
    role,
    onNavigate,
}: HrDashboardPageProps) {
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

    const staff = stats?.staff ?? 0;
    const teaching = stats?.teaching ?? 0;
    const active = stats?.active ?? 0;

    const statCards = useMemo<StatCardData[]>(() => {
        if (!stats) return [];
        return [
            { id: "staff", title: "Total staff", value: staff, icon: Users },
            {
                id: "teaching",
                title: "Teaching staff",
                value: teaching,
                icon: UserCog,
            },
            {
                id: "active",
                title: "Active",
                value: active,
                icon: CheckCircle2,
                tone: "success",
            },
        ];
    }, [stats, staff, teaching, active]);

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

    const exportHrPdf = useCallback(async () => {
        if (!stats || !hasAnyExportData) {
            toast.info("There is no HR data to export yet.");
            return;
        }

        const kpis: PdfKpi[] = statCardsForPdf.map((c) => ({
            title: c.title,
            value: c.value,
            sub: c.description,
        }));

        const sections: PdfSection[] = [
            {
                type: "kv",
                title: "Staff Snapshot",
                rows: [
                    ["Total staff", String(staff)],
                    ["Teaching staff", String(teaching)],
                    ["Active", String(active)],
                ],
            },
        ];

        const filename = `hr-dashboard-${new Date()
            .toISOString()
            .slice(0, 10)}`;

        const result = await generatePdfReport({
            title: "HR Dashboard Report",
            subtitle: user.role_label || undefined,
            institution: { name: institution.name || "Institution" },
            generatedBy: user.name || undefined,
            filename,
            kpis,
            sections,
        });

        if (!result.ok) toast.error(result.error);
    }, [
        stats,
        hasAnyExportData,
        statCardsForPdf,
        staff,
        teaching,
        active,
        institution.name,
        user.name,
        user.role_label,
    ]);

    const quickActions = useMemo<QuickActionItem[]>(
        () => [
            {
                id: "directory",
                label: "Staff directory",
                icon: Users,
                href: "/hr/staff",
            },
            {
                id: "leave",
                label: "Leave requests",
                icon: CheckCircle2,
                href: "/hr/leave",
            },
            {
                id: "export",
                label: "Export PDF",
                icon: Download,
                onClick: () => {
                    void exportHrPdf();
                },
                disabled: !hasAnyExportData,
            },
        ],
        [exportHrPdf, hasAnyExportData],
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

    if (moduleDisabled || !stats) {
        return (
            <DashboardShell
                institution={institution}
                user={user}
                institution_folder={institution_folder}
                role={role}
                title="Human Resources"
            >
                <ModuleDisabled moduleName="HR" />
            </DashboardShell>
        );
    }

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="HR dashboard"
            subtitle={user.role_label}
        >
            <section className="space-y-4">
                <SalutationCard
                    userName={user.name}
                    institutionName={institution.name}
                    bannerUrl={institution.banner_url}
                    meta={[user.role_label]}
                    summary={
                        <>
                            {staff} staff on record · {teaching} teaching ·{" "}
                            {active} currently active.
                        </>
                    }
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
                                className="flex h-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 py-3 text-xs font-medium text-foreground transition-colors whitespace-nowrap hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-foreground"
                            >
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{action.label}</span>
                            </button>
                        );
                    })}
                </div>
            </section>

            <StatsCards
                data={statCards}
                cols={Math.min(4, statCards.length) as 1 | 2 | 3 | 4}
                staggerDelay={0.06}
            />
        </DashboardShell>
    );
}

HrDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
