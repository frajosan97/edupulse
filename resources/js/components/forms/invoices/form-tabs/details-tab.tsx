// resources/js/components/invoices/form-tabs/details-tab.tsx
import { CalendarClock, FileText } from "lucide-react";

import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/input-form-field";
import { FormSection } from "@/components/forms";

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
                        className="h-9 bg-white font-mono"
                    />
                </Field>

                <Field label={reqLabel("Status")} error={errors.status}>
                    <Select
                        value={data.status}
                        onValueChange={(v) =>
                            setData("status", v as InvoiceFormData["status"])
                        }
                    >
                        <SelectTrigger id="status" className="h-9 bg-white">
                            <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                            {INVOICE_STATUSES.map((s) => (
                                <SelectItem key={s.value} value={s.value}>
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
                        className="h-9 bg-white"
                    />
                </Field>
            </FormSection>

            <FormSection
                icon={CalendarClock}
                title="Dates"
                description="When the invoice is issued and due"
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
                        className="h-9 bg-white"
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
                        className="h-9 bg-white"
                    />
                </Field>
            </FormSection>
        </>
    );
}
