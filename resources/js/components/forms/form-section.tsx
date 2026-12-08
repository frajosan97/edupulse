import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import SectionHeading from "@/components/section-heading";

export interface FormSectionProps {
    title?: string;
    description?: string;
    icon?: LucideIcon;
    actions?: React.ReactNode;
    className?: string;
    contentClassName?: string;
    children: React.ReactNode;
}

/**
 * Bordered card section with an optional SectionHeading and a content grid.
 * Mirrors the `rounded-xl border bg-card p-4 sm:p-5` idiom used across forms.
 */
export function FormSection({
    title,
    description,
    icon,
    actions,
    className,
    contentClassName,
    children,
}: FormSectionProps) {
    const hasHeader = Boolean(title || description || icon || actions);

    return (
        <div className={cn("rounded-xl border bg-card p-4 sm:p-5", className)}>
            {hasHeader && (
                <div className="flex items-start justify-between gap-3">
                    <SectionHeading
                        icon={icon}
                        title={title ?? ""}
                        description={description}
                        className="min-w-0 flex-1"
                        size="xs"
                    />
                    {actions && <div className="shrink-0">{actions}</div>}
                </div>
            )}

            <div
                className={cn(
                    "grid gap-x-4 gap-y-4 sm:grid-cols-2 xl:grid-cols-3",
                    hasHeader && "mt-4",
                    contentClassName,
                )}
            >
                {children}
            </div>
        </div>
    );
}
