import { cn } from "@/lib/utils";

export interface FormFooterProps {
    /** Text shown on the left (e.g. "Section 2 of 4"). Hidden on small screens. */
    leftSlot?: React.ReactNode;
    /** Action buttons rendered on the right. */
    children: React.ReactNode;
    className?: string;
}

/**
 * Sticky action bar anchored to the bottom of the form's main column.
 * Uses negative horizontal margins so it bleeds to the page edges.
 */
export function FormFooter({ leftSlot, children, className }: FormFooterProps) {
    return (
        <div
            className={cn(
                "sticky bottom-0 z-10 -mx-4 mt-2 flex items-center justify-between gap-3 border-t bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6",
                className,
            )}
        >
            {leftSlot && (
                <div className="hidden text-xs text-muted-foreground sm:block">
                    {leftSlot}
                </div>
            )}
            <div className="flex items-center gap-2">{children}</div>
        </div>
    );
}
