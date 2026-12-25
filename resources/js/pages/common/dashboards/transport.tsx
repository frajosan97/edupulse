import { Bus, MapPin, Users } from "lucide-react";
import type { ModuleScopedPropsPayload } from "@/types/dashboard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ModuleDisabled } from "@/components/dashboard/module-disabled";
import { useDashboardNav } from "@/hooks/use-dashboard-nav";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import { SalutationCard } from "@/components/dashboard/salutation-card";

type TransportDashboardPageProps = ModuleScopedPropsPayload & {
    onNavigate?: (href: string) => void;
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
    const nav = useDashboardNav(institution_folder, onNavigate);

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

    const routes = stats.routes ?? 0;
    const vehicles = stats.vehicles ?? 0;
    const assignments = stats.assignments ?? 0;

    const statCards: StatCardData[] = [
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

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="Transport dashboard"
            subtitle={user.role_label}
        >
            <SalutationCard
                userName={user.name}
                institutionName={institution.name}
                bannerUrl={institution.banner_url}
                meta={[user.role_label]}
                summary={
                    <>
                        {routes} routes · {vehicles} vehicles · {assignments}{" "}
                        active student assignment{assignments === 1 ? "" : "s"}.
                    </>
                }
            />

            <StatsCards data={statCards} cols={3} staggerDelay={0.06} />

            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                    type="button"
                    onClick={() => nav("/transport/routes")}
                    className="border border-border rounded-xl bg-card p-6 text-left hover:border-primary transition-colors"
                >
                    <MapPin className="w-5 h-5 text-primary" />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                        Routes
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Manage {routes} route{routes === 1 ? "" : "s"}
                    </p>
                </button>
                <button
                    type="button"
                    onClick={() => nav("/transport/assignments")}
                    className="border border-border rounded-xl bg-card p-6 text-left hover:border-primary transition-colors"
                >
                    <Users className="w-5 h-5 text-primary" />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                        Student assignments
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {assignments} active assignment
                        {assignments === 1 ? "" : "s"}
                    </p>
                </button>
            </section>
        </DashboardShell>
    );
}

TransportDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
