import { useCallback, useMemo, useState } from "react";
import {
    AlertCircle,
    ArrowUpRight,
    CreditCard,
    Download,
    Eye,
    GraduationCap,
    Landmark,
    Receipt,
    UserCog,
    UserPlus,
    Users,
} from "lucide-react";
import { router } from "@inertiajs/react";
import { toast } from "sonner";
import type {
    AdminDashboardProps,
    AdminQuickAction,
    CalendarEventItem,
    RecentPaymentProp,
} from "@/types/dashboard";
import type {
    DataTableColumn,
    DataTableFilters,
    LengthAwarePaginator,
} from "@/types/data-table";
import {
    formatIsoDate,
    formatMoney,
    formatPaymentMethod,
    normalizeOutstandingBreakdown,
} from "@/lib/formatters";
import {
    generatePdfReport,
    type PdfKpi,
    type PdfSection,
} from "@/lib/pdf-report";
import * as InteractiveChartsModule from "@/components/charts/interactive-charts";
import * as MiniCalendarModule from "@/components/widgets/mini-calendar";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import {
    SalutationCard,
    SalutationFooterItem,
} from "@/components/dashboard/salutation-card";

import payments from "@/routes/payments";
import feeInvoices from "@/routes/fee-invoices";
import students from "@/routes/students";
import staff from "@/routes/staff";

type AdminDashboardPageProps = AdminDashboardProps & {
    currencySymbol?: string;
    currencyCode?: string;
    events?: CalendarEventItem[];
    todayIso?: string;
    onQuickAction?: (action: AdminQuickAction) => void;
    onNavigate?: (href: string) => void;
};

type PaymentFilters = DataTableFilters & {
    method?: string;
};

type QuickActionItem = {
    id: AdminQuickAction;
    label: string;
    icon: typeof UserPlus;
    visible: boolean;
    href?: string;
    onClick?: () => void;
    disabled?: boolean;
};

const PAYMENT_ROUTE_ACTION = {
    url: () => payments.index().url,
};

const ALERT_TONE = {
    warning: "text-accent-foreground",
    info: "text-primary",
    danger: "text-destructive",
} as const;

function resolveComponent<T extends React.ComponentType<any>>(
    mod: Record<string, unknown>,
    name: string,
): T {
    const isRenderable = (c: unknown): c is T =>
        typeof c === "function" ||
        (typeof c === "object" && c !== null && "$$typeof" in c);

    if (isRenderable(mod[name])) return mod[name] as T;
    if (isRenderable(mod.default)) return mod.default as T;

    const def = mod.default;
    if (def && typeof def === "object" && isRenderable((def as any)[name])) {
        return (def as any)[name] as T;
    }

    const lower = name.toLowerCase();
    for (const key of Object.keys(mod)) {
        if (key.toLowerCase() === lower && isRenderable(mod[key])) {
            return mod[key] as T;
        }
    }

    throw new Error(
        `[AdminDashboardView] Could not resolve component "${name}" from module. ` +
            `Available exports: ${Object.keys(mod).join(", ") || "(none)"}. ` +
            `Fix the export/import shape in that module.`,
    );
}

const EnrollmentBarChart = resolveComponent<
    React.ComponentType<{ data: AdminDashboardProps["enrolmentTrend"] }>
>(InteractiveChartsModule, "EnrollmentBarChart");

const FeeCollectionAreaLineChart = resolveComponent<
    React.ComponentType<{
        data: AdminDashboardProps["feeTrend"];
        currencySymbol?: string;
    }>
>(InteractiveChartsModule, "FeeCollectionAreaLineChart");

const GenderPieChart = resolveComponent<
    React.ComponentType<{ breakdown: AdminDashboardProps["genderBreakdown"] }>
>(InteractiveChartsModule, "GenderPieChart");

const MiniCalendar = resolveComponent<
    React.ComponentType<{ events: CalendarEventItem[]; todayIso?: string }>
