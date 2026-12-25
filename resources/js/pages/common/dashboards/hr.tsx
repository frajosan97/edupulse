import { CheckCircle2, UserCog, Users } from "lucide-react";
import type { ModuleScopedPropsPayload } from "@/types/dashboard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ModuleDisabled } from "@/components/dashboard/module-disabled";
import { useDashboardNav } from "@/hooks/use-dashboard-nav";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import { SalutationCard } from "@/components/dashboard/salutation-card";

type HrDashboardPageProps = ModuleScopedPropsPayload & {
    onNavigate?: (href: string) => void;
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
    const nav = useDashboardNav(institution_folder, onNavigate);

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

    const staff = stats.staff ?? 0;
    const teaching = stats.teaching ?? 0;
    const active = stats.active ?? 0;

    const statCards: StatCardData[] = [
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

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="HR dashboard"
            subtitle={user.role_label}
        >
            <SalutationCard
                userName={user.name}
                institutionName={institution.name}
                bannerUrl={institution.banner_url}
                meta={[user.role_label]}
                summary={
                    <>
                        {staff} staff on record · {teaching} teaching · {active}{" "}
                        currently active.
                    </>
                }
            />

            <StatsCards data={statCards} cols={3} staggerDelay={0.06} />

            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                    type="button"
                    onClick={() => nav("/hr/staff")}
                    className="border border-border rounded-xl bg-card p-6 text-left hover:border-primary transition-colors"
                >
                    <Users className="w-5 h-5 text-primary" />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                        Staff directory
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Manage {staff} staff record{staff === 1 ? "" : "s"}
                    </p>
                </button>
                <button
                    type="button"
                    onClick={() => nav("/hr/leave")}
                    className="border border-border rounded-xl bg-card p-6 text-left hover:border-primary transition-colors"
                >
                    <CheckCircle2 className="w-5 h-5 text-primary" />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                        Leave requests
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Approve or reject pending requests
                    </p>
                </button>
            </section>
        </DashboardShell>
    );
}

HrDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
