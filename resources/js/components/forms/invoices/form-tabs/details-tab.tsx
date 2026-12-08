// resources/js/components/invoices/form-tabs/details-tab.tsx
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Field } from "@/components/input-form-field";

import { INVOICE_STATUSES } from "@/types/enums";
import type {
    InvoiceFormData,
    InvoiceStatus,
    SetDataFn,
} from "@/types/invoice";

interface Props {
    data: InvoiceFormData;
    setData: SetDataFn;
    errors: Record<string, string | undefined>;
}

export function DetailsTab({ data, setData, errors }: Props) {
    return (
        <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Invoice number" error={errors.invoice_number}>
                <Input
                    value={data.invoice_number}
                    onChange={(e) => setData("invoice_number", e.target.value)}
                    placeholder="Auto-generated"
                    className="h-9 bg-white font-mono"
                />
            </Field>

            <Field label="Status" error={errors.status}>
                <Select
                    value={data.status}
                    onValueChange={(v) => setData("status", v as InvoiceStatus)}
                >
                    <SelectTrigger className="h-9 bg-white">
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

            <Field label="Invoice date" error={errors.invoice_date}>
                <Input
                    type="date"
                    value={data.invoice_date}
                    onChange={(e) => setData("invoice_date", e.target.value)}
                    className="h-9 bg-white"
                />
            </Field>

            <Field label="Due date" error={errors.due_date}>
                <Input
                    type="date"
                    value={data.due_date}
                    onChange={(e) => setData("due_date", e.target.value)}
                    className="h-9 bg-white"
                />
            </Field>

            <Field label="Currency" error={errors.currency}>
                <Input
                    value={data.currency}
                    onChange={(e) => setData("currency", e.target.value)}
                    className="h-9 bg-white"
                />
            </Field>
        </div>
    );
}
