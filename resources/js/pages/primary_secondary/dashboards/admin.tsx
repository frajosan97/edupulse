import { Head, Link } from "@inertiajs/react";
import { useMemo, type ComponentType } from "react";
import {
    GraduationCap,
    Users,
    School,
    BookOpen,
    ClipboardList,
    Wallet,
    AlertTriangle,
    TrendingUp,
    Layers,
    BookMarked,
    Receipt,
    CreditCard,
    CalendarDays,
    ArrowRight,
    Info,
    ShieldAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { StatsCards, type StatCardData } from "@/components/stats-card";
import Section from "@/components/section";
import {
    BarTrend,
    AreaLineChart,
    PieChart,
} from "@/components/dashboard/charts";
import {
    cn,
    formatCurrency,
    formatDate,
    formatTime,
    humanize,
} from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Props                                                                      */
/* -------------------------------------------------------------------------- */

interface AlertItem {
    type: "warning" | "info" | "danger";
    title: string;
    message: string;
    href: string;
}

interface PaymentRow {
    id: number;
    receipt_number: string;
    student: string;
    amount: number;
    method: string;
    paid_at: string;
}

interface OutstandingBreakdown {
    total_outstanding: number;
    overdue_amount: number;
    overdue_count: number;
    partially_paid: number;
    partially_paid_count: number;
    unpaid_issued: number;
    unpaid_issued_count: number;
}

interface Props {
    user: {
        name: string;
        email: string;
        avatar_url: string | null;
        role_label: string | null;
    };
    institution: {
        name: string;
        type: string;
        logo_url: string | null;
        banner_url: string | null;
    };
    modules: Record<string, boolean>;
    is_school_level: boolean;
    is_tertiary_level: boolean;

    stats: Record<string, number>;
    finance: {
        invoiced: number;
        collected: number;
        outstanding: number;
        available?: boolean;
    };
    currentYear?: { id: number; name: string; code: string } | null;
    currentPeriod?: { id: number; name: string; code: string } | null;

    enrolmentTrend: { label: string; value: number }[];
    feeTrend: { label: string; collected: number; invoiced: number }[];
    recentPayments: PaymentRow[];
    genderBreakdown?: Record<string, number>;
    outstandingBreakdown?: Partial<OutstandingBreakdown>;

    alerts: AlertItem[];
}

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

const GENDER_COLORS: Record<string, string> = {
    male: "#3b82f6",
    female: "#ec4899",
    other: "#8b5cf6",
    unknown: "#94a3b8",
};

const SECTION_CARD =
    "rounded-xl border border-sidebar-border/70 p-5 dark:border-sidebar-border";

/* -------------------------------------------------------------------------- */
/* Page                                                                       */
/* -------------------------------------------------------------------------- */

export default function AdminDashboard(props: Props) {
    const {
        user,
        institution,
        modules,
        stats,
        finance,
        currentYear,
        currentPeriod,
        enrolmentTrend,
        feeTrend,
        recentPayments,
        genderBreakdown = {},
        outstandingBreakdown,
        alerts,
        is_school_level,
        is_tertiary_level,
    } = props;

    const hasAcademics = !!modules.academics;
    const hasExams = !!modules.exams;
    const hasFinance = !!modules.finance && finance.available !== false;

    /* ---- Greeting ----------------------------------------------------- */
    const greeting = useMemo(() => {
        const h = new Date().getHours();
        return h < 12
            ? "Good morning"
            : h < 17
              ? "Good afternoon"
              : "Good evening";
    }, []);

    const firstName = user.name?.split(" ")[0] ?? "Admin";

    /* ---- Stat cards ---------------------------------------------------- */
    const statCards: StatCardData[] = useMemo(() => {
        const cards: StatCardData[] = [
            {
                id: "students",
                label: "Students",
                value: String(stats.students ?? 0),
                icon: GraduationCap,
                accent: true,
                hint:
                    stats.active_students !== undefined
                        ? `${stats.active_students} active`
                        : undefined,
            },
            {
                id: "staff",
                label: "Staff",
                value: String(stats.staff ?? 0),
                icon: Users,
                hint:
                    stats.teaching !== undefined
                        ? `${stats.teaching} teaching`
                        : undefined,
            },
        ];

        if (hasAcademics) {
            if (is_school_level) {
                cards.push(
                    {
                        id: "classes",
                        label: "Classes",
                        value: String(stats.classes ?? 0),
                        icon: School,
                    },
                    {
                        id: "subjects",
                        label: "Subjects",
                        value: String(stats.subjects ?? 0),
                        icon: BookOpen,
                    },
                );
            }
            if (is_tertiary_level) {
                cards.push(
                    {
                        id: "programmes",
                        label: "Programmes",
                        value: String(stats.programmes ?? 0),
                        icon: Layers,
                    },
                    {
                        id: "courses",
                        label: "Courses",
                        value: String(stats.courses ?? 0),
                        icon: BookMarked,
                    },
                );
            }
        }

        if (hasExams) {
            cards.push({
                id: "exams",
                label: "Active Exams",
                value: String(stats.exams ?? 0),
                icon: ClipboardList,
            });
        }

        if (hasFinance) {
            cards.push(
                {
                    id: "invoiced",
                    label: "Invoiced",
                    value: formatCurrency(finance.invoiced),
                    icon: Wallet,
                },
                {
                    id: "outstanding",
                    label: "Outstanding",
                    value: formatCurrency(finance.outstanding),
                    icon: AlertTriangle,
                    tone: "warning",
                    accent: true,
                },
                {
                    id: "collected",
                    label: "Collected",
                    value: formatCurrency(finance.collected),
                    icon: TrendingUp,
                    tone: "success",
                },
            );
        }

        return cards;
    }, [
        stats,
        finance,
        hasAcademics,
        hasExams,
        hasFinance,
        is_school_level,
        is_tertiary_level,
    ]);

    /* ---- Gender pie data ---------------------------------------------- */
    const genderData = useMemo(
        () =>
            Object.entries(genderBreakdown)
                .filter(([, v]) => v > 0)
                .map(([key, value]) => ({
                    label: humanize(key),
                    value,
                    color: GENDER_COLORS[key] ?? "#94a3b8",
                })),
        [genderBreakdown],
    );

    /* ---- Quick actions (module-gated) --------------------------------- */
    const quickActions = useMemo(() => {
        const actions: Array<{
            href: string;
            icon: ComponentType<{ className?: string }>;
            label: string;
        }> = [];

        if (hasAcademics) {
            actions.push({
                href: "/students",
                icon: GraduationCap,
                label: "Students",
            });
            actions.push({
                href: is_school_level ? "/classes" : "/programmes",
                icon: is_school_level ? School : Layers,
                label: is_school_level ? "Classes" : "Programmes",
            });
        }
        if (hasExams) {
            actions.push({
                href: "/exams",
                icon: ClipboardList,
                label: "Exams",
            });
        }
        if (hasFinance) {
            actions.push({
                href: "/finance/invoices",
                icon: Receipt,
                label: "Invoices",
            });
            actions.push({
                href: "/finance/payments",
                icon: CreditCard,
                label: "Payments",
            });
        }

        return actions;
    }, [hasAcademics, hasExams, hasFinance, is_school_level]);

    const periodLabel = currentYear
        ? `${currentYear.name}${currentPeriod ? ` · ${currentPeriod.name}` : ""}`
        : "No academic year configured";

    /* ---- Render ------------------------------------------------------- */
    return (
        <>
            <Head title="Admin Dashboard" />
            <div className="mx-auto flex h-full w-full max-w-7xl flex-1 flex-col gap-5 overflow-x-auto p-4 md:p-6">
                {/* Alerts */}
                {alerts.length > 0 && (
                    <div className="grid gap-3 md:grid-cols-2">
                        {alerts.map((a, i) => (
                            <AlertBanner key={i} alert={a} />
                        ))}
                    </div>
                )}

                {/* ────── ROW 1: Salutation + Calendar ────── */}
                <div className="grid gap-4 lg:grid-cols-3">
                    <SalutationCard
                        greeting={greeting}
                        firstName={firstName}
                        institutionName={institution.name}
                        periodLabel={periodLabel}
                        bannerUrl={institution.banner_url}
                        actions={
                            <>
                                {hasAcademics && (
                                    <Button asChild size="sm">
                                        <Link href="/students">
                                            <GraduationCap className="mr-1.5 size-4" />
                                            Manage Students
                                        </Link>
                                    </Button>
                                )}
                                {hasFinance && (
                                    <Button asChild size="sm" variant="outline">
                                        <Link href="/finance/invoices">
                                            <Receipt className="mr-1.5 size-4" />
                                            Invoices
                                        </Link>
                                    </Button>
                                )}
                                {hasExams && (
                                    <Button asChild size="sm" variant="outline">
                                        <Link href="/exams">
                                            <ClipboardList className="mr-1.5 size-4" />
                                            Exams
                                        </Link>
                                    </Button>
                                )}
                            </>
                        }
                    />
                    <CalendarCard />
                </div>

                {/* ────── ROW 2: Quick Actions ────── */}
                {quickActions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Quick actions
                        </span>
                        {quickActions.map((a) => (
                            <QuickActionPill
                                key={a.href}
                                href={a.href}
                                icon={a.icon}
                                label={a.label}
                            />
                        ))}
                    </div>
                )}

                {/* ────── ROW 3: Stat Cards ────── */}
                <StatsCards data={statCards} />

                {/* ────── ROW 4: Fee Collection + Outstanding ────── */}
                {hasFinance &&
                    (feeTrend.length > 0 || outstandingBreakdown) && (
                        <div className="grid gap-4 lg:grid-cols-2">
                            {feeTrend.length > 0 && (
                                <Section
                                    title="Fee Collection Trend"
                                    description="Collected vs invoiced · last 6 months"
                                    size="xs"
                                    columns={1}
                                    elevated
                                    className={SECTION_CARD}
                                >
                                    <AreaLineChart data={feeTrend} />
                                </Section>
                            )}

                            {outstandingBreakdown && (
                                <Section
                                    title="Outstanding Breakdown"
                                    description="Where balances sit right now"
                                    size="xs"
                                    columns={1}
                                    elevated
                                    className={SECTION_CARD}
                                >
                                    <OutstandingPanel
                                        data={outstandingBreakdown}
                                        finance={finance}
                                    />
                                </Section>
                            )}
                        </div>
                    )}

                {/* ────── ROW 5: Enrollment + Gender Pie ────── */}
                {hasAcademics &&
                    (enrolmentTrend.length > 0 || genderData.length > 0) && (
                        <div
                            className={cn(
                                "grid gap-4",
                                genderData.length > 0 &&
                                    enrolmentTrend.length > 0
                                    ? "lg:grid-cols-3"
                                    : "grid-cols-1",
                            )}
                        >
                            {enrolmentTrend.length > 0 && (
                                <Section
                                    title="Enrollment Trend"
                                    description="New students per month"
                                    size="xs"
                                    columns={1}
                                    elevated
                                    className={cn(
                                        SECTION_CARD,
                                        genderData.length > 0 &&
                                            "lg:col-span-2",
                                    )}
                                >
                                    <BarTrend data={enrolmentTrend} />
                                </Section>
                            )}

                            {genderData.length > 0 && (
                                <Section
                                    title="Gender Enrollment"
                                    description="Distribution by gender"
                                    size="xs"
                                    columns={1}
                                    elevated
                                    className={cn(
                                        SECTION_CARD,
                                        "flex flex-col items-center",
                                    )}
                                >
                                    <PieChart data={genderData} />
                                </Section>
                            )}
                        </div>
                    )}

                {/* ────── ROW 6: Recent Fee Payments Table ────── */}
                {hasFinance && recentPayments.length > 0 && (
                    <Section
                        title="Recent Fee Payments"
                        description="Latest transactions across the institution"
                        size="xs"
                        columns={1}
                        elevated
                        className={SECTION_CARD}
                    >
                        <div className="-mt-2 mb-3 flex items-center justify-end">
                            <Link
                                href="/finance/payments"
                                className="text-xs font-medium text-primary hover:underline"
                            >
                                View all →
                            </Link>
                        </div>
                        <RecentPaymentsTable payments={recentPayments} />
                    </Section>
                )}
            </div>
        </>
    );
}

