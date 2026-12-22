// resources/js/components/invoices/form-tabs/notes-tab.tsx
import { CalendarClock, FileText } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/input-form-field";
import { FormSection } from "@/components/forms";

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
            >
                <Field label="Period start" error={errors.period_start}>
                    <Input
                        id="period_start"
                        type="date"
                        value={data.period_start ?? ""}
                        onChange={(e) =>
                            setData("period_start", e.target.value || null)
                        }
                        className="h-9 bg-white"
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
                        className="h-9 bg-white"
                    />
                </Field>
            </FormSection>

            <FormSection
                icon={FileText}
                title="Notes"
                description="Extra details shown on the invoice PDF."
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
                        className="resize-none bg-white text-sm"
                    />
                </Field>
            </FormSection>
        </>
    );
}
