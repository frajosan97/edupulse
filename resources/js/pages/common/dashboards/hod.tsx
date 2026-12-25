import { BookOpen, GraduationCap, Users } from "lucide-react";
import type { HodDashboardPropsPayload } from "@/types/dashboard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { useDashboardNav } from "@/hooks/use-dashboard-nav";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import {
    SalutationCard,
    SalutationFooterItem,
} from "@/components/dashboard/salutation-card";

type HodDashboardPageProps = HodDashboardPropsPayload & {
    onNavigate?: (href: string) => void;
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
    const nav = useDashboardNav(institution_folder, onNavigate);
    const hasAcademics = Boolean(modules?.academics);
    const hasHR = Boolean(modules?.hr);

    const statCards: StatCardData[] = [];
    if (hasHR) {
        statCards.push({
            id: "teachers",
            title: "Teaching staff",
            value: stats.teachers,
            icon: Users,
        });
    }
    if (hasAcademics && is_school_level) {
        statCards.push({
            id: "subjects",
            title: "Subjects",
            value: stats.subjects ?? 0,
            icon: BookOpen,
        });
        statCards.push({
            id: "classes",
            title: "Classes",
            value: stats.classes ?? 0,
            icon: GraduationCap,
        });
    }
    if (hasAcademics && is_tertiary_level) {
        statCards.push({
            id: "units",
            title: "Units",
            value: stats.units ?? 0,
            icon: BookOpen,
        });
        statCards.push({
            id: "programmes",
            title: "Programmes",
            value: stats.programmes ?? 0,
            icon: GraduationCap,
        });
    }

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
                <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                        type="button"
                        onClick={() => nav("/academics/assignments")}
                        className="border border-border rounded-xl bg-card p-6 text-left hover:border-primary transition-colors"
                    >
                        <GraduationCap className="w-5 h-5 text-primary" />
                        <p className="mt-3 text-sm font-semibold text-foreground">
                            {is_tertiary_level
                                ? "Unit allocations"
                                : "Subject allocations"}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Assign teaching staff to{" "}
                            {is_tertiary_level ? "units" : "subjects"}
                        </p>
                    </button>
                    <button
                        type="button"
                        onClick={() => nav("/exams")}
                        className="border border-border rounded-xl bg-card p-6 text-left hover:border-primary transition-colors"
                    >
                        <BookOpen className="w-5 h-5 text-primary" />
                        <p className="mt-3 text-sm font-semibold text-foreground">
                            Exams & results
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Review scheduled exams and published marks
                        </p>
                    </button>
                </section>
            )}
        </DashboardShell>
    );
}

HodDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