AdminDashboard.layout = {
    breadcrumbs: [{ title: "Admin Dashboard", href: "/" }],
};

/* -------------------------------------------------------------------------- */
/* Salutation Card (with banner image + pattern fallback)                     */
/* -------------------------------------------------------------------------- */

function SalutationCard({
    greeting,
    firstName,
    institutionName,
    periodLabel,
    bannerUrl,
    actions,
}: {
    greeting: string;
    firstName: string;
    institutionName: string;
    periodLabel: string;
    bannerUrl: string | null;
    actions: React.ReactNode;
}) {
    return (
        <section
            className={cn(
                SECTION_CARD,
                "lg:col-span-2 relative flex flex-col justify-between overflow-hidden",
            )}
        >
            {/* Background image or pattern */}
            {bannerUrl ? (
                <>
                    <img
                        src={bannerUrl}
                        alt=""
                        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-background/95 via-background/85 to-background/40 dark:from-background/95 dark:via-background/80 dark:to-background/30" />
                </>
            ) : (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-70"
                    style={{
                        backgroundImage:
                            "radial-gradient(circle at 1px 1px, hsl(var(--primary) / 0.35) 1px, transparent 0), linear-gradient(135deg, hsl(var(--primary) / 0.08) 0%, transparent 55%)",
                        backgroundSize: "14px 14px, 100% 100%",
                    }}
                />
            )}

            <div className="relative">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {greeting}
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">
                    {firstName}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    {institutionName} · {periodLabel}
                </p>
            </div>

            <div className="relative mt-5 flex flex-wrap items-center gap-2">
                {actions}
            </div>
        </section>
    );
}

