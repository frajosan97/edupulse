import { GraduationCap, Users, Wallet } from "lucide-react";
import type { ParentDashboardPropsPayload } from "@/types/dashboard";
import { formatMoney } from "@/lib/formatters";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { useDashboardNav } from "@/hooks/use-dashboard-nav";
import { EmptyState } from "@/components/ui/empty-state";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import {
    SalutationCard,
    SalutationFooterItem,
} from "@/components/dashboard/salutation-card";

type ParentDashboardPageProps = ParentDashboardPropsPayload & {
    currencySymbol?: string;
    onNavigate?: (href: string) => void;
};

export default function ParentDashboard({
    wards,
    total_ward_balance,
    average_score,
    institution,
    user,
    institution_folder,
    role,
    modules,
    currencySymbol = "",
    onNavigate,
}: ParentDashboardPageProps) {
    const nav = useDashboardNav(institution_folder, onNavigate);
    const hasFinance = Boolean(modules?.finance);
    const hasExams = Boolean(modules?.exams);

    const statCards: StatCardData[] = [
        { id: "wards", title: "Wards", value: wards.length, icon: Users },
    ];
    if (hasFinance) {
        statCards.push({
            id: "balance",
            title: "Total balance",
            value: formatMoney(total_ward_balance, currencySymbol),
            icon: Wallet,
            tone: total_ward_balance > 0 ? "danger" : "success",
        });
    }
    if (hasExams && average_score != null) {
        statCards.push({
            id: "average",
            title: "Average score",
            value: `${average_score}%`,
            icon: GraduationCap,
            tone: "success",
        });
    }

    const salutationSummary = (
        <>
            You have {wards.length} {wards.length === 1 ? "ward" : "wards"}{" "}
            enrolled
            {hasFinance && total_ward_balance > 0
                ? ` with ${formatMoney(total_ward_balance, currencySymbol)} outstanding`
                : ""}
            .
        </>
    );

    const salutationFooter = (
        <>
            {hasFinance && (
                <SalutationFooterItem>
                    {formatMoney(total_ward_balance, currencySymbol)} balance
                </SalutationFooterItem>
            )}
            {hasExams && average_score != null && (
                <SalutationFooterItem separator={hasFinance}>
                    {average_score}% average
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
            title="Parent dashboard"
            subtitle={`${wards.length} ${wards.length === 1 ? "ward" : "wards"}`}
        >
            <SalutationCard
                userName={user.name}
                institutionName={institution.name}
                bannerUrl={institution.banner_url}
                meta={[user.role_label]}
                summary={salutationSummary}
                footer={salutationFooter}
            />

            <StatsCards data={statCards} cols={4} staggerDelay={0.06} />

            <section className="border border-border rounded-xl bg-card overflow-hidden">
                <div className="px-6 py-4 border-b border-border">
                    <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary" />
                        Your wards
                    </h2>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                        Balances and academic performance
                    </p>
                </div>
                {wards.length === 0 ? (
                    <div className="p-10 text-center text-xs text-muted-foreground">
                        No wards linked to your account yet.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-border text-xs font-medium text-muted-foreground bg-muted/40">
                                    <th className="py-3 px-6">Student</th>
                                    <th className="py-3 px-4">Admission #</th>
                                    {hasFinance && (
                                        <th className="py-3 px-4 text-right">
                                            Balance
                                        </th>
                                    )}
                                    {hasExams && (
                                        <th className="py-3 px-4 text-right">
                                            Avg. score
                                        </th>
                                    )}
                                    <th className="py-3 px-6 text-right">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border text-sm">
                                {wards.map((w) => (
                                    <tr
                                        key={w.id}
                                        className="hover:bg-muted/50"
                                    >
                                        <td className="py-3 px-6 font-medium text-foreground whitespace-nowrap">
                                            {w.name}
                                        </td>
                                        <td className="py-3 px-4 font-mono text-xs text-card-foreground whitespace-nowrap">
                                            {w.admission_number}
                                        </td>
                                        {hasFinance && (
                                            <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                                                {w.balance != null
                                                    ? formatMoney(
                                                          w.balance,
                                                          currencySymbol,
                                                      )
                                                    : "—"}
                                            </td>
                                        )}
                                        {hasExams && (
                                            <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                                                {w.average_score != null
                                                    ? `${w.average_score}%`
                                                    : "—"}
                                            </td>
                                        )}
                                        <td className="py-3 px-6 text-right whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    nav(`/students/${w.id}`)
                                                }
                                                className="text-xs font-medium text-primary hover:underline"
                                            >
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {wards.length === 0 && (
                <EmptyState
                    title="No wards linked"
                    description="Contact the registrar if your child's record should be linked to your account."
                />
            )}
        </DashboardShell>
    );
}

ParentDashboard.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
