import { BedDouble, Building2, Users } from "lucide-react";
import type { ModuleScopedPropsPayload } from "@/types/dashboard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ModuleDisabled } from "@/components/dashboard/module-disabled";
import { useDashboardNav } from "@/hooks/use-dashboard-nav";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import { SalutationCard } from "@/components/dashboard/salutation-card";

type HostelDashboardPageProps = ModuleScopedPropsPayload & {
    onNavigate?: (href: string) => void;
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
    const nav = useDashboardNav(institution_folder, onNavigate);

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

    const hostels = stats.hostels ?? 0;
    const rooms = stats.rooms ?? 0;
    const occupied = stats.occupied ?? 0;
    const occupancyPct = rooms > 0 ? Math.round((occupied / rooms) * 100) : 0;

    const statCards: StatCardData[] = [
        { id: "hostels", title: "Hostels", value: hostels, icon: Building2 },
        { id: "rooms", title: "Rooms", value: rooms, icon: BedDouble },
        {
            id: "occupied",
            title: "Occupied beds",
            value: occupied,
            icon: Users,
            description: rooms > 0 ? `${occupancyPct}% occupancy` : undefined,
            tone: occupancyPct > 90 ? "warning" : "success",
        },
    ];

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="Hostel dashboard"
            subtitle={user.role_label}
        >
            <SalutationCard
                userName={user.name}
                institutionName={institution.name}
                bannerUrl={institution.banner_url}
                meta={[user.role_label]}
                summary={
                    <>
                        {hostels} hostel{hostels === 1 ? "" : "s"} · {rooms}{" "}
                        room
                        {rooms === 1 ? "" : "s"} · {occupied} active allocation
                        {occupied === 1 ? "" : "s"}.
                    </>
                }
            />

            <StatsCards data={statCards} cols={3} staggerDelay={0.06} />

            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                    type="button"
                    onClick={() => nav("/hostel/allocations")}
                    className="border border-border rounded-xl bg-card p-6 text-left hover:border-primary transition-colors"
                >
                    <Users className="w-5 h-5 text-primary" />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                        Active allocations
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {occupied} student{occupied === 1 ? "" : "s"} assigned
                    </p>
                </button>
                <button
                    type="button"
                    onClick={() => nav("/hostel/rooms")}
                    className="border border-border rounded-xl bg-card p-6 text-left hover:border-primary transition-colors"
                >
                    <BedDouble className="w-5 h-5 text-primary" />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                        Room inventory
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {rooms} room{rooms === 1 ? "" : "s"} across {hostels}{" "}
                        hostel
                        {hostels === 1 ? "" : "s"}
                    </p>
                </button>
            </section>
        </DashboardShell>
    );
}

HostelDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
