import { Layers } from "lucide-react";
import { motion } from "framer-motion";

import { Badge } from "@/components/ui/badge";
import { formatDate, formatMoney } from "@/lib/utils";

import type { TenantModule } from "@/types";

const easeOut = [0.16, 1, 1, 1] as const;

const BILLING_CYCLE_LABELS: Record<string, string> = {
    monthly: "Monthly",
    termly: "Termly",
    quarterly: "Quarterly",
    yearly: "Yearly",
};

const BILLING_CYCLE_DIVISORS: Record<string, number> = {
    monthly: 12,
    termly: 3,
    quarterly: 4,
    yearly: 1,
};

interface Props {
    modules?: TenantModule[] | null;
}

function toNumber(value: number | string | null | undefined): number {
    const number = Number(value);

    return Number.isFinite(number) ? Math.max(0, number) : 0;
}

function isExpired(expiresAt?: string | null): boolean {
    if (!expiresAt) return false;

    const timestamp = new Date(expiresAt).getTime();

    return !Number.isNaN(timestamp) && timestamp < Date.now();
}

function getAdditionalStudents(assignment: TenantModule): number {
    const includedStudents = toNumber(assignment.module?.included_students);

    return Math.max(0, toNumber(assignment.student_count) - includedStudents);
}

function getCycleAmount(assignment: TenantModule): number {
    const baseAmount = toNumber(assignment.custom_amount);

    const additionalStudentAmount =
        getAdditionalStudents(assignment) *
        toNumber(assignment.custom_per_student_price);

    return baseAmount + additionalStudentAmount;
}

function getAnnualAmount(assignment: TenantModule): number {
    const divisor = BILLING_CYCLE_DIVISORS[assignment.billing_cycle] ?? 1;

    return getCycleAmount(assignment) * divisor;
}

export function ModulesTab({ modules = [] }: Props) {
    const moduleList = modules ?? [];

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: easeOut }}
        >
            {moduleList.length === 0 ? (
                <div className="rounded-lg border border-dashed bg-background/50 p-10 text-center">
                    <Layers className="mx-auto mb-3 h-7 w-7 text-muted-foreground" />
                    <p className="text-sm font-medium">No modules yet</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Assign modules to start billing this tenant.
                    </p>
                </div>
            ) : (
                <ul className="grid gap-3 md:grid-cols-2">
                    {moduleList.map((assignment) => {
                        const module = assignment.module;
                        const expired = isExpired(assignment.expires_at);

                        const active =
                            assignment.status === "active" && !expired;

                        const additionalStudents =
                            getAdditionalStudents(assignment);

                        const cycleAmount = getCycleAmount(assignment);
                        const annualAmount = getAnnualAmount(assignment);

                        const cycleLabel =
                            BILLING_CYCLE_LABELS[assignment.billing_cycle] ??
                            assignment.billing_cycle;

                        return (
                            <li
                                key={assignment.id}
                                className="rounded-lg border bg-card p-4 transition-shadow hover:shadow-sm"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="truncate font-semibold text-foreground">
                                                {module?.name ??
                                                    "Unknown module"}
                                            </span>

                                            {module?.code && (
                                                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                                    {module.code}
                                                </code>
                                            )}
                                        </div>

                                        <div className="mt-1 text-xs text-muted-foreground">
                                            Standard base{" "}
                                            {formatMoney(
                                                module?.base_price ?? 0,
                                            )}
                                            {" · "}
                                            {toNumber(
                                                module?.included_students,
                                            )}{" "}
                                            included students
                                        </div>
                                    </div>

                                    <Badge
                                        className="shrink-0 rounded-full"
                                        variant={
                                            expired
                                                ? "destructive"
                                                : active
                                                  ? "default"
                                                  : "secondary"
                                        }
                                    >
                                        {expired
                                            ? "Expired"
                                            : active
                                              ? "Active"
                                              : assignment.status}
                                    </Badge>
                                </div>

                                <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t pt-3 text-xs">
                                    <Stat
                                        label="Custom base amount"
                                        value={formatMoney(
                                            assignment.custom_amount,
                                        )}
                                    />

                                    <Stat
                                        label="Custom additional rate"
                                        value={`${formatMoney(
                                            assignment.custom_per_student_price,
                                        )} / student`}
                                    />

                                    <Stat
                                        label="Students"
                                        value={assignment.student_count}
                                    />

                                    <Stat
                                        label="Additional students"
                                        value={additionalStudents}
                                    />

                                    <Stat
                                        label="Billing cycle"
                                        value={cycleLabel}
                                    />

                                    <Stat
                                        label={`${cycleLabel} charge`}
                                        value={formatMoney(cycleAmount)}
                                    />

                                    <Stat
                                        label="Estimated annual amount"
                                        value={formatMoney(annualAmount)}
                                    />

                                    <Stat
                                        label="Activated"
                                        value={
                                            assignment.activated_at
                                                ? formatDate(
                                                      assignment.activated_at,
                                                  )
                                                : "—"
                                        }
                                    />

                                    <Stat
                                        label="Expires"
                                        value={
                                            assignment.expires_at
                                                ? formatDate(
                                                      assignment.expires_at,
                                                  )
                                                : "No expiry"
                                        }
                                        tone={
                                            expired ? "destructive" : undefined
                                        }
                                    />
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </motion.div>
    );
}

function Stat({
    label,
    value,
    tone,
}: {
    label: string;
    value: React.ReactNode;
    tone?: "destructive";
}) {
    return (
        <div>
            <div className="mb-0.5 font-medium text-muted-foreground">
                {label}
            </div>

            <div
                className={
                    tone === "destructive"
                        ? "font-semibold text-destructive"
                        : "font-semibold text-foreground"
                }
            >
                {value}
            </div>
        </div>
    );
}
