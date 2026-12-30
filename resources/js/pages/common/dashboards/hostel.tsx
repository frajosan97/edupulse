import { useCallback, useMemo } from "react";
import { BedDouble, Building2, Download, Users } from "lucide-react";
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

type HostelDashboardPageProps = ModuleScopedPropsPayload & {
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

export default function HostelDashboard({
    moduleDisabled,
    stats,
    institution,
    user,
    institution_folder,
    role,
    onNavigate,
}: HostelDashboardPageProps) {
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

    const hostels = stats?.hostels ?? 0;
    const rooms = stats?.rooms ?? 0;
    const occupied = stats?.occupied ?? 0;
    const occupancyPct = rooms > 0 ? Math.round((occupied / rooms) * 100) : 0;

    const statCards = useMemo<StatCardData[]>(() => {
        if (!stats) return [];
        return [
            {
                id: "hostels",
                title: "Hostels",
                value: hostels,
                icon: Building2,
            },
            { id: "rooms", title: "Rooms", value: rooms, icon: BedDouble },
            {
                id: "occupied",
                title: "Occupied beds",
                value: occupied,
                icon: Users,
                description:
                    rooms > 0 ? `${occupancyPct}% occupancy` : undefined,
                tone: occupancyPct > 90 ? "warning" : "success",
            },
        ];
    }, [stats, hostels, rooms, occupied, occupancyPct]);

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

    const exportHostelPdf = useCallback(async () => {
        if (!stats || !hasAnyExportData) {
            toast.info("There is no hostel data to export yet.");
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
                title: "Hostel Snapshot",
                rows: [
                    ["Hostels", String(hostels)],
                    ["Rooms", String(rooms)],
                    ["Occupied beds", String(occupied)],
                    ["Occupancy rate", `${occupancyPct}%`],
                ],
            },
        ];

        const filename = `hostel-dashboard-${new Date()
            .toISOString()
            .slice(0, 10)}`;

        const result = await generatePdfReport({
            title: "Hostel Dashboard Report",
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
        hostels,
        rooms,
        occupied,
        occupancyPct,
        institution.name,
        user.name,
        user.role_label,
    ]);

    const quickActions = useMemo<QuickActionItem[]>(
        () => [
            {
                id: "allocations",
                label: "Active allocations",
                icon: Users,
                href: "/hostel/allocations",
            },
            {
                id: "rooms",
                label: "Room inventory",
                icon: BedDouble,
                href: "/hostel/rooms",
            },
            {
                id: "export",
                label: "Export PDF",
                icon: Download,
                onClick: () => {
                    void exportHostelPdf();
                },
                disabled: !hasAnyExportData,
            },
        ],
        [exportHostelPdf, hasAnyExportData],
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
                title="Hostel"
            >
                <ModuleDisabled moduleName="Hostel" />
            </DashboardShell>
        );
    }

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="Hostel dashboard"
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
                            {hostels} hostel{hostels === 1 ? "" : "s"} · {rooms}{" "}
                            room{rooms === 1 ? "" : "s"} · {occupied} active
                            allocation{occupied === 1 ? "" : "s"}.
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

HostelDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
