import { Head, Link, router } from "@inertiajs/react";
import { useState } from "react";
import type { ComponentType } from "react";
import {
    AlertCircle,
    Ban,
    BookOpen,
    Calendar,
    CheckCircle2,
    CircleDollarSign,
    Clock,
    FileText,
    Globe,
    Info,
    Layers,
    LoaderCircle,
    Pause,
    Pencil,
    Play,
    Receipt,
    RotateCcw,
    Sparkles,
    Trash2,
    University,
    XCircle,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

import { PageHeader } from "@/components/page-header";
import { StatsCards, type StatCardData } from "@/components/stats-cards";
import { Badge } from "@/components/ui/badge";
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

import { OverviewTab } from "@/components/partials/tenants/tabs/overview-tab";
import { DomainsTab } from "@/components/partials/tenants/tabs/domains-tab";
import { ModulesTab } from "@/components/partials/tenants/tabs/modules-tab";
import { InvoicesTab } from "@/components/partials/tenants/tabs/invoices-tab";
import { PaymentsTab } from "@/components/partials/tenants/tabs/payments-tab";
import { DocumentsTab } from "@/components/partials/tenants/tabs/documents-tab";

import {
    index as tenantsIndex,
    edit as tenantsEdit,
    activate as tenantsActivate,
    suspend as tenantsSuspend,
    resume as tenantsResume,
    cancel as tenantsCancel,
    destroy as tenantsDestroy,
} from "@/routes/tenants";

import { cn, formatDate, formatMoney } from "@/lib/utils";
import type { Tenant, TenantStatus } from "@/types";

interface Props {
    tenant: Tenant;
}

type Tab =
    | "overview"
    | "domains"
    | "modules"
    | "invoices"
    | "payments"
    | "documents";

type TenantAction = "activate" | "suspend" | "resume" | "cancel" | "delete";

type StatusConfig = {
    label: string;
    className: string;
    icon: ComponentType<{ className?: string }>;
};

const easeOut = [0.16, 1, 0.3, 1] as const;

const statusConfig: Record<TenantStatus, StatusConfig> = {
    active: {
        label: "Active",
        className: "border-0 bg-emerald-600 text-white hover:bg-emerald-700",
        icon: CheckCircle2,
    },
    pending: {
        label: "Pending",
        className: "border-0 bg-amber-500 text-white hover:bg-amber-600",
        icon: Clock,
    },
    suspended: {
        label: "Suspended",
        className:
            "border-0 bg-destructive text-destructive-foreground hover:bg-destructive/90",
        icon: XCircle,
    },
    cancelled: {
        label: "Cancelled",
        className: "border-0 bg-slate-500 text-white hover:bg-slate-600",
        icon: AlertCircle,
    },
};

const actionDetails: Record<
    TenantAction,
    {
        title: string;
        description: string;
        confirmLabel: string;
    }
> = {
    activate: {
        title: "Activate tenant?",
        description:
            "This will provision the tenant, activate its selected modules, and generate its initial invoice for the full billing cycle.",
        confirmLabel: "Activate tenant",
    },
    suspend: {
        title: "Suspend tenant?",
        description:
            "This will suspend the tenant and its currently active modules.",
        confirmLabel: "Suspend tenant",
    },
    resume: {
        title: "Resume tenant?",
        description:
            "This will reactivate the tenant and its suspended modules.",
        confirmLabel: "Resume tenant",
    },
    cancel: {
        title: "Cancel tenant?",
        description:
            "This will cancel the tenant, deactivate its modules, and remove its domains.",
        confirmLabel: "Cancel tenant",
    },
    delete: {
        title: "Delete tenant?",
        description:
            "This will permanently delete the cancelled tenant. This action cannot be undone.",
        confirmLabel: "Delete permanently",
    },
};

const successMessages: Record<TenantAction, string> = {
    activate: "Tenant activated and initial invoice generated.",
    suspend: "Tenant suspended successfully.",
    resume: "Tenant resumed successfully.",
    cancel: "Tenant cancelled successfully.",
    delete: "Tenant deleted successfully.",
};

const tabs: {
    id: Tab;
    label: string;
    icon: ComponentType<{ className?: string }>;
}[] = [
    { id: "overview", label: "Overview", icon: Info },
    { id: "domains", label: "Domains", icon: Globe },
    { id: "modules", label: "Modules", icon: Layers },
    { id: "invoices", label: "Invoices", icon: Receipt },
    { id: "payments", label: "Payments", icon: CircleDollarSign },
    { id: "documents", label: "Documents", icon: FileText },
];

function StatusBadge({ status }: { status: TenantStatus }) {
    const config = statusConfig[status];
    const Icon = config.icon;

    return (
        <Badge
            className={cn(
                "rounded-full px-3 py-1 font-semibold",
                config.className,
            )}
        >
            <Icon className="mr-1.5 h-3.5 w-3.5" />
            {config.label}
        </Badge>
    );
}

function isExpired(expiresAt?: string | null): boolean {
    if (!expiresAt) return false;

    const timestamp = new Date(expiresAt).getTime();

    return Number.isFinite(timestamp) && timestamp < Date.now();
}

export default function TenantShow({ tenant }: Props) {
    const [tab, setTab] = useState<Tab>("overview");

    const [refreshing, setRefreshing] = useState(false);

    const [processingAction, setProcessingAction] =
        useState<TenantAction | null>(null);

    const [confirmationAction, setConfirmationAction] =
        useState<TenantAction | null>(null);

    const domains = tenant.domains ?? [];
    const modules = tenant.modules ?? [];
    const invoices = tenant.invoices ?? [];
    const payments = tenant.payments ?? [];

    const activeModules = modules.filter(
        (assignment) =>
            assignment.status === "active" && !isExpired(assignment.expires_at),
    ).length;

    const pendingInvoices = invoices.filter((invoice) =>
        ["issued", "partially_paid"].includes(invoice.status),
    ).length;

    const totalOutstanding = invoices.reduce((total, invoice) => {
        if (invoice.status === "cancelled") return total;

        return total + Number(invoice.amount_due ?? 0);
    }, 0);

    const locationParts = [
        tenant.county?.name,
        tenant.constituency?.name,
        tenant.ward?.name,
    ].filter((value): value is string => Boolean(value));

    const locationInfo =
        locationParts.length > 0 ? locationParts.join(" / ") : "Not specified";

    const summary = {
        domainCount: domains.length,
        moduleCount: modules.length,
        invoiceCount: invoices.length,
        paymentCount: payments.length,
        activeModules,
        pendingInvoices,
    };

    const isBusy = refreshing || processingAction !== null;

    const refresh = () => {
        if (isBusy) return;

        setRefreshing(true);

        router.reload({
            only: ["tenant"],
            onSuccess: () => toast.success("Tenant data refreshed."),
            onError: () => toast.error("Failed to refresh tenant."),
            onFinish: () => setRefreshing(false),
        });
    };

    const requestAction = (action: TenantAction) => {
        if (isBusy) return;

        setConfirmationAction(action);
    };

    const confirmAction = () => {
        if (!confirmationAction || isBusy) return;

        const action = confirmationAction;

        setConfirmationAction(null);
        setProcessingAction(action);

        const options = {
            preserveScroll: true,
            onSuccess: () => toast.success(successMessages[action]),
            onError: () => toast.error(`Failed to ${action} tenant.`),
            onFinish: () => setProcessingAction(null),
        };

        switch (action) {
            case "activate":
                router.post(tenantsActivate(tenant.id).url, {}, options);
                break;

            case "suspend":
                router.post(tenantsSuspend(tenant.id).url, {}, options);
                break;

            case "resume":
                router.post(tenantsResume(tenant.id).url, {}, options);
                break;

            case "cancel":
                router.post(tenantsCancel(tenant.id).url, {}, options);
                break;

            case "delete":
                router.delete(tenantsDestroy(tenant.id).url, options);
                break;
        }
    };

    const isProcessing = (action: TenantAction) => processingAction === action;

    const renderActionButton = (
        action: TenantAction,
        label: string,
        Icon: ComponentType<{ className?: string }>,
        variant: "default" | "outline" | "destructive" = "default",
    ) => (
        <Button
            key={action}
            variant={variant}
            onClick={() => requestAction(action)}
            disabled={isBusy}
        >
            {isProcessing(action) ? (
                <LoaderCircle className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
                <Icon className="mr-1.5 h-4 w-4" />
            )}

            {label}
        </Button>
    );

    const actionButtons = (
        <>
            {tenant.status === "pending" && (
                <>
                    {renderActionButton("activate", "Activate", Play)}

                    {renderActionButton("cancel", "Cancel", Ban, "outline")}
                </>
            )}

            {tenant.status === "active" && (
                <>
                    {renderActionButton("suspend", "Suspend", Pause, "outline")}

                    {renderActionButton("cancel", "Cancel", Ban, "destructive")}
                </>
            )}

            {tenant.status === "suspended" && (
                <>
                    {renderActionButton("resume", "Resume", RotateCcw)}

                    {renderActionButton("cancel", "Cancel", Ban, "destructive")}
                </>
            )}

            {tenant.status === "cancelled" &&
                renderActionButton("delete", "Delete", Trash2, "destructive")}

            {tenant.status !== "cancelled" && (
                <Link
                    href={tenantsEdit(tenant.id).url}
                    className={cn(isBusy && "pointer-events-none")}
                >
                    <Button variant="outline" disabled={isBusy}>
                        <Pencil className="mr-1.5 h-4 w-4" />
                        Edit
                    </Button>
                </Link>
            )}
        </>
    );

    const statCards: StatCardData[] = [
        {
            id: "modules",
            label: "Modules",
            value: summary.moduleCount,
            hint: `${summary.activeModules} active`,
            icon: BookOpen,
            accent: true,
        },
        {
            id: "domains",
            label: "Domains",
            value: summary.domainCount,
            icon: Globe,
        },
        {
            id: "invoices",
            label: "Total Invoices",
            value: summary.invoiceCount,
            icon: Receipt,
        },
        {
            id: "outstanding",
            label: "Outstanding",
            value: formatMoney(totalOutstanding),
            hint: `${summary.pendingInvoices} unpaid`,
            icon: Clock,
            tone: totalOutstanding > 0 ? "warning" : "success",
        },
    ];

    return (
        <>
            <Head title={`${tenant.name} - Tenant Profile`} />

            <div className="mx-auto w-full max-w-5xl space-y-4 p-4 md:p-6">
                <PageHeader
                    title={tenant.name}
                    icon={
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground ring-1 ring-primary/20">
                            <University className="h-6 w-6" />
                        </div>
                    }
                    meta={
                        <>
                            <span>
                                ID:{" "}
                                <span className="font-medium text-foreground">
                                    {tenant.id}
                                </span>
                            </span>

                            <span className="mx-2">•</span>
                            <span>{summary.moduleCount} modules</span>

                            <span className="mx-2">•</span>
                            <span>{summary.domainCount} domains</span>

                            <span className="mx-2">•</span>
                            <span>{tenant.student_count ?? 0} students</span>
                        </>
                    }
                    statuses={
                        <>
                            <StatusBadge status={tenant.status} />

                            {!tenant.is_active && (
                                <Badge
                                    variant="outline"
                                    className="rounded-full px-3 py-1"
                                >
                                    Disabled
                                </Badge>
                            )}

                            {totalOutstanding > 0 && (
                                <Badge className="rounded-full border-0 bg-primary px-3 py-1 font-semibold">
                                    <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                                    {formatMoney(totalOutstanding)}
                                </Badge>
                            )}

                            <Badge
                                variant="outline"
                                className="rounded-full bg-background px-3 py-1 font-semibold"
                            >
                                <Calendar className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                                Joined {formatDate(tenant.created_at)}
                            </Badge>
                        </>
                    }
                    backHref={tenantsIndex().url}
                    onRefresh={refresh}
                    isRefreshing={refreshing}
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            {actionButtons}
                        </div>
                    }
                />

                <StatsCards data={statCards} />

                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: 0.4,
                        delay: 0.25,
                        ease: easeOut,
                    }}
                    className="overflow-hidden rounded-xl border bg-card shadow-sm"
                >
                    {/* Tabs navigation */}
                    <div
                        className="flex w-full flex-wrap items-center border-b px-3 pt-1"
                        role="tablist"
                        aria-label="Tenant details"
                    >
                        {tabs.map((item) => {
                            const Icon = item.icon;
                            const active = tab === item.id;

                            const count = {
                                overview: 0,
                                domains: summary.domainCount,
                                modules: summary.moduleCount,
                                invoices: summary.invoiceCount,
                                payments: summary.paymentCount,
                                documents: 0,
                            }[item.id];

                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    aria-controls={`tenant-panel-${item.id}`}
                                    onClick={() => setTab(item.id)}
                                    className={cn(
                                        "relative flex items-center gap-1.5 rounded-sm px-3 py-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary",
                                        active
                                            ? "text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" />

                                    {item.label}

                                    {count > 0 && (
                                        <span className="ml-0.5 rounded-full bg-muted px-1.5 text-[10px] font-semibold text-muted-foreground">
                                            {count}
                                        </span>
                                    )}

                                    {active && (
                                        <motion.div
                                            layoutId="tenant-tab-underline"
                                            className="absolute inset-x-0 bottom-0 h-0.5 rounded-t-full bg-primary"
                                            transition={{
                                                type: "spring",
                                                stiffness: 380,
                                                damping: 30,
                                            }}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Tab content */}
                    <div
                        id={`tenant-panel-${tab}`}
                        role="tabpanel"
                        aria-label={`${tab} section`}
                        className="p-5"
                    >
                        {tab === "overview" && (
                            <OverviewTab
                                tenant={tenant}
                                locationLabel={locationInfo}
                                activeModules={summary.activeModules}
                                totalModules={summary.moduleCount}
                            />
                        )}

                        {tab === "domains" && (
                            <DomainsTab
                                tenantId={tenant.id}
                                domains={domains}
                            />
                        )}

                        {tab === "modules" && <ModulesTab modules={modules} />}

                        {tab === "invoices" && (
                            <InvoicesTab invoices={invoices} />
                        )}

                        {tab === "payments" && (
                            <PaymentsTab payments={payments} />
                        )}

                        {tab === "documents" && (
                            <DocumentsTab tenantId={tenant.id} />
                        )}
                    </div>
                </motion.div>
            </div>

            {/* Confirmation dialog */}
            <AlertDialog
                open={confirmationAction !== null}
                onOpenChange={(open) => {
                    if (!open && !processingAction) {
                        setConfirmationAction(null);
                    }
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            {confirmationAction
                                ? actionDetails[confirmationAction].title
                                : "Confirm action"}
                        </AlertDialogTitle>

                        <AlertDialogDescription>
                            {confirmationAction
                                ? `${actionDetails[confirmationAction].description} Tenant: ${tenant.name}.`
                                : ""}
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={processingAction !== null}>
                            Go back
                        </AlertDialogCancel>

                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                confirmAction();
                            }}
                            disabled={
                                confirmationAction === null ||
                                processingAction !== null
                            }
                            className={cn(
                                (confirmationAction === "cancel" ||
                                    confirmationAction === "delete") &&
                                    "bg-destructive text-destructive-foreground hover:bg-destructive/90",
                            )}
                        >
                            {confirmationAction
                                ? actionDetails[confirmationAction].confirmLabel
                                : "Confirm"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

TenantShow.layout = (props: { tenant?: Tenant }) => ({
    breadcrumbs: [
        {
            title: "Tenants",
            href: tenantsIndex().url,
        },
        {
            title: props.tenant?.name ?? "Tenant",
            href: props.tenant
                ? `/tenants/${props.tenant.id}`
                : tenantsIndex().url,
        },
    ],
});
