import { cn } from "@/lib/utils";

export interface FormGridProps {
    children: React.ReactNode;
    className?: string;
    /** Number of columns at the `sm` breakpoint. Defaults to 2. */
    sm?: 1 | 2 | 3;
    /** Number of columns at the `xl` breakpoint. Defaults to 3. */
    xl?: 1 | 2 | 3 | 4;
}

const smCols: Record<NonNullable<FormGridProps["sm"]>, string> = {
    1: "sm:grid-cols-1",
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-3",
};

const xlCols: Record<NonNullable<FormGridProps["xl"]>, string> = {
    1: "xl:grid-cols-1",
    2: "xl:grid-cols-2",
    3: "xl:grid-cols-3",
    4: "xl:grid-cols-4",
};

/**
 * Standard responsive field grid used inside `FormSection`.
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
                "grid w-full min-w-0 grid-cols-1 gap-4 sm:gap-x-5 sm:gap-y-4",
                smCols[sm],
                xlCols[xl],
                className,
            )}
        >
            {children}
        </div>
    );
}
