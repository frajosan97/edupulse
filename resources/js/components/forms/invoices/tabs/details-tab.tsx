// resources/js/components/invoices/form-tabs/details-tab.tsx
import { CalendarClock, FileText } from "lucide-react";

import { FormSection } from "@/components/forms/components";
import { Field } from "@/components/input-form-field";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { INVOICE_STATUSES } from "@/types/enums";
import type { InvoiceFormData, SetDataFn } from "@/types/invoice";

/* -------------------------------------------------------------------------- */
/*                                   Props                                    */
/* -------------------------------------------------------------------------- */

interface Props {
    data: InvoiceFormData;
    setData: SetDataFn;
    errors: Record<string, string | undefined>;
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

export function DetailsTab({ data, setData, errors }: Props) {
    return (
        <>
            <FormSection
                icon={FileText}
                title="Invoice details"
                description="Number, status & currency"
                columns={3}
            >
                <Field
                    label={reqLabel("Invoice number")}
                    error={errors.invoice_number}
                    hint="Leave blank to auto-generate on save."
                >
                    <Input
                        id="invoice_number"
                        value={data.invoice_number}
                        onChange={(e) =>
                            setData("invoice_number", e.target.value)
                        }
                        placeholder="INV-2025-001"
                        aria-invalid={Boolean(errors.invoice_number)}
                        className={cn(
                            "h-9 w-full bg-background font-mono",
                            errors.invoice_number && "border-destructive",
                        )}
                    />
                </Field>

                <Field label={reqLabel("Status")} error={errors.status}>
                    <Select
                        value={data.status}
                        onValueChange={(v) =>
                            setData("status", v as InvoiceFormData["status"])
                        }
                    >
                        <SelectTrigger
                            id="status"
                            aria-invalid={Boolean(errors.status)}
                            className={cn(
                                "h-9 w-full min-w-0 bg-background [&>span]:min-w-0 [&>span]:truncate",
                                errors.status && "border-destructive",
                            )}
                        >
                            <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent
                            position="popper"
                            sideOffset={6}
                            className="max-h-72 max-w-[calc(100vw-2rem)] space-y-1 p-1.5"
                        >
                            {INVOICE_STATUSES.map((s) => (
                                <SelectItem
                                    key={s.value}
                                    value={s.value}
                                    className="rounded-lg py-2 leading-snug"
                                >
                                    {s.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </Field>

                <Field label={reqLabel("Currency")} error={errors.currency}>
                    <Input
                        id="currency"
                        value={data.currency}
                        onChange={(e) => setData("currency", e.target.value)}
                        placeholder="KES"
                        aria-invalid={Boolean(errors.currency)}
                        className={cn(
                            "h-9 w-full bg-background uppercase placeholder:normal-case",
                            errors.currency && "border-destructive",
                        )}
                    />
                </Field>
            </FormSection>

            <FormSection
                icon={CalendarClock}
                title="Dates"
                description="When the invoice is issued and due"
                columns={2}
            >
                <Field
                    label={reqLabel("Invoice date")}
                    error={errors.invoice_date}
                >
                    <Input
                        id="invoice_date"
                        type="date"
                        value={data.invoice_date}
                        onChange={(e) =>
                            setData("invoice_date", e.target.value)
                        }
                        aria-invalid={Boolean(errors.invoice_date)}
                        className={cn(
                            "h-9 w-full bg-background",
                            errors.invoice_date && "border-destructive",
                        )}
                    />
                </Field>

                <Field
                    label={reqLabel("Due date")}
                    error={errors.due_date}
                    hint="Must be on or after the invoice date."
                >
                    <Input
                        id="due_date"
                        type="date"
                        value={data.due_date}
                        onChange={(e) => setData("due_date", e.target.value)}
                        aria-invalid={Boolean(errors.due_date)}
                        className={cn(
                            "h-9 w-full bg-background",
                            errors.due_date && "border-destructive",
                        )}
                    />
                </Field>
            </FormSection>
        </>
    );
}
