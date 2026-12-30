import { useCallback, useMemo } from "react";
import { Download, GraduationCap, Users, Wallet } from "lucide-react";
import { router } from "@inertiajs/react";
import { toast } from "sonner";
import type { ParentDashboardPropsPayload } from "@/types/dashboard";
import { formatMoney } from "@/lib/formatters";
import {
    generatePdfReport,
    type PdfKpi,
    type PdfSection,
} from "@/lib/pdf-report";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import {
    SalutationCard,
    SalutationFooterItem,
} from "@/components/dashboard/salutation-card";

// Wayfinder routes
import students from "@/routes/students";

type ParentDashboardPageProps = ParentDashboardPropsPayload & {
    currencySymbol?: string;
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

    const hasFinance = Boolean(modules?.finance);
    const hasExams = Boolean(modules?.exams);

    const statCards = useMemo<StatCardData[]>(() => {
        const cards: StatCardData[] = [
            { id: "wards", title: "Wards", value: wards.length, icon: Users },
        ];
        if (hasFinance) {
            cards.push({
                id: "balance",
                title: "Total balance",
                value: formatMoney(total_ward_balance, currencySymbol),
                icon: Wallet,
                tone: total_ward_balance > 0 ? "danger" : "success",
            });
        }
        if (hasExams && average_score != null) {
            cards.push({
                id: "average",
                title: "Average score",
                value: `${average_score}%`,
                icon: GraduationCap,
                tone: "success",
            });
        }
        return cards;
    }, [
        wards.length,
        hasFinance,
        total_ward_balance,
        currencySymbol,
        hasExams,
        average_score,
    ]);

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

    const hasAnyExportData = statCardsForPdf.length > 0 || wards.length > 0;

    const exportParentPdf = useCallback(async () => {
        if (!hasAnyExportData) {
            toast.info("There is no parent data to export yet.");
            return;
        }

        const kpis: PdfKpi[] = statCardsForPdf.map((c) => ({
            title: c.title,
            value: c.value,
            sub: c.description,
        }));

        const sections: PdfSection[] = [];

        if (wards.length > 0) {
            const columns: Array<{
                header: string;
                weight?: number;
                align?: "left" | "right" | "center";
            }> = [
                { header: "Student", weight: 1.8 },
                { header: "Admission #", weight: 1.1 },
            ];
            if (hasFinance) {
                columns.push({ header: "Balance", weight: 1, align: "right" });
            }
            if (hasExams) {
                columns.push({
                    header: "Average score",
                    weight: 1,
                    align: "right",
                });
            }

            sections.push({
                type: "table",
                title: "Your Wards",
                columns,
                rows: wards.map((w) => {
                    const row: Array<string | number> = [
                        w.name,
                        w.admission_number,
                    ];
                    if (hasFinance) {
                        row.push(
                            w.balance != null
                                ? formatMoney(w.balance, currencySymbol)
                                : "—",
                        );
                    }
                    if (hasExams) {
                        row.push(
                            w.average_score != null
                                ? `${w.average_score}%`
                                : "—",
                        );
                    }
                    return row;
                }),
            });
        }

        const filename = `parent-dashboard-${new Date()
            .toISOString()
            .slice(0, 10)}`;

        const result = await generatePdfReport({
            title: "Parent Dashboard Report",
            subtitle: user.role_label || undefined,
            institution: { name: institution.name || "Institution" },
            generatedBy: user.name || undefined,
            currencyCode: currencySymbol || undefined,
            filename,
            kpis,
            sections,
        });

        if (!result.ok) toast.error(result.error);
    }, [
        hasAnyExportData,
        statCardsForPdf,
        wards,
        hasFinance,
        hasExams,
        currencySymbol,
        institution.name,
        user.name,
        user.role_label,
    ]);

    const quickActions = useMemo<QuickActionItem[]>(
        () => [
            {
                id: "export",
                label: "Export PDF",
                icon: Download,
                onClick: () => {
                    void exportParentPdf();
                },
                disabled: !hasAnyExportData,
            },
        ],
        [exportParentPdf, hasAnyExportData],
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
            <section className="space-y-4">
                <SalutationCard
                    userName={user.name}
                    institutionName={institution.name}
                    bannerUrl={institution.banner_url}
                    meta={[user.role_label]}
                    summary={salutationSummary}
                    footer={salutationFooter}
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

            <section className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="border-b border-border px-6 py-4">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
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
                        <table className="w-full border-collapse text-left">
                            <thead>
                                <tr className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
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
                                                    nav(
                                                        students.show({
                                                            student: w.id,
                                                        }).url,
                                                    )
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
