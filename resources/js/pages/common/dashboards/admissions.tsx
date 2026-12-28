import { GraduationCap, UserPlus, Users } from "lucide-react";
import type { RegistrarDashboardPropsPayload } from "@/types/dashboard";
import { formatIsoDate } from "@/lib/formatters";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { useDashboardNav } from "@/hooks/use-dashboard-nav";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import {
    SalutationCard,
    SalutationFooterItem,
} from "@/components/dashboard/salutation-card";

type RegistrarDashboardPageProps = RegistrarDashboardPropsPayload & {
    onNavigate?: (href: string) => void;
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
    const nav = useDashboardNav(institution_folder, onNavigate);
    const hasAcademics = Boolean(modules?.academics);

    const statCards: StatCardData[] = hasAcademics
        ? [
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
              ...(is_school_level
                  ? [
                        {
                            id: "classes",
                            title: "Classes",
                            value: (stats.classes ?? 0).toLocaleString(),
                            icon: GraduationCap,
                            description: `${stats.streams ?? 0} streams`,
                        } satisfies StatCardData,
                    ]
                  : []),
              ...(is_tertiary_level
                  ? [
                        {
                            id: "programmes",
                            title: "Programmes",
                            value: (stats.programmes ?? 0).toLocaleString(),
                            icon: GraduationCap,
                            description: `${stats.courses ?? 0} courses`,
                        } satisfies StatCardData,
                        {
                            id: "courses",
                            title: "Courses",
                            value: (stats.courses ?? 0).toLocaleString(),
                            icon: GraduationCap,
                            description: `${stats.courses ?? 0} courses`,
                        } satisfies StatCardData,
                    ]
                  : []),
          ]
        : [];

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
            <SalutationCard
                userName={user.name}
                institutionName={institution.name}
                bannerUrl={institution.banner_url}
                meta={[user.role_label]}
                summary={salutationSummary}
                footer={salutationFooter}
            />

            {statCards.length > 0 && (
                <StatsCards data={statCards} cols={4} staggerDelay={0.06} />
            )}

            {hasAcademics && (
                <section className="border border-border rounded-xl bg-card overflow-hidden">
                    <div className="flex items-center justify-between px-6 py-4 border-b border-border">
                        <div>
                            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                                <UserPlus className="w-4 h-4 text-primary" />
                                Recent registrations
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Latest students added
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => nav("/students")}
                            className="text-xs font-medium text-primary hover:underline"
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
                                    <tr className="border-b border-border text-xs font-medium text-muted-foreground bg-muted/40">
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
                                            <td className="py-3 px-4 font-mono text-xs text-muted-foreground whitespace-nowrap">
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
                                                        nav(`/students/${s.id}`)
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
