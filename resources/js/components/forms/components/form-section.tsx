import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import SectionHeading from "@/components/section-heading";

export interface FormSectionProps {
    title?: string;
    description?: string;
    icon?: LucideIcon;
    actions?: React.ReactNode;
    columns?: 1 | 2 | 3;
    className?: string;
    contentClassName?: string;
    children: React.ReactNode;
}

const columnClasses: Record<
    NonNullable<FormSectionProps["columns"]>,
    string
> = {
    1: "grid-cols-1",
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3",
};

/**
 * Bordered Figma-style inspector card with an optional SectionHeading
 * and a responsive content grid.
 */
export function FormSection({
    title,
    description,
    icon,
    actions,
    columns = 3,
    className,
    contentClassName,
    children,
}: FormSectionProps) {
    const hasHeader = Boolean(title || description || icon || actions);

    return (
        <section
            className={cn(
                "w-full min-w-0 rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_0_rgb(0_0_0_/_0.03)] sm:p-5 lg:p-6",
                className,
            )}
        >
            {hasHeader && (
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-4">
                    <SectionHeading
                        icon={icon}
                        title={title ?? ""}
                        description={description}
                        className="min-w-0 flex-1"
                        size="xs"
                    />
                    {actions && (
                        <div className="flex shrink-0 items-center gap-2">
                            {actions}
                        </div>
                    )}
                </div>
            )}

            <div
                className={cn(
                    "grid w-full min-w-0 gap-4 sm:gap-5",
                    columnClasses[columns],
                    hasHeader && "pt-4 sm:pt-5",
                    contentClassName,
                )}
            >
                {children}
            </div>
        </section>
    );
}
