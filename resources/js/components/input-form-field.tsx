// resources/js/components/input-form-field.tsx
import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import InputError from "@/components/input-error";
import FieldHint from "./field-hint";
import { cn } from "@/lib/utils";

export function Field({
    label,
    error,
    hint,
    className,
    children,
}: {
    label: ReactNode; // ← widened from string
    error?: string;
    hint?: string;
    className?: string;
    children: ReactNode;
}) {
    return (
        <div className={cn(className)}>
            <Label className="text-[11px] font-semibold text-muted-foreground">
                {label}
            </Label>
            <div className="mt-1">{children}</div>
            {hint && FieldHint({ children: hint })}
            {error && InputError({ message: error })}
        </div>
    );
}
