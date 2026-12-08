import { useMemo } from "react";
import { Layers, X } from "lucide-react";

import { Field } from "@/components/input-form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/utils";

import type { Module } from "@/types";
import type { BillingCycle } from "@/types/enums";
import type { TenantModuleSelection } from "@/types/tenant";

interface Props {
    selections: TenantModuleSelection[];
    modules: Module[];
    moduleError?: string;
    setSelections: (rows: TenantModuleSelection[]) => void;
}

const BILLING_CYCLES: {
    value: BillingCycle;
    label: string;
    divisor: number;
}[] = [
    { value: "monthly", label: "Monthly", divisor: 12 },
    { value: "termly", label: "Termly", divisor: 3 },
    { value: "quarterly", label: "Quarterly", divisor: 4 },
    { value: "yearly", label: "Yearly", divisor: 1 },
];

function toNumber(value: number | string | null | undefined): number {
    const amount = Number(value);
    return Number.isFinite(amount) ? Math.max(0, amount) : 0;
}

function roundAmount(amount: number): number {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function getBillingCycle(selection: TenantModuleSelection): BillingCycle {
    return selection.billing_cycle ?? "yearly";
}

function getCycleDivisor(cycle: BillingCycle): number {
    return BILLING_CYCLES.find((item) => item.value === cycle)?.divisor ?? 1;
}

function getAdditionalStudents(
    selection: TenantModuleSelection,
    module: Module,
): number {
    return Math.max(
        0,
        toNumber(selection.student_count) - toNumber(module.included_students),
    );
}

function getCycleAmount(
    selection: TenantModuleSelection,
    module: Module,
): number {
    const baseAmount = toNumber(selection.custom_amount);
    const additionalStudents = getAdditionalStudents(selection, module);
    const additionalStudentPrice = toNumber(selection.custom_per_student_price);

    return roundAmount(
        baseAmount + additionalStudents * additionalStudentPrice,
    );
}

function getAnnualEquivalent(
    selection: TenantModuleSelection,
    module: Module,
): number {
    return roundAmount(
        getCycleAmount(selection, module) *
            getCycleDivisor(getBillingCycle(selection)),
    );
}

export function ModulesTab({
    selections,
    modules,
    moduleError,
    setSelections,
}: Props) {
    const selectedIds = useMemo(
        () => new Set(selections.map((item) => item.module_id)),
        [selections],
    );

    const moduleById = useMemo(
        () => new Map(modules.map((module) => [module.id, module])),
        [modules],
    );

    const availableModules = useMemo(
        () => modules.filter((module) => !selectedIds.has(module.id)),
        [modules, selectedIds],
    );

    const annualTotal = useMemo(
        () =>
            selections.reduce((total, selection) => {
                const module = moduleById.get(selection.module_id);

                return module
                    ? total + getAnnualEquivalent(selection, module)
                    : total;
            }, 0),
        [selections, moduleById],
    );

    const addModule = (moduleId: number) => {
        const module = moduleById.get(moduleId);

        if (!module || selectedIds.has(moduleId)) return;

        setSelections([
            ...selections,
            {
                module_id: moduleId,
                student_count: 0,
                billing_cycle: "yearly",
                custom_amount: toNumber(module.base_price),
                custom_per_student_price: toNumber(module.per_student_price),
            },
        ]);
    };

    const updateSelection = (
        moduleId: number,
        changes: Partial<TenantModuleSelection>,
    ) => {
        setSelections(
            selections.map((selection) =>
                selection.module_id === moduleId
                    ? { ...selection, ...changes }
                    : selection,
            ),
        );
    };

    const updateStudentCount = (moduleId: number, value: string) => {
        updateSelection(moduleId, {
            student_count:
                value === "" ? 0 : Math.max(0, Math.floor(Number(value) || 0)),
        });
    };

    const updateCustomAmount = (moduleId: number, value: string) => {
        updateSelection(moduleId, {
            custom_amount: value === "" ? 0 : Math.max(0, Number(value) || 0),
        });
    };

    const updateCustomPerStudentPrice = (moduleId: number, value: string) => {
        updateSelection(moduleId, {
            custom_per_student_price:
                value === "" ? 0 : Math.max(0, Number(value) || 0),
        });
    };

    const updateBillingCycle = (moduleId: number, value: BillingCycle) => {
        updateSelection(moduleId, {
            billing_cycle: value,
        });
    };

    const removeModule = (moduleId: number) => {
        setSelections(
            selections.filter((selection) => selection.module_id !== moduleId),
        );
    };

    return (
        <section className="rounded-xl border bg-card p-4">
            <div className="mb-4 flex items-center gap-2">
                <Layers className="h-5 w-5 text-primary" />

                <div>
                    <h2 className="font-semibold">Modules</h2>
                    <p className="text-xs text-muted-foreground">
                        Select modules and configure the agreed pricing for each
                        institution.
                    </p>
                </div>
            </div>

            <Field label="Add module" error={moduleError}>
                <select
                    value=""
                    disabled={availableModules.length === 0}
                    onChange={(event) => {
                        const moduleId = Number(event.target.value);

                        if (moduleId > 0) addModule(moduleId);
                    }}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                    <option value="">
                        {availableModules.length
                            ? "Select a module..."
                            : "All modules selected"}
                    </option>

                    {availableModules.map((module) => (
                        <option key={module.id} value={module.id}>
                            {module.name}
                            {module.code ? ` (${module.code})` : ""}
                        </option>
                    ))}
                </select>
            </Field>

            {selections.length === 0 ? (
                <div className="mt-4 rounded-lg border border-dashed p-6 text-center">
                    <p className="text-sm font-medium">No modules selected</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                        Choose modules from the list above.
                    </p>
                </div>
            ) : (
                <div className="mt-4 space-y-3">
                    {selections.map((selection) => {
                        const module = moduleById.get(selection.module_id);

                        if (!module) return null;

                        const billingCycle = getBillingCycle(selection);

                        const cycleLabel =
                            BILLING_CYCLES.find(
                                (item) => item.value === billingCycle,
                            )?.label ?? "Yearly";

                        const additionalStudents = getAdditionalStudents(
                            selection,
                            module,
                        );

                        const cycleAmount = getCycleAmount(selection, module);

                        const annualEquivalent = getAnnualEquivalent(
                            selection,
                            module,
                        );

                        return (
                            <div
                                key={selection.module_id}
                                className="rounded-lg border p-3"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <h3 className="text-sm font-semibold">
                                            {module.name}
                                        </h3>

                                        <p className="mt-1 text-xs text-muted-foreground">
                                            {toNumber(module.included_students)}{" "}
                                            students included in standard
                                            pricing.
                                        </p>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                        onClick={() =>
                                            removeModule(selection.module_id)
                                        }
                                        aria-label={`Remove ${module.name}`}
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>

                                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                    <Field label="Standard base price (KES)">
                                        <Input
                                            type="text"
                                            readOnly
                                            value={formatMoney(
                                                module.base_price,
                                            )}
                                            className="bg-muted"
                                        />
                                    </Field>

                                    <Field label="Custom amount (KES)">
                                        <Input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={selection.custom_amount ?? 0}
                                            onChange={(event) =>
                                                updateCustomAmount(
                                                    selection.module_id,
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </Field>

                                    <Field label="Standard additional student rate (KES)">
                                        <Input
                                            type="text"
                                            readOnly
                                            value={formatMoney(
                                                module.per_student_price,
                                            )}
                                            className="bg-muted"
                                        />
                                    </Field>

                                    <Field label="Custom additional student rate (KES)">
                                        <Input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            value={
                                                selection.custom_per_student_price ??
                                                0
                                            }
                                            onChange={(event) =>
                                                updateCustomPerStudentPrice(
                                                    selection.module_id,
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </Field>

                                    <Field label="Students">
                                        <Input
                                            type="number"
                                            min={0}
                                            step={1}
                                            value={selection.student_count ?? 0}
                                            onChange={(event) =>
                                                updateStudentCount(
                                                    selection.module_id,
                                                    event.target.value,
                                                )
                                            }
                                        />
                                    </Field>

                                    <Field label="Billing cycle">
                                        <select
                                            value={billingCycle}
                                            onChange={(event) =>
                                                updateBillingCycle(
                                                    selection.module_id,
                                                    event.target
                                                        .value as BillingCycle,
                                                )
                                            }
                                            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                                        >
                                            {BILLING_CYCLES.map((item) => (
                                                <option
                                                    key={item.value}
                                                    value={item.value}
                                                >
                                                    {item.label}
                                                </option>
                                            ))}
                                        </select>
                                    </Field>
                                </div>

                                <div className="mt-3 rounded-md bg-muted/40 px-3 py-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs text-muted-foreground">
                                            Additional students
                                        </span>

                                        <span className="text-sm font-medium tabular-nums">
                                            {additionalStudents}
                                        </span>
                                    </div>

                                    <div className="mt-2 flex items-center justify-between">
                                        <span className="text-xs text-muted-foreground">
                                            Agreed {cycleLabel.toLowerCase()}{" "}
                                            charge
                                        </span>

                                        <span className="text-base font-semibold tabular-nums">
                                            {formatMoney(cycleAmount)}
                                        </span>
                                    </div>

                                    <div className="mt-2 flex items-center justify-between">
                                        <span className="text-xs text-muted-foreground">
                                            Annual equivalent
                                        </span>

                                        <span className="text-sm font-medium tabular-nums">
                                            {formatMoney(annualEquivalent)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {selections.length > 0 && (
                <div className="mt-4 flex items-center justify-between border-t pt-4">
                    <span className="text-sm font-medium">
                        Estimated annual total
                    </span>

                    <span className="text-lg font-bold tabular-nums">
                        {formatMoney(annualTotal)}
                    </span>
                </div>
            )}
        </section>
    );
}
