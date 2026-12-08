import { cn } from "@/lib/utils";

export interface FormGridProps {
    children: React.ReactNode;
    className?: string;
    /** Number of columns at the `sm` breakpoint. Defaults to 2. */
    sm?: 1 | 2 | 3;
    /** Number of columns at the `xl` breakpoint. Defaults to 3. */
    xl?: 1 | 2 | 3 | 4;
}

/**
 * Standard field grid used inside `FormSection`. Keeps gap and column
 * breakpoints consistent across forms.
 */
export function FormGrid({
    children,
    className,
    sm = 2,
    xl = 3,
}: FormGridProps) {
    return (
        <div
            className={cn(
                "grid gap-x-4 gap-y-4",
                sm === 1
                    ? "sm:grid-cols-1"
                    : sm === 2
                      ? "sm:grid-cols-2"
                      : "sm:grid-cols-3",
                xl === 1
                    ? "xl:grid-cols-1"
                    : xl === 2
                      ? "xl:grid-cols-2"
                      : xl === 3
                        ? "xl:grid-cols-3"
                        : "xl:grid-cols-4",
                className,
            )}
        >
            {children}
        </div>
    );
}
