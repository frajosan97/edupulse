// resources/js/components/invoices/form-tabs/notes-tab.tsx
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/input-form-field";

import type { InvoiceFormData, SetDataFn } from "@/types/invoice";

interface Props {
    data: InvoiceFormData;
    setData: SetDataFn;
    errors: Record<string, string | undefined>;
}

export function NotesTab({ data, setData, errors }: Props) {
    return (
        <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Period start" error={errors.period_start}>
                    <Input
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
                        type="date"
                        value={data.period_end ?? ""}
                        onChange={(e) =>
                            setData("period_end", e.target.value || null)
                        }
                        className="h-9 bg-white"
                    />
                </Field>
            </div>

            <Field label="Notes" error={errors.description}>
                <Textarea
                    value={data.description ?? ""}
                    onChange={(e) =>
                        setData("description", e.target.value || null)
                    }
                    rows={5}
                    placeholder="Additional notes or payment instructions…"
                    className="resize-none bg-white text-sm"
                />
            </Field>
        </div>
    );
}
