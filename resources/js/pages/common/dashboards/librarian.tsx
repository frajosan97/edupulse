import { AlertCircle, BookOpen, Library } from "lucide-react";
import type { ModuleScopedPropsPayload } from "@/types/dashboard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ModuleDisabled } from "@/components/dashboard/module-disabled";
import { useDashboardNav } from "@/hooks/use-dashboard-nav";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import { SalutationCard } from "@/components/dashboard/salutation-card";

type LibrarianDashboardPageProps = ModuleScopedPropsPayload & {
    onNavigate?: (href: string) => void;
};

export default function LibrarianDashboard({
    moduleDisabled,
    stats,
    institution,
    user,
    institution_folder,
    role,
    onNavigate,
}: LibrarianDashboardPageProps) {
    const nav = useDashboardNav(institution_folder, onNavigate);

    if (moduleDisabled || !stats) {
        return (
            <DashboardShell
                institution={institution}
                user={user}
                institution_folder={institution_folder}
                role={role}
                title="Library"
            >
                <ModuleDisabled moduleName="Library" />
            </DashboardShell>
        );
    }

    const books = stats.books ?? 0;
    const loans = stats.loans ?? 0;
    const overdue = stats.overdue ?? 0;

    const statCards: StatCardData[] = [
        { id: "books", title: "Books", value: books, icon: Library },
        { id: "loans", title: "Active loans", value: loans, icon: BookOpen },
        {
            id: "overdue",
            title: "Overdue",
            value: overdue,
            icon: AlertCircle,
            tone: overdue > 0 ? "danger" : "success",
        },
    ];

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="Library dashboard"
            subtitle={user.role_label}
        >
            <SalutationCard
                userName={user.name}
                institutionName={institution.name}
                bannerUrl={institution.banner_url}
                meta={[user.role_label]}
                summary={
                    <>
                        {books} books in circulation · {loans} active loans ·{" "}
                        {overdue} overdue {overdue === 1 ? "item" : "items"}.
                    </>
                }
            />

            <StatsCards data={statCards} cols={3} staggerDelay={0.06} />

            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                    type="button"
                    onClick={() => nav("/library/loans")}
                    className="border border-border rounded-xl bg-card p-6 text-left hover:border-primary transition-colors"
                >
                    <BookOpen className="w-5 h-5 text-primary" />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                        Active loans
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {loans} item{loans === 1 ? "" : "s"} currently on loan
                    </p>
                </button>
                <button
                    type="button"
                    onClick={() => nav("/library/loans?status=overdue")}
                    className="border border-border rounded-xl bg-card p-6 text-left hover:border-primary transition-colors"
                >
                    <AlertCircle className="w-5 h-5 text-destructive" />
                    <p className="mt-3 text-sm font-semibold text-foreground">
                        Overdue returns
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {overdue} overdue item{overdue === 1 ? "" : "s"} need
                        follow-up
                    </p>
                </button>
            </section>
        </DashboardShell>
    );
}

LibrarianDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
