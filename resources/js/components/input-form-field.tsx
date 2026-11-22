// resources/js/components/invoices/invoice-form-field.tsx
import { Label } from "@/components/ui/label";
import InputError from "@/components/input-error";

export function Field({
    label,
    error,
    children,
}: {
    label: string;
    error?: string;
    children: React.ReactNode;
}) {
    return (
        <div>
            <Label className="text-[11px] font-semibold text-muted-foreground">
                {label}
            </Label>
            <div className="mt-1">{children}</div>
            {error && InputError({ message: error })}
        </div>
    );
}