/* -------------------------------------------------------------------------- */
/* Calendar Card                                                              */
/* -------------------------------------------------------------------------- */

function CalendarCard() {
    const today = new Date();
    const month = today.toLocaleString("en-US", { month: "long" });
    const year = today.getFullYear();
    const day = today.getDate();

    const firstDay = new Date(year, today.getMonth(), 1).getDay();
    const daysInMonth = new Date(year, today.getMonth() + 1, 0).getDate();
    const cells: (number | null)[] = [
        ...Array<null>(firstDay).fill(null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];

    return (
        <section className={cn(SECTION_CARD, "flex flex-col")}>
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <CalendarDays className="size-4 text-primary" />
                    <span className="text-sm font-semibold">
                        {month} {year}
                    </span>
                </div>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-primary">
                    Today
                </span>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-muted-foreground">
                {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                    <div key={i} className="py-1">
                        {d}
                    </div>
                ))}
            </div>

            <div className="grid flex-1 grid-cols-7 gap-1 text-center text-xs">
                {cells.map((d, i) => (
                    <div
                        key={i}
                        className={cn(
                            "flex aspect-square items-center justify-center rounded-md text-[11px] tabular-nums",
                            d === null
                                ? "opacity-0"
                                : d === day
                                  ? "bg-primary font-bold text-primary-foreground"
                                  : "text-muted-foreground hover:bg-muted",
                        )}
                    >
                        {d ?? ""}
                    </div>
                ))}
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">Day {day}</span>
                <span>
                    {today.toLocaleDateString("en-GB", { weekday: "long" })}
                </span>
            </div>
        </section>
    );
}