>(MiniCalendarModule, "MiniCalendar");

export default function AdminDashboardView({
    stats: statsProp,
    levelStats: levelStatsProp,
    finance: financeProp,
    currentYear,
    currentPeriod,
    enrolmentTrend: enrolmentTrendProp,
    feeTrend: feeTrendProp,
    recentPayments: recentPaymentsProp,
    genderBreakdown: genderBreakdownProp,
    outstandingBreakdown,
    alerts: alertsProp,
    institution: institutionProp,
    user: userProp,
    is_tertiary_level,
    modules,
    institution_folder,
    role,
    currencySymbol = "",
    currencyCode = "",
    events = [],
    todayIso,
    onQuickAction,
    onNavigate,
}: AdminDashboardPageProps) {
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

    const stats = statsProp ?? {
        students: 0,
        active_students: 0,
        staff: 0,
        teaching: 0,
        active: 0,
        exams: 0,
        new_this_month: 0,
    };
    const finance = financeProp ?? {
        available: false,
        invoiced: 0,
        collected: 0,
        outstanding: 0,
    };
    const levelStats = levelStatsProp ?? [];
    const enrolmentTrend = enrolmentTrendProp ?? [];
    const feeTrend = feeTrendProp ?? [];
    const recentPayments = recentPaymentsProp ?? [];
    const genderBreakdown = genderBreakdownProp ?? {
        male: 0,
        female: 0,
        other: 0,
    };
    const alerts = alertsProp ?? [];
    const institution = institutionProp ?? {
        name: "",
        logo_url: null,
        banner_url: null,
        type: "",
    };
    const user = userProp ?? {
        name: "",
        email: "",
        avatar_url: null,
        role_label: "",
    };

    const hasFinance = Boolean(modules?.finance);
    const hasExams = Boolean(modules?.exams);
    const hasAcademics = Boolean(modules?.academics);
    const hasHR = Boolean(modules?.hr);

    const breakdown = useMemo(
        () => normalizeOutstandingBreakdown(outstandingBreakdown),
        [outstandingBreakdown],
    );

    const collectionPct = useMemo(
        () =>
            finance.invoiced > 0
                ? ((finance.collected / finance.invoiced) * 100).toFixed(1)
                : "0.0",
        [finance.invoiced, finance.collected],
    );

    const [paymentFilters, setPaymentFilters] = useState<PaymentFilters>({
        search: "",
        method: "",
        sort: "paid_at",
        dir: "desc",
        per_page: 5,
        page: 1,
    });

    const availableMethods = useMemo(() => {
        const unique = new Set<string>();
        for (const pay of recentPayments) {
            if (pay.method) unique.add(pay.method);
        }
        return Array.from(unique).sort();
    }, [recentPayments]);

    const filteredSortedPayments = useMemo(() => {
        const query = String(paymentFilters.search ?? "")
            .trim()
            .toLowerCase();
        const methodFilter = String(paymentFilters.method ?? "").trim();

        const filtered = recentPayments.filter((pay) => {
            if (methodFilter && pay.method !== methodFilter) return false;
            if (!query) return true;
            return (
                pay.receipt_number.toLowerCase().includes(query) ||
                pay.student.toLowerCase().includes(query) ||
                formatPaymentMethod(pay.method).toLowerCase().includes(query) ||
                String(pay.paid_at ?? "")
                    .toLowerCase()
                    .includes(query)
            );
        });

        const sortKey = paymentFilters.sort ?? "paid_at";
        const mul = paymentFilters.dir === "asc" ? 1 : -1;

        return [...filtered].sort((a, b) => {
            if (sortKey === "amount") {
                return (Number(a.amount) - Number(b.amount)) * mul;
            }
            const valA = String(a[sortKey as keyof RecentPaymentProp] ?? "");
            const valB = String(b[sortKey as keyof RecentPaymentProp] ?? "");
            return valA.localeCompare(valB) * mul;
        });
    }, [
        recentPayments,
        paymentFilters.search,
        paymentFilters.method,
        paymentFilters.sort,
        paymentFilters.dir,
    ]);

    const paymentPaginator = useMemo<
        LengthAwarePaginator<RecentPaymentProp>
    >(() => {
        const perPage = Number(paymentFilters.per_page) || 5;
        const total = filteredSortedPayments.length;
        const lastPage = Math.max(1, Math.ceil(total / perPage));
        const currentPage = Math.min(
            Math.max(1, Number(paymentFilters.page) || 1),
            lastPage,
        );
        const start = (currentPage - 1) * perPage;
        const data = filteredSortedPayments.slice(start, start + perPage);

        return {
            data,
            current_page: currentPage,
            last_page: lastPage,
            per_page: perPage,
            total,
            from: total === 0 ? null : start + 1,
            to: total === 0 ? null : start + data.length,
            links: [],
        };
    }, [filteredSortedPayments, paymentFilters.per_page, paymentFilters.page]);

    const paymentColumns = useMemo<DataTableColumn<RecentPaymentProp>[]>(
        () => [
            {
                key: "receipt_number",
                label: "Receipt number",
                sortable: true,
                className:
                    "font-mono text-xs text-card-foreground whitespace-nowrap",
                cell: (pay) => pay.receipt_number,
            },
            {
                key: "student",
                label: "Student",
                sortable: true,
                className: "font-medium text-foreground whitespace-nowrap",
                cell: (pay) => pay.student,
            },
            {
                key: "method",
                label: "Payment method",
                sortable: true,
                className: "text-xs text-muted-foreground whitespace-nowrap",
                cell: (pay) => formatPaymentMethod(pay.method),
            },
            {
                key: "paid_at",
                label: "Paid at",
                sortable: true,
                className:
                    "font-mono text-xs text-muted-foreground whitespace-nowrap",
                cell: (pay) => formatIsoDate(pay.paid_at),
            },
            {
                key: "amount",
                label: "Amount",
                sortable: true,
                align: "right",
                className:
                    "font-mono text-xs font-semibold text-foreground whitespace-nowrap",
                cell: (pay) => formatMoney(pay.amount, currencySymbol),
            },
        ],
        [currencySymbol],
    );

    const primaryLevelStat = levelStats[0];
    const secondaryLevelStats = levelStats.slice(1);

    const statCards = useMemo<StatCardData[]>(() => {
        const cards: StatCardData[] = [];
        if (hasAcademics) {
            cards.push({
                id: "students",
                title: "Total students",
                value: stats.students.toLocaleString(),
                icon: Users,
                description: `${stats.active_students.toLocaleString()} active · +${stats.new_this_month} this mo`,
            });
        }
        if (hasHR) {
            cards.push({
                id: "staff",
                title: "Total staff",
                value: stats.staff.toLocaleString(),
                icon: Users,
                description: `${stats.teaching} teaching · ${stats.active} active`,
            });
        }
        if (hasAcademics) {
            const levelLabel =
                primaryLevelStat?.label ??
                (is_tertiary_level ? "Programmes" : "Classes");
            const levelValue = primaryLevelStat?.value ?? 0;
            cards.push({
                id: "level",
                title: levelLabel,
                value: levelValue.toLocaleString(),
                icon: GraduationCap,
                description: secondaryLevelStats
                    .map((s) => `${s.value} ${s.label.toLowerCase()}`)
                    .join(" · "),
            });
        }
        if (hasFinance || hasExams) {
            cards.push({
                id: "collections",
                title: hasFinance ? "Fee collection" : "Active exams",
                value: hasFinance ? `${collectionPct}%` : stats.exams,
                icon: hasFinance ? Landmark : AlertCircle,
                description: hasFinance
                    ? `${formatMoney(finance.collected, currencySymbol)} collected`
                    : `${alerts.length} active alerts`,
                tone: hasFinance ? "success" : undefined,
            });
        }
        return cards;
    }, [
        hasAcademics,
        hasHR,
        hasFinance,
        hasExams,
        stats,
        primaryLevelStat,
        secondaryLevelStats,
        is_tertiary_level,
        collectionPct,
        finance.collected,
        alerts.length,
        currencySymbol,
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

    const hasAnyExportData =
        statCardsForPdf.length > 0 ||
        recentPayments.length > 0 ||
        alerts.length > 0;

    const exportDashboardPdf = useCallback(async () => {
        if (!hasAnyExportData) {
            toast.info("There is no dashboard data to export yet.");
            return;
        }

        const kpis: PdfKpi[] = statCardsForPdf.map((c) => ({
            title: c.title,
            value: c.value,
            sub: c.description,
        }));

        const sections: PdfSection[] = [];

        if (hasFinance) {
            sections.push({
                type: "kv",
                title: "Financial Overview",
                rows: [
                    [
                        "Total invoiced",
                        formatMoney(finance.invoiced, currencySymbol),
                    ],
                    [
                        "Total collected",
                        formatMoney(finance.collected, currencySymbol),
                    ],
                    [
                        "Outstanding balance",
                        formatMoney(finance.outstanding, currencySymbol),
                    ],
                    ["Collection rate", `${collectionPct}%`],
                ],
            });

            sections.push({
                type: "kv",
                title: "Outstanding Breakdown",
                rows: [
                    [
                        "Overdue",
                        `${breakdown.overdue_count} · ${formatMoney(
                            breakdown.overdue_amount,
                            currencySymbol,
                        )}`,
                    ],
                    [
                        "Partially paid",
                        `${breakdown.partially_paid_count} · ${formatMoney(
                            breakdown.partially_paid,
                            currencySymbol,
                        )}`,
                    ],
                    [
                        "Unpaid issued",
                        `${breakdown.unpaid_issued_count} · ${formatMoney(
                            breakdown.unpaid_issued,
                            currencySymbol,
                        )}`,
                    ],
                ],
            });
        }

        if (hasAcademics) {
            sections.push({
                type: "kv",
                title: "Academic Snapshot",
                rows: [
                    ["Total students", stats.students.toLocaleString()],
                    ["Active students", stats.active_students.toLocaleString()],
                    ["New this month", String(stats.new_this_month)],
                    ["Male", String(genderBreakdown.male)],
                    ["Female", String(genderBreakdown.female)],
                    ["Other", String(genderBreakdown.other)],
                ],
            });

            if (enrolmentTrend.length > 0) {
                sections.push({
                    type: "table",
                    title: "Enrolment Trend",
                    columns: [
                        { header: "Period", weight: 1.5 },
                        {
                            header: "Registrations",
                            weight: 1,
                            align: "right",
                        },
                    ],
                    rows: enrolmentTrend.map((row) => {
                        const r = row as unknown as {
                            month?: string;
                            period?: string;
                            count?: number;
                            value?: number;
                        };
                        return [
                            r.month ?? r.period ?? "—",
                            r.count ?? r.value ?? 0,
                        ];
                    }),
                });
            }
        }

        if (hasFinance && feeTrend.length > 0) {
            sections.push({
                type: "table",
                title: "Fee Collection Trend",
                columns: [
                    { header: "Period", weight: 1.4 },
                    { header: "Invoiced", weight: 1, align: "right" },
                    { header: "Collected", weight: 1, align: "right" },
                ],
                rows: feeTrend.map((row) => {
                    const r = row as unknown as {
                        month?: string;
                        period?: string;
                        invoiced?: number;
                        collected?: number;
                    };
                    return [
                        r.month ?? r.period ?? "—",
                        formatMoney(r.invoiced ?? 0, currencySymbol),
                        formatMoney(r.collected ?? 0, currencySymbol),
                    ];
                }),
            });
        }

        if (hasFinance && filteredSortedPayments.length > 0) {
            sections.push({
                type: "table",
                title: "Recent Fee Payments",
                columns: [
                    { header: "Receipt", weight: 1.1 },
                    { header: "Student", weight: 1.8 },
                    { header: "Method", weight: 1.1 },
                    { header: "Paid at", weight: 1 },
                    { header: "Amount", weight: 1, align: "right" },
                ],
                rows: filteredSortedPayments.map((pay) => [
                    pay.receipt_number,
                    pay.student,
                    formatPaymentMethod(pay.method),
                    formatIsoDate(pay.paid_at),
                    formatMoney(pay.amount, currencySymbol),
                ]),
            });
        }

        if (alerts.length > 0) {
            sections.push({
                type: "alerts",
                title: "Action Alerts",
                rows: alerts.map((a) => ({
                    type: a.type,
                    title: a.title,
                    message: a.message,
                })),
            });
        }

        const suffix = [currentPeriod?.name, currentYear?.name]
            .filter(Boolean)
            .join("-");
        const filename = `admin-dashboard${suffix ? `-${suffix}` : ""}`;

        const result = await generatePdfReport({
            title: "Admin Dashboard Report",
            subtitle: [currentPeriod?.name, currentYear?.name]
                .filter(Boolean)
                .join(" · "),
            institution: {
                name: institution.name,
                logoUrl: institution.logo_url,
            },
            generatedBy: user.name || undefined,
            currencyCode: currencyCode || undefined,
            filename,
            kpis,
            sections,
        });

        if (!result.ok) {
            toast.error(result.error);
        }
    }, [
        hasAnyExportData,
        hasFinance,
        hasAcademics,
        statCardsForPdf,
        stats,
        finance,
        breakdown,
        collectionPct,
        enrolmentTrend,
        feeTrend,
        genderBreakdown,
        filteredSortedPayments,
        alerts,
        institution.name,
        institution.logo_url,
        user.name,
        currencySymbol,
        currencyCode,
        currentPeriod?.name,
        currentYear?.name,
    ]);

    const quickActions = useMemo<QuickActionItem[]>(
        () => [
            {
                id: "enroll",
                label: "Enroll student",
                icon: UserPlus,
                visible: hasAcademics,
                href: students.create?.().url ?? students.index().url,
            },
            {
                id: "add-staff",
                label: "Add new Staff",
                icon: UserCog,
                visible: true,
                href: staff.create?.().url ?? staff.index().url,
            },
            {
                id: "payment",
                label: "Record payment",
                icon: CreditCard,
                visible: hasFinance,
                href: payments.create?.().url ?? payments.index().url,
            },
            {
                id: "export",
                label: "Export PDF",
                icon: Download,
                visible: true,
                onClick: () => {
                    void exportDashboardPdf();
                },
                disabled: !hasAnyExportData,
            },
        ],
        [hasAcademics, hasFinance, exportDashboardPdf, hasAnyExportData],
    );

    const visibleActions = useMemo(
        () => quickActions.filter((a) => a.visible),
        [quickActions],
    );

    const handleQuickAction = useCallback(
        (action: QuickActionItem) => {
            if (action.disabled) return;

            if (typeof action.onClick === "function") {
                action.onClick();
                return;
            }

            if (typeof onQuickAction === "function") {
                onQuickAction(action.id);
                return;
            }

            if (action.href) {
                nav(action.href);
            }
        },
        [onQuickAction, nav],
    );

    const salutationFooter = (
        <>
            {hasAcademics && (
                <SalutationFooterItem>
                    {is_tertiary_level
                        ? `${stats.programmes ?? 0} programmes · ${stats.courses ?? 0} courses`
                        : `${stats.classes ?? 0} classes · ${stats.streams ?? 0} streams`}
                </SalutationFooterItem>
            )}
            {hasExams && (
                <SalutationFooterItem separator={hasAcademics}>
                    {stats.exams} active exams
                </SalutationFooterItem>
            )}
            {hasFinance && (
                <SalutationFooterItem separator={hasAcademics || hasExams}>
                    {formatMoney(finance.outstanding, currencySymbol)}{" "}
                    outstanding
                </SalutationFooterItem>
            )}
        </>
    );

    const salutationSummary = (
        <>
            {institution.name}
            {hasAcademics && (
                <>
                    {" "}
                    has {stats.active_students.toLocaleString()} active students
                    (+{stats.new_this_month} new this month)
                </>
            )}
            {finance.available
                ? `, ${breakdown.overdue_count} overdue ${breakdown.overdue_count === 1 ? "invoice" : "invoices"}`
                : ""}
            , and {alerts.length} active{" "}
            {alerts.length === 1 ? "alert" : "alerts"}.
        </>
    );

    return (
        <DashboardShell
            institution={institution}
            user={user}
            institution_folder={institution_folder}
            role={role}
            title="Admin dashboard"
            subtitle={[currentPeriod?.name, currentYear?.name]
                .filter(Boolean)
                .join(" · ")}
        >
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-8 flex flex-col gap-4">
                    <SalutationCard
                        userName={user.name}
                        institutionName={institution.name}
                        bannerUrl={institution.banner_url}
                        meta={[
                            currentPeriod?.name,
                            currentYear?.name,
                            user.role_label,
                        ]}
                        summary={salutationSummary}
                        footer={salutationFooter}
                    />
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-stretch">
                        {visibleActions.map((action) => {
                            const Icon = action.icon;
                            return (
                                <button
                                    key={action.id}
                                    type="button"
                                    disabled={action.disabled}
                                    onClick={() => handleQuickAction(action)}
                                    className="flex h-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 py-3 text-xs font-medium text-card-foreground hover:border-primary hover:text-primary transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-card-foreground"
                                >
                                    <Icon className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">
                                        {action.label}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
                <div className="lg:col-span-4 flex">
                    <div className="w-full">
                        <MiniCalendar events={events} todayIso={todayIso} />
                    </div>
                </div>
            </section>

            {statCards.length > 0 && (
                <StatsCards data={statCards} cols={4} staggerDelay={0.06} />
            )}

            {hasFinance && (
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <div className="lg:col-span-7 border border-border rounded-xl bg-card p-6 flex flex-col">
                        <div className="flex items-start justify-between gap-4 mb-4">
                            <div className="min-w-0">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Fee collection trend
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Collected vs invoiced over the last 6 months
                                    {currencyCode ? ` (${currencyCode})` : ""}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => nav(feeInvoices.index().url)}
                                className="text-xs font-medium text-primary hover:underline whitespace-nowrap shrink-0"
                            >
                                Open ledger
                            </button>
                        </div>
                        <div className="flex-1 flex items-end">
                            <FeeCollectionAreaLineChart
                                data={feeTrend}
                                currencySymbol={currencySymbol}
                            />
                        </div>
                    </div>

                    <div className="lg:col-span-5 border border-border rounded-xl bg-card p-6 flex flex-col justify-between">
                        <div>
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Outstanding breakdown
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Invoice status buckets
                                    </p>
                                </div>
                                <span className="font-mono text-sm font-semibold tabular-nums text-foreground shrink-0">
                                    {formatMoney(
                                        breakdown.total_outstanding,
                                        currencySymbol,
                                    )}
                                </span>
                            </div>
                            <div className="mt-6 space-y-5">
                                {[
                                    {
                                        label: "Overdue",
                                        amount: breakdown.overdue_amount,
                                        count: breakdown.overdue_count,
                                        barClass: "bg-destructive",
                                    },
                                    {
                                        label: "Partially paid",
                                        amount: breakdown.partially_paid,
                                        count: breakdown.partially_paid_count,
                                        barClass: "bg-accent",
                                    },
                                    {
                                        label: "Unpaid issued",
                                        amount: breakdown.unpaid_issued,
                                        count: breakdown.unpaid_issued_count,
                                        barClass: "bg-primary",
                                    },
                                ].map((bucket) => {
                                    const share =
                                        breakdown.total_outstanding > 0
                                            ? Math.round(
                                                  (bucket.amount /
                                                      breakdown.total_outstanding) *
                                                      100,
                                              )
                                            : 0;
                                    return (
                                        <div
                                            key={bucket.label}
                                            className="space-y-1.5"
                                        >
                                            <div className="flex items-center justify-between gap-3 text-xs leading-tight">
                                                <span className="font-medium text-foreground min-w-0 truncate">
                                                    {bucket.label}
                                                    <span className="text-muted-foreground font-normal">
                                                        {" "}
                                                        · {bucket.count}{" "}
                                                        {bucket.count === 1
                                                            ? "invoice"
                                                            : "invoices"}
                                                    </span>
                                                </span>
                                                <span className="font-mono tabular-nums text-foreground shrink-0">
                                                    {formatMoney(
                                                        bucket.amount,
                                                        currencySymbol,
                                                    )}
                                                    <span className="text-muted-foreground ml-1.5">
                                                        {share}%
                                                    </span>
                                                </span>
                                            </div>
                                            <div className="h-2 w-full rounded-[3px] bg-muted overflow-hidden">
                                                <div
                                                    className={`h-full rounded-[3px] ${bucket.barClass}`}
                                                    style={{
                                                        width: `${share}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                        <div className="mt-6 pt-4 border-t border-border flex items-center justify-between gap-3 text-xs">
                            <span className="text-muted-foreground font-mono tabular-nums truncate">
                                Invoiced:{" "}
                                {formatMoney(finance.invoiced, currencySymbol)}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    nav(
                                        feeInvoices.index({
                                            query: { status: "overdue" },
                                        }).url,
                                    )
                                }
                                className="font-medium text-primary hover:underline whitespace-nowrap shrink-0"
                            >
                                Review overdue
                            </button>
                        </div>
                    </div>
                </section>
            )}

            {hasAcademics && (
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                    <div className="lg:col-span-8 border border-border rounded-xl bg-card p-6 flex flex-col">
                        <div className="flex items-start justify-between gap-4 mb-4">
                            <div className="min-w-0">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Enrolment trend
                                </h2>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    Monthly student registrations
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => nav(students.index().url)}
                                className="text-xs font-medium text-primary hover:underline whitespace-nowrap shrink-0"
                            >
                                Student directory
                            </button>
                        </div>
                        <div className="flex-1 flex items-end">
                            <EnrollmentBarChart data={enrolmentTrend} />
                        </div>
                    </div>
                    <div className="lg:col-span-4 border border-border rounded-xl bg-card p-6 flex flex-col justify-between">
                        <div className="mb-4">
                            <h2 className="text-sm font-semibold text-foreground">
                                Gender-based enrolment
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Active student distribution
                            </p>
                        </div>
                        <GenderPieChart breakdown={genderBreakdown} />
                    </div>
                </section>
            )}

            {hasFinance && (
                <section className="border border-border rounded-xl bg-card overflow-hidden">
                    <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-border">
                        <div className="min-w-0">
                            <h2 className="text-sm font-semibold text-foreground">
                                Recent fee payments
                            </h2>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Latest confirmed payments
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => nav(payments.index().url)}
                            className="text-xs font-medium text-primary hover:underline whitespace-nowrap shrink-0"
                        >
                            Full fee ledger
                        </button>
                    </div>

                    <DataTable<RecentPaymentProp, PaymentFilters>
                        className="rounded-none border-0"
                        paginator={paymentPaginator}
                        filters={paymentFilters}
                        columns={paymentColumns}
                        routeAction={PAYMENT_ROUTE_ACTION}
                        rowKey={(pay) => pay.id}
                        density="compact"
                        verticalAlign="middle"
                        defaultSort="paid_at"
                        defaultDir="desc"
                        pageSizeOptions={[5, 10, 25]}
                        showSearch={false}
                        showFilters={
                            recentPayments.length > 0 &&
                            availableMethods.length > 1
                        }
                        emptyIcon={Receipt}
                        emptyTitle="No fee payments recorded yet."
                        emptyDescription="Confirmed payments will appear here automatically once recorded."
                        toolbar={
                            availableMethods.length > 1 ? (
                                <Select
                                    value={paymentFilters.method || "all"}
                                    onValueChange={(value) =>
                                        setPaymentFilters((prev) => ({
                                            ...prev,
                                            method:
                                                value === "all" ? "" : value,
                                            page: 1,
                                        }))
                                    }
                                >
                                    <SelectTrigger className="h-9 w-[160px] border-border bg-background text-xs">
                                        <SelectValue placeholder="All methods" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem
                                            value="all"
                                            className="text-xs"
                                        >
                                            All methods
                                        </SelectItem>
                                        {availableMethods.map((method) => (
                                            <SelectItem
                                                key={method}
                                                value={method}
                                                className="text-xs"
                                            >
                                                {formatPaymentMethod(method)}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            ) : undefined
                        }
                        actions={(pay) => (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="View receipt"
                                aria-label={`View receipt ${pay.receipt_number}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    nav(
                                        payments.index({
                                            query: {
                                                search: pay.receipt_number,
                                            },
                                        }).url,
                                        { preserveState: true },
                                    );
                                }}
                            >
                                <Eye className="h-4 w-4" />
                            </Button>
                        )}
                        onRowClick={(pay) =>
                            nav(
                                payments.index({
                                    query: { search: pay.receipt_number },
                                }).url,
                                { preserveState: true },
                            )
                        }
                        onChange={(patch) =>
                            setPaymentFilters((prev) => ({
                                ...prev,
                                ...patch,
                                method:
                                    "method" in patch
                                        ? String(patch.method ?? "")
                                        : patch.search === "" &&
                                            patch.sort === "paid_at" &&
                                            patch.dir === "desc"
                                          ? ""
                                          : prev.method,
                                page: Number(patch.page) || 1,
                            }))
                        }
                        onPageChange={(page) =>
                            setPaymentFilters((prev) => ({ ...prev, page }))
                        }
                    />
                </section>
            )}

            {alerts.length > 0 && (
                <section className="border border-border rounded-xl bg-card overflow-hidden">
                    <div className="px-6 py-4 border-b border-border">
                        <h2 className="text-sm font-semibold text-foreground">
                            Action alerts
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            Items requiring attention
                        </p>
                    </div>
                    <div className="divide-y divide-border">
                        {alerts.map((alert) => (
                            <div
                                key={`${alert.title}-${alert.href}`}
                                className="px-6 py-3.5 flex items-center justify-between gap-4"
                            >
                                <div className="flex items-start gap-3 min-w-0">
                                    <AlertCircle
                                        className={`w-4 h-4 mt-0.5 shrink-0 ${ALERT_TONE[alert.type]}`}
                                    />
                                    <div className="min-w-0">
                                        <div className="text-sm font-medium text-foreground truncate">
                                            {alert.title}
                                        </div>
                                        <div className="text-xs text-muted-foreground break-words">
                                            {alert.message}
                                        </div>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => nav(alert.href)}
                                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline whitespace-nowrap shrink-0"
                                >
                                    Open
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </DashboardShell>
    );
}

AdminDashboardView.layout = {
    breadcrumbs: [{ title: "Dashboard", href: "/dashboard" }],
};
