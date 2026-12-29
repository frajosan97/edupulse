// resources/js/components/invoices/form-tabs/notes-tab.tsx
import { CalendarClock, FileText } from "lucide-react";

import { FormSection } from "@/components/forms/components";
import { Field } from "@/components/input-form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import type { InvoiceFormData, SetDataFn } from "@/types/invoice";

/* -------------------------------------------------------------------------- */
/*                                   Types                                    */
/* -------------------------------------------------------------------------- */

interface Props {
    data: InvoiceFormData;
    setData: SetDataFn;
    errors: Record<string, string | undefined>;
}

/* -------------------------------------------------------------------------- */
/*                                 Component                                  */
/* -------------------------------------------------------------------------- */

export function NotesTab({ data, setData, errors }: Props) {
    return (
        <>
            <FormSection
                icon={CalendarClock}
                title="Billing period"
                description="Optional service period covered by this invoice."
                columns={2}
            >
                <Field label="Period start" error={errors.period_start}>
                    <Input
                        id="period_start"
                        type="date"
                        value={data.period_start ?? ""}
                        onChange={(e) =>
                            setData("period_start", e.target.value || null)
                        }
                        aria-invalid={Boolean(errors.period_start)}
                        className={cn(
                            "h-9 w-full bg-background",
                            errors.period_start && "border-destructive",
                        )}
                    />
                </Field>

                <Field label="Period end" error={errors.period_end}>
                    <Input
                        id="period_end"
                        type="date"
                        value={data.period_end ?? ""}
                        onChange={(e) =>
                            setData("period_end", e.target.value || null)
                        }
                        aria-invalid={Boolean(errors.period_end)}
                        className={cn(
                            "h-9 w-full bg-background",
                            errors.period_end && "border-destructive",
                        )}
                    />
                </Field>
            </FormSection>

            <FormSection
                icon={FileText}
                title="Notes"
                description="Extra details shown on the invoice PDF."
                columns={1}
            >
                <Field label="Notes" error={errors.description}>
                    <Textarea
                        id="description"
                        value={data.description ?? ""}
                        onChange={(e) =>
                            setData("description", e.target.value || null)
                        }
                        rows={5}
                        placeholder="Additional notes or payment instructions…"
                        aria-invalid={Boolean(errors.description)}
                        className={cn(
                            "w-full resize-none bg-background text-sm",
                            errors.description && "border-destructive",
                        )}
                    />
                </Field>
            </FormSection>
        </>
    );
}