/* -------------------------------------------------------------------------- */
/* Quick Action Pill                                                          */
/* -------------------------------------------------------------------------- */

function QuickActionPill({
    href,
    icon: Icon,
    label,
}: {
    href: string;
    icon: ComponentType<{ className?: string }>;
    label: string;
}) {
    return (
        <Link
            href={href}
            className="group inline-flex items-center gap-1.5 rounded-full border border-sidebar-border/70 bg-card px-3 py-1.5 text-xs font-medium transition-all hover:border-primary/40 hover:bg-primary/5 dark:border-sidebar-border"
        >
            <Icon className="size-3.5 text-primary" />
            {label}
            <ArrowRight className="size-3 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
        </Link>
    );
}

/* -------------------------------------------------------------------------- */
/* Alert Banner                                                               */
/* -------------------------------------------------------------------------- */

function AlertBanner({ alert }: { alert: AlertItem }) {
    const styles = {
        warning:
            "border-amber-300/60 bg-amber-50 dark:border-amber-700/60 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200",
        info: "border-sky-300/60 bg-sky-50 dark:border-sky-700/60 dark:bg-sky-950/30 text-sky-900 dark:text-sky-200",
        danger: "border-rose-300/60 bg-rose-50 dark:border-rose-700/60 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200",
    } as const;

    const icons: Record<string, ComponentType<{ className?: string }>> = {
        warning: AlertTriangle,
        info: Info,
        danger: ShieldAlert,
    };

    const Icon = icons[alert.type] ?? Info;

    return (
        <Link
            href={alert.href}
            className={cn(
                "group flex items-start gap-3 rounded-xl border p-4 transition-shadow hover:shadow-md",
                styles[alert.type],
            )}
        >
            <Icon className="mt-0.5 size-4 shrink-0" />
            <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{alert.title}</p>
                <p className="mt-0.5 text-xs opacity-90">{alert.message}</p>
            </div>
            <ArrowRight className="mt-0.5 size-4 shrink-0 opacity-40 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
        </Link>
    );
}

