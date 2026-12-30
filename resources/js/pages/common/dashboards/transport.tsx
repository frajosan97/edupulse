import { useCallback, useMemo } from "react";
import { Bus, Download, MapPin, Users } from "lucide-react";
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

type TransportDashboardPageProps = ModuleScopedPropsPayload & {
    onNavigate?: (href: string) => void;
};

type QuickActionItem = {
    id: string;
    label: string;
    icon: typeof MapPin;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
};

export default function TransportDashboard({
    moduleDisabled,
    stats,
    institution,
    user,
    institution_folder,
    role,
    onNavigate,
}: TransportDashboardPageProps) {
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

    const routes = stats?.routes ?? 0;
    const vehicles = stats?.vehicles ?? 0;
    const assignments = stats?.assignments ?? 0;

    const statCards = useMemo<StatCardData[]>(() => {
        if (!stats) return [];
        return [
            { id: "routes", title: "Routes", value: routes, icon: MapPin },
            { id: "vehicles", title: "Vehicles", value: vehicles, icon: Bus },
            {
                id: "assignments",
                title: "Active assignments",
                value: assignments,
                icon: Users,
                tone: "success",
            },
        ];
    }, [stats, routes, vehicles, assignments]);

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

    const exportTransportPdf = useCallback(async () => {
        if (!stats || !hasAnyExportData) {
            toast.info("There is no transport data to export yet.");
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
                title: "Transport Snapshot",
                rows: [
                    ["Routes", String(routes)],
                    ["Vehicles", String(vehicles)],
                    ["Active assignments", String(assignments)],
                ],
            },
        ];

        const filename = `transport-dashboard-${new Date()
            .toISOString()
            .slice(0, 10)}`;

        const result = await generatePdfReport({
            title: "Transport Dashboard Report",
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
        routes,
        vehicles,
        assignments,
        institution.name,
        user.name,
        user.role_label,
    ]);

    const quickActions = useMemo<QuickActionItem[]>(
        () => [
            {
                id: "routes",
                label: "Routes",
                icon: MapPin,
                href: "/transport/routes",
            },
            {
                id: "assignments",
                label: "Student assignments",
                icon: Users,
                href: "/transport/assignments",
            },
            {
                id: "export",
                label: "Export PDF",
                icon: Download,
                onClick: () => {
                    void exportTransportPdf();
                },
                disabled: !hasAnyExportData,
            },
        ],
        [exportTransportPdf, hasAnyExportData],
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
                title="Transport"
            >
                <ModuleDisabled moduleName="Transport" />
            </DashboardShell>
        );
    }

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="Transport dashboard"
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
                            {routes} routes · {vehicles} vehicles ·{" "}
                            {assignments} active student assignment
                            {assignments === 1 ? "" : "s"}.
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

TransportDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
