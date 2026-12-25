// resources/js/Pages/tenant/finance/refunds/show.tsx
import { Head, Link, router, usePage } from "@inertiajs/react";
import { useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    Ban,
    BookOpen,
    CheckCircle2,
    CircleDollarSign,
    Clock,
    FileText,
    Info,
    Send,
    Undo2,
    XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { StatsCards } from "@/components/stats-card";
import { Button } from "@/components/ui/button";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

import {
    index as refundsIndex,
    approve as refundsApprove,
    reject as refundsReject,
    process as refundsProcess,
    cancel as refundsCancel,
} from "@/routes/refunds";

import type { Refund } from "@/types/finance";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

interface Props {
    refund: Refund;
    can: {
        approve: boolean;
        reject: boolean;
        process: boolean;
        cancel: boolean;
    };
}

type RefundTab = "workflow" | "notes" | "details";

/* -------------------------------------------------------------------------- */
/* Constants & Helpers                                                        */
/* -------------------------------------------------------------------------- */

const STATUS_META: Record<
    string,
    { label: string; dot: string; text: string }
> = {
    pending: {
        label: "Pending",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
    approved: {
        label: "Approved",
        dot: "bg-sky-600",
        text: "text-sky-700 dark:text-sky-400",
    },
    processed: {
        label: "Processed",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    rejected: {
        label: "Rejected",
        dot: "bg-rose-600",
        text: "text-rose-700 dark:text-rose-400",
    },
    cancelled: {
        label: "Cancelled",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    },
    draft: {
        label: "Draft",
        dot: "bg-amber-500",
        text: "text-amber-700 dark:text-amber-400",
    },
    posted: {
        label: "Posted",
        dot: "bg-emerald-600",
        text: "text-emerald-700 dark:text-emerald-400",
    },
    reversed: {
        label: "Reversed",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    },
};

const METHOD_LABELS: Record<string, string> = {
    cash: "Cash",
    mpesa: "M-Pesa",
    kcb: "KCB Bank",
    equity: "Equity Bank",
    bank_transfer: "Bank Transfer",
    cheque: "Cheque",
    card: "Card",
    other: "Other",
};

function toNumber(value: number | string | null | undefined): number {
    if (value === null || value === undefined) return 0;
    const n = typeof value === "string" ? Number(value) : value;
    return Number.isFinite(n) ? n : 0;
}

function formatMoney(value: number | string | null | undefined): string {
    return toNumber(value).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function formatDate(value: string | null | undefined): string {
    if (!value) return "—";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function methodLabel(code: string): string {
    return (
        METHOD_LABELS[code] ??
        String(code ?? "")
            .replace(/[_-]+/g, " ")
            .replace(/w/g, (c) => c.toUpperCase())
    );
}

/** Unboxed status dot indicator (zero-pill hairline convention) */
function StatusIndicator({ status }: { status: string }) {
    const key = String(status ?? "").toLowerCase();
    const meta = STATUS_META[key] ?? {
        label: key
            ? key.replace(/[_-]+/g, " ").replace(/w/g, (c) => c.toUpperCase())
            : "Unknown",
        dot: "bg-muted-foreground/60",
        text: "text-muted-foreground",
    };

    return (
        <span
            className={cn(
                "inline-flex items-center gap-1.5 text-xs font-medium",
                meta.text,
            )}
        >
            <span
                className={cn("h-1.5 w-1.5 shrink-0 rounded-full", meta.dot)}
                aria-hidden="true"
            />
            {meta.label}
        </span>
    );
}

/* -------------------------------------------------------------------------- */
/* Page Component                                                             */
/* -------------------------------------------------------------------------- */

export default function RefundShow({ refund, can }: Props) {
    const { flash } = usePage<{
        flash?: {
            toast?: {
                type?: "success" | "error" | "warning" | "info";
                message?: string;
            } | null;
        } | null;
    }>().props;

    const [activeTab, setActiveTab] = useState<RefundTab>("workflow");
    const [approveOpen, setApproveOpen] = useState(false);
    const [approving, setApproving] = useState(false);
    const [rejectOpen, setRejectOpen] = useState(false);
    const [rejecting, setRejecting] = useState(false);
    const [processOpen, setProcessOpen] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    useEffect(() => {
        const n = flash?.toast;
        if (!n?.message) return;
        switch (n.type) {
            case "success":
                toast.success(n.message);
                break;
            case "warning":
                toast.warning(n.message);
                break;
            case "info":
                toast.info(n.message);
                break;
            default:
                toast.error(n.message);
        }
    }, [flash?.toast]);

    const amount = toNumber(refund.amount);
    const creditBalance = refund.credit ? toNumber(refund.credit.balance) : 0;
    const statusKey = String(refund.status ?? "").toLowerCase();
    const isTerminalNegative =
        statusKey === "rejected" || statusKey === "cancelled";
    const isOpen = statusKey === "pending" || statusKey === "approved";
    const projectedBalance = Math.max(0, creditBalance - amount);
    const hasWorkflowActions =
        can.approve || can.reject || can.process || can.cancel;

    /* ---------- Lifecycle Stepper ---------- */

    const timelineSteps = useMemo(() => {
        const approvedDone =
            statusKey === "approved" ||
            statusKey === "processed" ||
            Boolean(refund.approved_at);
        const processedDone =
            statusKey === "processed" || Boolean(refund.processed_at);

        return [
            {
                key: "requested",
                label: "Requested",
                date: formatDate(refund.created_at),
                state: "done" as const,
                detail: `${refund.currency} ${formatMoney(amount)} via ${methodLabel(refund.refund_method)}`,
            },
            {
                key: "approved",
                label: isTerminalNegative
                    ? statusKey === "rejected"
                        ? "Rejected"
                        : "Cancelled"
                    : "Approved",
                date: approvedDone
                    ? formatDate(refund.approved_at)
                    : isTerminalNegative
                      ? "Closed"
                      : "Awaiting review",
                state: isTerminalNegative
                    ? ("stopped" as const)
                    : approvedDone
                      ? ("done" as const)
                      : ("current" as const),
                detail: isTerminalNegative
                    ? "No funds were deducted from the student credit."
                    : approvedDone
                      ? "Cleared for payout processing."
                      : "Pending finance approval before disbursement.",
            },
            {
                key: "processed",
                label: "Processed",
                date: processedDone
                    ? formatDate(refund.processed_at)
                    : statusKey === "approved"
                      ? "Ready to disburse"
                      : "—",
                state: processedDone
                    ? ("done" as const)
                    : statusKey === "approved"
                      ? ("current" as const)
                      : ("upcoming" as const),
                detail: processedDone
                    ? "Student credit balance updated and payout completed."
                    : statusKey === "approved"
                      ? "Process to finalize payout and deduct credit balance."
                      : "Completed after approval and payout confirmation.",
            },
        ];
    }, [
        statusKey,
        refund.created_at,
        refund.approved_at,
        refund.processed_at,
        refund.currency,
        refund.refund_method,
        amount,
        isTerminalNegative,
    ]);

    /* ---------- KPI Cards ---------- */

    const stats = useMemo(
        () => [
            {
                id: "amount",
                title: "Amount",
                icon: CircleDollarSign,
                value: `${refund.currency} ${formatMoney(amount)}`,
                hint: refund.refund_number,
                accent: true,
            },
            {
                id: "method",
                title: "Method",
                icon: FileText,
                value: methodLabel(refund.refund_method),
                hint: refund.reference_number ?? "No reference",
            },
            {
                id: "credit",
                title: "Source credit",
                icon: Undo2,
                value: refund.credit?.credit_number ?? "—",
                hint: refund.credit
                    ? `Balance ${refund.currency} ${formatMoney(creditBalance)}`
                    : "Not linked",
            },
            {
                id: "processed",
                title: "Processed",
                icon: CheckCircle2,
                value: formatDate(refund.processed_at),
                hint: refund.approved_at
                    ? `Approved ${formatDate(refund.approved_at)}`
                    : (STATUS_META[statusKey]?.label ?? "Pending"),
                tone:
                    statusKey === "processed"
                        ? ("success" as const)
                        : undefined,
            },
        ],
        [
            refund.currency,
            refund.refund_number,
            refund.refund_method,
            refund.reference_number,
            refund.credit,
            refund.processed_at,
            refund.approved_at,
            amount,
            creditBalance,
            statusKey,
        ],
    );

    const tabs: {
        id: RefundTab;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
    }[] = [
        { id: "workflow", label: "Workflow", icon: Clock },
        { id: "notes", label: "Reason & Notes", icon: FileText },
        { id: "details", label: "Details", icon: Info },
    ];

    /* ---------- Mutation Handlers ---------- */

    const confirmApprove = () => {
        if (approving) return;
        setApproving(true);
        router.post(
            refundsApprove.url(refund.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setApproveOpen(false),
                onFinish: () => setApproving(false),
            },
        );
    };

    const confirmReject = () => {
        if (rejecting) return;
        setRejecting(true);
        router.post(
            refundsReject.url(refund.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setRejectOpen(false),
                onFinish: () => setRejecting(false),
            },
        );
    };

    const confirmProcess = () => {
        if (processing) return;
        setProcessing(true);
        router.post(
            refundsProcess.url(refund.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setProcessOpen(false),
                onFinish: () => setProcessing(false),
            },
        );
    };

    const confirmCancel = () => {
        if (cancelling) return;
        setCancelling(true);
        router.post(
            refundsCancel.url(refund.id),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setCancelOpen(false),
                onFinish: () => setCancelling(false),
            },
        );
    };

    return (
        <>
            <Head title={refund.refund_number} />

            <div className="mx-auto w-full max-w-5xl space-y-5 p-4 md:p-6">
                <PageHeader
                    title={refund.refund_number}
                    icon={
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                            <Undo2 className="h-5 w-5" />
                        </div>
                    }
                    meta={
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                            <span>
                                {refund.student?.full_name ??
                                    refund.student?.admission_number ??
                                    "—"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <StatusIndicator status={refund.status} />
                            <span aria-hidden="true">·</span>
                            <span>{methodLabel(refund.refund_method)}</span>
                        </div>
                    }
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                                <Link href={refundsIndex().url}>
                                    <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
                                    Back
                                </Link>
                            </Button>

                            {can.approve && (
                                <Button
                                    size="sm"
                                    className="bg-sky-600 text-white hover:bg-sky-600/90"
                                    onClick={() => setApproveOpen(true)}
                                >
                                    <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                    Approve
                                </Button>
                            )}

                            {can.process && (
                                <Button
                                    size="sm"
                                    className="bg-emerald-600 text-white hover:bg-emerald-600/90"
                                    onClick={() => setProcessOpen(true)}
                                >
                                    <Send className="mr-1.5 h-3.5 w-3.5" />
                                    Process
                                </Button>
                            )}

                            {can.reject && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setRejectOpen(true)}
                                >
                                    <XCircle className="mr-1.5 h-3.5 w-3.5" />
                                    Reject
                                </Button>
                            )}

                            {can.cancel && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() => setCancelOpen(true)}
                                >
                                    <Ban className="mr-1.5 h-3.5 w-3.5" />
                                    Cancel
                                </Button>
                            )}
                        </div>
                    }
                />

                {/* Row 1: 4 KPI Cards */}
                <StatsCards data={stats} cols={4} />

                {/* Row 2: Tab Bar + Content Panels */}
                <div className="space-y-4">
                    <div
                        className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/40 p-1"
                        role="tablist"
                        aria-label="Refund sections"
                    >
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    id={`refund-tab-${tab.id}`}
                                    aria-selected={isActive}
                                    aria-controls={`refund-panel-${tab.id}`}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors",
                                        isActive
                                            ? "border border-border/80 bg-card text-foreground shadow-xs"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon
                                        className="h-3.5 w-3.5 shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* Tab: Workflow */}
                    {activeTab === "workflow" && (
                        <section
                            id="refund-panel-workflow"
                            role="tabpanel"
                            aria-labelledby="refund-tab-workflow"
                            className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12"
                        >
                            {/* Lifecycle Stepper */}
                            <div className="flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card lg:col-span-7">
                                <div className="border-b border-border px-6 py-4">
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Approval & payout timeline
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Current lifecycle status for{" "}
                                        {refund.refund_number}
                                    </p>
                                </div>

                                <ol className="divide-y divide-border/70">
                                    {timelineSteps.map((step, idx) => (
                                        <li
                                            key={step.key}
                                            className="flex items-start gap-4 px-6 py-4"
                                        >
                                            <div className="mt-0.5 flex flex-col items-center">
                                                <span
                                                    className={cn(
                                                        "flex h-7 w-7 items-center justify-center rounded-full border font-mono text-[11px] font-semibold",
                                                        step.state === "done"
                                                            ? "border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400"
                                                            : step.state ===
                                                                "stopped"
                                                              ? "border-rose-600/30 bg-rose-600/10 text-rose-700 dark:text-rose-400"
                                                              : step.state ===
                                                                  "current"
                                                                ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                                                                : "border-border bg-muted/40 text-muted-foreground",
                                                    )}
                                                >
                                                    {step.state === "done" ? (
                                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                                    ) : step.state ===
                                                      "stopped" ? (
                                                        <XCircle className="h-3.5 w-3.5" />
                                                    ) : (
                                                        String(
                                                            idx + 1,
                                                        ).padStart(2, "0")
                                                    )}
                                                </span>
                                            </div>
                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span className="text-sm font-semibold text-foreground">
                                                        {step.label}
                                                    </span>
                                                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                                                        {step.date}
                                                    </span>
                                                </div>
                                                <p className="text-xs leading-relaxed text-muted-foreground">
                                                    {step.detail}
                                                </p>
                                            </div>
                                        </li>
                                    ))}
                                </ol>

                                {hasWorkflowActions && (
                                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-muted/30 px-6 py-3">
                                        {can.reject && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                onClick={() =>
                                                    setRejectOpen(true)
                                                }
                                            >
                                                <XCircle className="mr-1.5 h-3.5 w-3.5" />
                                                Reject
                                            </Button>
                                        )}
                                        {can.cancel && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                                onClick={() =>
                                                    setCancelOpen(true)
                                                }
                                            >
                                                <Ban className="mr-1.5 h-3.5 w-3.5" />
                                                Cancel
                                            </Button>
                                        )}
                                        {can.approve && (
                                            <Button
                                                size="sm"
                                                className="bg-sky-600 text-white hover:bg-sky-600/90"
                                                onClick={() =>
                                                    setApproveOpen(true)
                                                }
                                            >
                                                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                                                Approve refund
                                            </Button>
                                        )}
                                        {can.process && (
                                            <Button
                                                size="sm"
                                                className="bg-emerald-600 text-white hover:bg-emerald-600/90"
                                                onClick={() =>
                                                    setProcessOpen(true)
                                                }
                                            >
                                                <Send className="mr-1.5 h-3.5 w-3.5" />
                                                Process payout
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Payout & Credit Impact Ledger */}
                            <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-6 lg:col-span-5">
                                <div>
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                        <Undo2 className="h-4 w-4 text-primary" />
                                        Payout summary
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        {refund.financial_account?.name ??
                                            "Account not specified"}
                                    </p>
                                </div>

                                <div className="space-y-2.5 text-sm">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-muted-foreground">
                                            Source credit
                                        </span>
                                        {refund.credit ? (
                                            <Link
                                                href={`/student-credits/${refund.credit.id}`}
                                                className="font-mono text-xs font-medium text-primary hover:underline"
                                            >
                                                {refund.credit.credit_number}
                                            </Link>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">
                                                —
                                            </span>
                                        )}
                                    </div>

                                    {refund.credit && (
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-muted-foreground">
                                                Current credit balance
                                            </span>
                                            <span className="font-mono text-xs tabular-nums text-foreground">
                                                {refund.currency}{" "}
                                                {formatMoney(creditBalance)}
                                            </span>
                                        </div>
                                    )}

                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-muted-foreground">
                                            Refund amount
                                        </span>
                                        <span className="font-mono text-xs font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                                            {refund.currency}{" "}
                                            {formatMoney(amount)}
                                        </span>
                                    </div>

                                    {refund.credit && isOpen && (
                                        <div className="flex items-center justify-between gap-3 border-t border-border pt-2.5 font-semibold">
                                            <span className="text-xs text-muted-foreground">
                                                Projected balance
                                            </span>
                                            <span className="font-mono text-sm tabular-nums text-foreground">
                                                {refund.currency}{" "}
                                                {formatMoney(projectedBalance)}
                                            </span>
                                        </div>
                                    )}

                                    {statusKey === "processed" && (
                                        <div className="flex items-center justify-between gap-3 border-t border-border pt-2.5">
                                            <span className="text-xs text-muted-foreground">
                                                Status
                                            </span>
                                            <StatusIndicator status="processed" />
                                        </div>
                                    )}
                                </div>

                                <div className="border-t border-border pt-3 text-xs text-muted-foreground">
                                    <span className="font-medium text-foreground">
                                        Reason:{" "}
                                    </span>
                                    <span className="line-clamp-2">
                                        {refund.reason || "—"}
                                    </span>
                                </div>
                            </div>
                        </section>
                    )}

                    {/* Tab: Reason & Notes */}
                    {activeTab === "notes" && (
                        <section
                            id="refund-panel-notes"
                            role="tabpanel"
                            aria-labelledby="refund-tab-notes"
                            className="grid grid-cols-1 gap-5 md:grid-cols-2"
                        >
                            <div className="rounded-xl border border-border bg-card p-6">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Refund reason
                                </h2>
                                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                                    {refund.reason?.trim()
                                        ? refund.reason
                                        : "No refund reason was provided."}
                                </p>
                            </div>

                            <div className="rounded-xl border border-border bg-card p-6">
                                <h2 className="text-sm font-semibold text-foreground">
                                    Internal notes
                                </h2>
                                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                                    {refund.notes?.trim()
                                        ? refund.notes
                                        : "No internal notes were recorded for this refund."}
                                </p>
                            </div>
                        </section>
                    )}

                    {/* Tab: Details */}
                    {activeTab === "details" && (
                        <section
                            id="refund-panel-details"
                            role="tabpanel"
                            aria-labelledby="refund-tab-details"
                            className="space-y-5"
                        >
                            <div className="overflow-hidden rounded-xl border border-border bg-card">
                                <div className="border-b border-border px-6 py-4">
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Refund record details
                                    </h2>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        Student, disbursement account,
                                        reference, and audit timestamps
                                    </p>
                                </div>

                                <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-3">
                                    <div className="border-b border-border px-6 py-4 sm:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Student
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium text-foreground">
                                            {refund.student?.full_name ??
                                                refund.student
                                                    ?.admission_number ??
                                                "—"}
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4 lg:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Admission number
                                        </dt>
                                        <dd className="mt-1 font-mono text-sm font-medium text-foreground">
                                            {refund.student?.admission_number ??
                                                "—"}
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4 sm:border-r lg:border-r-0">
                                        <dt className="text-xs text-muted-foreground">
                                            Status
                                        </dt>
                                        <dd className="mt-1.5">
                                            <StatusIndicator
                                                status={refund.status}
                                            />
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4 lg:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Financial account
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium text-foreground">
                                            {refund.financial_account?.name ??
                                                "—"}
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4 sm:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Method
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium text-foreground">
                                            {methodLabel(refund.refund_method)}
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4">
                                        <dt className="text-xs text-muted-foreground">
                                            Reference number
                                        </dt>
                                        <dd className="mt-1 font-mono text-sm font-medium text-foreground">
                                            {refund.reference_number ?? "—"}
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4 sm:border-b-0 sm:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Source credit
                                        </dt>
                                        <dd className="mt-1">
                                            {refund.credit ? (
                                                <Link
                                                    href={`/student-credits/${refund.credit.id}`}
                                                    className="font-mono text-sm font-medium text-primary hover:underline"
                                                >
                                                    {
                                                        refund.credit
                                                            .credit_number
                                                    }
                                                </Link>
                                            ) : (
                                                <span className="text-sm text-muted-foreground">
                                                    —
                                                </span>
                                            )}
                                        </dd>
                                    </div>
                                    <div className="border-b border-border px-6 py-4 sm:border-b-0 lg:border-r">
                                        <dt className="text-xs text-muted-foreground">
                                            Created
                                        </dt>
                                        <dd className="mt-1 text-sm font-medium tabular-nums text-foreground">
                                            {formatDate(refund.created_at)}
                                        </dd>
                                    </div>
                                    <div className="px-6 py-4">
                                        <dt className="text-xs text-muted-foreground">
                                            Approved / Processed
                                        </dt>
                                        <dd className="mt-1 text-xs font-medium tabular-nums text-foreground">
                                            {formatDate(refund.approved_at)} ·{" "}
                                            {formatDate(refund.processed_at)}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            {/* Journal Entry */}
                            <div className="overflow-hidden rounded-xl border border-border bg-card">
                                <div className="flex items-center gap-2 border-b border-border px-6 py-4">
                                    <BookOpen className="h-4 w-4 text-primary" />
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Journal entry
                                    </h2>
                                </div>
                                <div className="px-6 py-4">
                                    {refund.journal_entry ? (
                                        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                                            <div>
                                                <div className="text-xs text-muted-foreground">
                                                    Entry number
                                                </div>
                                                <div className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                                                    {
                                                        refund.journal_entry
                                                            .entry_number
                                                    }
                                                </div>
                                            </div>
                                            <StatusIndicator
                                                status={
                                                    refund.journal_entry.status
                                                }
                                            />
                                        </div>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            No accounting journal entry has been
                                            linked to this refund yet.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </section>
                    )}
                </div>
            </div>

            {/* Approve Dialog */}
            <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Approve refund?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to approve refund{" "}
                            <strong>{refund.refund_number}</strong> for{" "}
                            <strong>
                                {refund.currency} {formatMoney(amount)}
                            </strong>
                            . It will still need to be processed.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={approving}>
                            Go Back
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmApprove();
                            }}
                            disabled={approving}
                            className="bg-sky-600 text-white hover:bg-sky-600/90"
                        >
                            {approving ? "Approving..." : "Approve Refund"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Reject Dialog */}
            <AlertDialog open={rejectOpen} onOpenChange={setRejectOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Reject refund?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to reject refund{" "}
                            <strong>{refund.refund_number}</strong>. The credit
                            balance will not be affected.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={rejecting}>
                            Keep Refund
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmReject();
                            }}
                            disabled={rejecting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {rejecting ? "Rejecting..." : "Reject Refund"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Process Dialog */}
            <AlertDialog open={processOpen} onOpenChange={setProcessOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Process refund?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to process refund{" "}
                            <strong>{refund.refund_number}</strong>. The
                            student&apos;s credit balance will be reduced by{" "}
                            <strong>
                                {refund.currency} {formatMoney(amount)}
                            </strong>
                            . This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={processing}>
                            Go Back
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmProcess();
                            }}
                            disabled={processing}
                            className="bg-emerald-600 text-white hover:bg-emerald-600/90"
                        >
                            {processing ? "Processing..." : "Process Refund"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Cancel Dialog */}
            <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Cancel refund?</AlertDialogTitle>
                        <AlertDialogDescription>
                            You are about to cancel refund{" "}
                            <strong>{refund.refund_number}</strong>. This cannot
                            be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={cancelling}>
                            Keep Refund
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(e) => {
                                e.preventDefault();
                                confirmCancel();
                            }}
                            disabled={cancelling}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {cancelling ? "Cancelling..." : "Cancel Refund"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

RefundShow.layout = {
    breadcrumbs: [
        { title: "Refunds", href: "/refunds" },
        { title: "Details", href: "#" },
    ],
};
