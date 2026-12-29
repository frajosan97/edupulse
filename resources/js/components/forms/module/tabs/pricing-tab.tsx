// resources/js/components/modules/form-tabs/pricing-tab.tsx
import { CircleDollarSign, Sparkles, Users } from "lucide-react";

import { Field } from "@/components/input-form-field";
import { Input } from "@/components/ui/input";
import { FormSection } from "@/components/forms/components";
import { formatCurrency } from "@/lib/utils";

import type { ModuleForm } from "@/types/module";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

type PricingTabData = Pick<
    ModuleForm,
    "base_price" | "included_students" | "per_student_price" | "max_bill_amount"
>;

interface Props {
    data: PricingTabData;
    errors: Record<string, string | undefined>;
    setData: <K extends keyof ModuleForm>(key: K, value: ModuleForm[K]) => void;
}

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function reqLabel(text: string) {
    return (
        <>
            {text} <span className="text-destructive">*</span>
        </>
    );
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function PricingTab({ data, errors, setData }: Props) {
    return (
        <>
            <FormSection
                icon={CircleDollarSign}
                title="Annual Pricing"
                description="Configure the annual base price and additional student charges."
            >
                <Field
                    label={reqLabel("Annual base price")}
                    hint="Annual charge covering the included number of students."
                    error={errors.base_price}
                >
                    <div className="relative">
                        <CircleDollarSign className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            id="base_price"
                            type="number"
                            step="0.01"
                            min={0}
                            value={data.base_price}
                            onChange={(event) =>
                                setData(
                                    "base_price",
                                    Math.max(
                                        0,
                                        Number(event.target.value) || 0,
                                    ),
                                )
                            }
                            className="pl-9"
                            required
                        />
                    </div>
                </Field>

                <Field
                    label={reqLabel("Included students")}
                    hint="Number of active students covered by the annual base price."
                    error={errors.included_students}
                >
                    <div className="relative">
                        <Users className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            id="included_students"
                            type="number"
                            min={0}
                            step={1}
                            value={data.included_students}
                            onChange={(event) =>
                                setData(
                                    "included_students",
                                    Math.max(
                                        0,
                                        Number.parseInt(
                                            event.target.value,
                                            10,
                                        ) || 0,
                                    ),
                                )
                            }
                            className="pl-9"
                            required
                        />
                    </div>
                </Field>

                <Field
                    label={reqLabel("Annual price per additional student")}
                    hint="Annual charge for each active student above the included limit."
                    error={errors.per_student_price}
                >
                    <div className="relative">
                        <Sparkles className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            id="per_student_price"
                            type="number"
                            step="0.01"
                            min={0}
                            value={data.per_student_price}
                            onChange={(event) =>
                                setData(
                                    "per_student_price",
                                    Math.max(
                                        0,
                                        Number(event.target.value) || 0,
                                    ),
                                )
                            }
                            className="pl-9"
                            required
                        />
                    </div>
                </Field>

                <Field
                    label="Maximum annual bill"
                    hint="Maximum annual charge. Set to 0 for no limit."
                    error={errors.max_bill_amount}
                >
                    <div className="relative">
                        <CircleDollarSign className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            id="max_bill_amount"
                            type="number"
                            step="0.01"
                            min={0}
                            value={data.max_bill_amount}
                            onChange={(event) =>
                                setData(
                                    "max_bill_amount",
                                    Math.max(
                                        0,
                                        Number(event.target.value) || 0,
                                    ),
                                )
                            }
                            className="pl-9"
                        />
                    </div>
                </Field>
            </FormSection>

            {/* Pricing preview — a sibling block, outside FormSection's grid */}
            <div className="mt-4 rounded-lg border bg-muted/30 p-3.5">
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <p className="text-sm font-medium">
                            Annual pricing preview
                        </p>
                        <p className="text-xs text-muted-foreground">
                            Base charge for{" "}
                            {data.included_students.toLocaleString()} included
                            students
                        </p>
                    </div>

                    <span className="text-lg font-semibold tabular-nums">
                        {formatCurrency(data.base_price)}
                    </span>
                </div>

                <div className="my-3 border-t" />

                <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">
                            Additional student (annual)
                        </span>
                        <span className="font-medium tabular-nums">
                            {formatCurrency(data.per_student_price)}
                        </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground">
                            Maximum annual bill
                        </span>
                        <span className="font-medium tabular-nums">
                            {data.max_bill_amount > 0
                                ? formatCurrency(data.max_bill_amount)
                                : "No limit"}
                        </span>
                    </div>
                </div>

                {data.max_bill_amount > 0 &&
                    data.max_bill_amount < data.base_price && (
                        <p className="mt-3 text-xs text-destructive">
                            Maximum annual bill cannot be lower than the base
                            price.
                        </p>
                    )}
            </div>
        </>
    );
}