/* -------------------------------------------------------------------------- */
/* Outstanding Panel                                                          */
/* -------------------------------------------------------------------------- */

function OutstandingPanel({
    data,
    finance,
}: {
    data: Partial<OutstandingBreakdown>;
    finance: { invoiced: number; collected: number; outstanding: number };
}) {
    const pct =
        finance.invoiced > 0
            ? Math.min(100, (finance.collected / finance.invoiced) * 100)
            : 0;

    const rows = [
        {
            label: "Overdue",
            value: data.overdue_amount ?? 0,
            count: data.overdue_count ?? 0,
            tone: "danger" as const,
        },
        {
            label: "Partially Paid",
            value: data.partially_paid ?? 0,
            count: data.partially_paid_count ?? 0,
            tone: "warning" as const,
        },
        {
            label: "Issued · Unpaid",
            value: data.unpaid_issued ?? 0,
            count: data.unpaid_issued_count ?? 0,
            tone: "default" as const,
        },
    ];

    return (
        <div className="space-y-5">
            <div className="rounded-lg border border-amber-300/60 bg-amber-50/50 p-4 dark:border-amber-700/60 dark:bg-amber-950/20">
                <p className="text-[11px] font-medium uppercase tracking-wider text-amber-700 dark:text-amber-400">
                    Total Outstanding
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
                    {formatCurrency(
                        data.total_outstanding ?? finance.outstanding,
                    )}
                </p>
            </div>

            <ul className="space-y-3">
                {rows.map((r) => (
                    <li
                        key={r.label}
                        className="flex items-center justify-between gap-3"
                    >
                        <div className="flex items-center gap-2">
                            <span
                                className={cn(
                                    "h-2 w-2 rounded-full",
                                    r.tone === "danger" && "bg-rose-500",
                                    r.tone === "warning" && "bg-amber-500",
                                    r.tone === "default" && "bg-sky-500",
                                )}
                            />
                            <span className="text-sm text-muted-foreground">
                                {r.label}
                            </span>
                            <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium tabular-nums">
                                {r.count}
                            </span>
                        </div>
                        <span className="text-sm font-semibold tabular-nums">
                            {formatCurrency(r.value)}
                        </span>
                    </li>
                ))}
            </ul>

            <div className="space-y-2 border-t border-border pt-4">
                <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                        Collection rate
                    </span>
                    <span className="font-semibold tabular-nums">
                        {pct.toFixed(1)}%
                    </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                    />
                </div>
                <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>Collected: {formatCurrency(finance.collected)}</span>
                    <span>Invoiced: {formatCurrency(finance.invoiced)}</span>
                </div>
            </div>
        </div>
    );
}

/* -------------------------------------------------------------------------- */
/* Recent Payments Table                                                      */
/* -------------------------------------------------------------------------- */

function RecentPaymentsTable({ payments }: { payments: PaymentRow[] }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b border-border text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <th className="pb-2 pr-3">Receipt</th>
                        <th className="pb-2 pr-3">Student</th>
                        <th className="pb-2 pr-3">Method</th>
                        <th className="pb-2 pr-3 text-right">Amount</th>
                        <th className="pb-2 text-right">Date & Time</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-border">
                    {payments.map((p) => (
                        <tr
                            key={p.id}
                            className="transition-colors hover:bg-muted/40"
                        >
                            <td className="py-3 pr-3 font-mono text-xs">
                                {p.receipt_number}
                            </td>
                            <td className="py-3 pr-3">
                                <p className="truncate font-medium">
                                    {p.student || "Unknown"}
                                </p>
                            </td>
                            <td className="py-3 pr-3">
                                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium">
                                    {humanize(p.method)}
                                </span>
                            </td>
                            <td className="py-3 pr-3 text-right font-semibold tabular-nums">
                                {formatCurrency(p.amount)}
                            </td>
                            <td className="py-3 text-right text-xs text-muted-foreground">
                                <p>{formatDate(p.paid_at)}</p>
                                <p>{formatTime(p.paid_at)}</p>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
